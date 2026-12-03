/**
 * Rebuilds every league table for the current season from the picks, so each pick counts in all of
 * its player's leagues (before this, a pick only scored in the league that was active when it was
 * made, and joining a league started you on 0). See lib/server/engine/data/league-rows.ts.
 *
 *   pnpm db:rebuild-league-tables            dry run: shows what would change, writes nothing
 *   pnpm db:rebuild-league-tables --apply    writes it
 *
 * Uses DATABASE_URL like the other db: scripts, so check which database that is first.
 */
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { leagueTable } from '$lib/server/db/schema';
import { member, organization } from '$lib/server/db/auth/auth-schema';
import { CURRENT_SEASON } from '$lib/server/config/season';
import { refreshLeagueRows, seasonTotals } from '$lib/server/engine/data/league-rows';
import { recalculateLeaderboard } from '$lib/server/engine/analytics/leaderboard';

const apply = process.argv.includes('--apply');
const season = CURRENT_SEASON;

async function main() {
	const host = (() => {
		try {
			return new URL(process.env.DATABASE_URL ?? '').hostname || 'unknown';
		} catch {
			return 'unknown';
		}
	})();
	console.log(`${apply ? 'Rebuilding' : 'Dry run for'} league tables, season ${season}, on ${host}`);

	const leagues = await db.select({ id: organization.id, name: organization.name }).from(organization);
	const members = await db.select({ userId: member.userId, organizationId: member.organizationId }).from(member);
	const totals = await seasonTotals([...new Set(members.map((m) => m.userId))], season);
	const rows = await db
		.select({ userId: leagueTable.userId, organizationId: leagueTable.organizationId, totalPoints: leagueTable.totalPoints })
		.from(leagueTable)
		.where(eq(leagueTable.season, season));
	const stored = new Map(rows.map((r) => [`${r.userId}:${r.organizationId}`, r.totalPoints]));

	let changed = 0;
	let added = 0;
	for (const league of leagues) {
		const inLeague = members.filter((m) => m.organizationId === league.id);
		let leagueChanged = 0;
		let leagueAdded = 0;
		for (const m of inLeague) {
			const want = totals.get(m.userId)?.totalPoints ?? 0;
			const have = stored.get(`${m.userId}:${league.id}`);
			if (have === undefined) leagueAdded++;
			else if (have !== want) leagueChanged++;
		}
		changed += leagueChanged;
		added += leagueAdded;
		if (leagueChanged || leagueAdded) {
			console.log(`  ${league.name}: ${inLeague.length} members, ${leagueChanged} totals change, ${leagueAdded} rows added`);
		}
	}
	console.log(`${changed} totals change and ${added} rows are added across ${leagues.length} leagues.`);

	if (!apply) {
		console.log('Nothing written. Run again with --apply to write it.');
		return;
	}
	const touched = await refreshLeagueRows([...new Set(members.map((m) => m.userId))], season);
	for (const id of touched) await recalculateLeaderboard(id, season, true);
	// Rows of people no longer in a league are left alone, but counted so they can be looked at.
	const memberKeys = new Set(members.map((m) => `${m.userId}:${m.organizationId}`));
	const orphaned = rows.filter((r) => !memberKeys.has(`${r.userId}:${r.organizationId}`)).length;
	console.log(`Done: rebuilt ${touched.length} leagues.${orphaned ? ` ${orphaned} rows belong to people no longer in that league (left as they were).` : ''}`);
}

main()
	.then(() => process.exit(0))
	.catch((error) => {
		console.error(error);
		process.exit(1);
	});

