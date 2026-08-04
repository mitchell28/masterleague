import { json } from '@sveltejs/kit';
import { gzipSync } from 'node:zlib';
import { db } from '$lib/server/db/index.js';
import { teams, fixtures, predictions, leagueTable } from '$lib/server/db/schema.js';
import { organization, member } from '$lib/server/db/auth/auth-schema.js';
import { sendEmail } from '$lib/server/email';
import { getEnvVar } from '$lib/server/utils/env';
import type { RequestHandler } from './$types.js';

/**
 * POST /api/cron/database-backup
 *
 * Nightly safety-net backup: exports the core app data (teams, fixtures, predictions,
 * league tables, organizations, members) as a gzipped JSON snapshot and emails it as an
 * attachment via Cloudflare Email Service. This is NOT a substitute for real database backups (Supabase Pro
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

		const backupEmailTo = getEnvVar('BACKUP_EMAIL_TO');

		if (!backupEmailTo) {
			return json(
				{
					success: false,
					error: 'Missing BACKUP_EMAIL_TO env var',
					counts: snapshot.counts
				},
				{ status: 500 }
			);
		}

		const dateStamp = new Date().toISOString().split('T')[0];

		await sendEmail({
			from: { address: 'backups@mail.masterleague.app', name: 'Master League Backups' },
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
					content: gzipped.toString('base64'),
					type: 'application/gzip',
					disposition: 'attachment'
				}
			]
		});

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
