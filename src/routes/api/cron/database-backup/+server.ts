import { json } from '@sveltejs/kit';
import { gzipSync } from 'node:zlib';
import { db } from '$lib/server/db/index.js';
import { teams, fixtures, predictions, leagueTable } from '$lib/server/db/schema.js';
import { organization, member } from '$lib/server/db/auth/auth-schema.js';
import { Resend } from 'resend';
import { getEnvVar } from '$lib/server/utils/env';
import type { RequestHandler } from './$types.js';

/**
 * POST /api/cron/database-backup
 *
 * Nightly safety-net backup: exports the core app data (teams, fixtures, predictions,
 * league tables, organizations, members) as a gzipped JSON snapshot and emails it as an
 * attachment via Resend. This is NOT a substitute for real database backups (Supabase Pro
 * plan / PITR) - it's a lightweight fallback for the free-tier plan, which has none.
 *
 * Deliberately excludes auth tables that hold credentials/session secrets (user, session,
 * account, verification) - only the prediction-game data needed to reconstruct history.
 *
 * Protected by CRON_SECRET so this can't be triggered (and the data exfiltrated) by anyone
 * who finds the URL.
 */
export const POST: RequestHandler = async ({ request }) => {
	const startTime = Date.now();

	const cronSecret = getEnvVar('CRON_SECRET');
	const authHeader = request.headers.get('authorization');
	if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
		return json({ success: false, error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const [teamsData, fixturesData, predictionsData, leagueTableData, orgData, memberData] =
			await Promise.all([
				db.select().from(teams),
				db.select().from(fixtures),
				db.select().from(predictions),
				db.select().from(leagueTable),
				db.select().from(organization),
				db.select().from(member)
			]);

		const snapshot = {
			generatedAt: new Date().toISOString(),
			counts: {
				teams: teamsData.length,
				fixtures: fixturesData.length,
				predictions: predictionsData.length,
				leagueTable: leagueTableData.length,
				organizations: orgData.length,
				members: memberData.length
			},
			teams: teamsData,
			fixtures: fixturesData,
			predictions: predictionsData,
			leagueTable: leagueTableData,
			organizations: orgData,
			members: memberData
		};

		const jsonBuffer = Buffer.from(JSON.stringify(snapshot), 'utf-8');
		const gzipped = gzipSync(jsonBuffer);

		const resendApiKey = getEnvVar('RESEND_API_KEY');
		const backupEmailTo = getEnvVar('BACKUP_EMAIL_TO');

		if (!resendApiKey || !backupEmailTo) {
			return json(
				{
					success: false,
					error: 'Missing RESEND_API_KEY or BACKUP_EMAIL_TO env vars',
					counts: snapshot.counts
				},
				{ status: 500 }
			);
		}

		const resend = new Resend(resendApiKey);
		const dateStamp = new Date().toISOString().split('T')[0];

		// Uses Resend's shared sandbox sender rather than the custom domain used elsewhere
		// in the app, since backup delivery must not depend on custom domain verification
		// status - if that lapses, this is the one email that still has to get through.
		const emailResult = await resend.emails.send({
			from: 'Master League Backups <onboarding@resend.dev>',
			to: backupEmailTo,
			subject: `Master League DB backup - ${dateStamp}`,
			html: `<p>Nightly database backup for ${dateStamp}.</p>
				<ul>
					<li>Teams: ${snapshot.counts.teams}</li>
					<li>Fixtures: ${snapshot.counts.fixtures}</li>
					<li>Predictions: ${snapshot.counts.predictions}</li>
					<li>League table rows: ${snapshot.counts.leagueTable}</li>
					<li>Organizations: ${snapshot.counts.organizations}</li>
					<li>Members: ${snapshot.counts.members}</li>
				</ul>`,
			text: `Nightly database backup for ${dateStamp}. Teams: ${snapshot.counts.teams}, Fixtures: ${snapshot.counts.fixtures}, Predictions: ${snapshot.counts.predictions}, League table rows: ${snapshot.counts.leagueTable}, Organizations: ${snapshot.counts.organizations}, Members: ${snapshot.counts.members}`,
			attachments: [
				{
					filename: `masterleague-backup-${dateStamp}.json.gz`,
					content: gzipped.toString('base64')
				}
			]
		});

		if (emailResult.error) {
			return json(
				{ success: false, error: emailResult.error.message, counts: snapshot.counts },
				{ status: 500 }
			);
		}

		return json({
			success: true,
			counts: snapshot.counts,
			sizeBytes: gzipped.length,
			executionTime: Date.now() - startTime
		});
	} catch (error) {
		console.error('Database backup failed:', error);
		return json(
			{
				success: false,
				error: error instanceof Error ? error.message : 'Unknown error',
				executionTime: Date.now() - startTime
			},
			{ status: 500 }
		);
	}
};
