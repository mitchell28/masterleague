import { db } from '$lib/server/db';
import { leagueTable } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { CURRENT_SEASON } from '$lib/server/config/season';
import { seasonTotals } from '$lib/server/engine/data/league-rows';

/**
 * Gives a player their row in a league's table, carrying their season so far: their picks count in
 * every league they're in, so joining part-way through brings their points with them. Safe to call
 * again (it rewrites the row from their picks).
 */
export async function addUserToLeagueTable(
	userId: string,
	organizationId: string,
	season = CURRENT_SEASON
) {
	const totals = (await seasonTotals([userId], season)).get(userId);
	const values = {
		totalPoints: totals?.totalPoints ?? 0,
		correctScorelines: totals?.correctScorelines ?? 0,
		correctOutcomes: totals?.correctOutcomes ?? 0,
		predictedFixtures: totals?.predictedFixtures ?? 0,
		completedFixtures: totals?.completedFixtures ?? 0,
		lastUpdated: new Date()
	};
	const [entry] = await db
		.insert(leagueTable)
		.values({ id: randomUUID(), userId, organizationId, season, ...values })
		.onConflictDoUpdate({
			target: [leagueTable.userId, leagueTable.organizationId, leagueTable.season],
			set: values
		})
		.returning();
	return entry;
}

export async function removeUserFromLeagueTable(
	userId: string,
	organizationId: string,
	season = CURRENT_SEASON
) {
	return await db
		.delete(leagueTable)
		.where(
			and(
				eq(leagueTable.userId, userId),
				eq(leagueTable.organizationId, organizationId),
				eq(leagueTable.season, season)
			)
		);
}
