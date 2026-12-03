/**
 * League table rows, rebuilt from picks. A player has one pick per match (predictions_user_fixture_unique)
 * and it counts in every league they're a member of: `predictions.organization_id` only records which
 * league was active when the pick was made. So a row is the player's season totals over all their
 * picks, the same in each of their leagues.
 *
 * Rows are recomputed from the picks rather than added to, so running this twice (a match
 * re-scored, a retried job) can't double-count.
 */
import { and, eq, inArray, sql } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { db } from '../../db/index.js';
import { fixtures, leagueTable, predictions } from '../../db/schema.js';
import { member } from '../../db/auth/auth-schema.js';
import { CURRENT_SEASON } from '../../config/season.js';

export type SeasonTotals = {
	totalPoints: number;
	correctScorelines: number;
	correctOutcomes: number;
	predictedFixtures: number;
	completedFixtures: number;
};

const EMPTY: SeasonTotals = { totalPoints: 0, correctScorelines: 0, correctOutcomes: 0, predictedFixtures: 0, completedFixtures: 0 };
const CHUNK = 500;

/** Each player's season totals over all their picks (players with none are left out). */
export async function seasonTotals(userIds: string[], season = CURRENT_SEASON): Promise<Map<string, SeasonTotals>> {
	const totals = new Map<string, SeasonTotals>();
	for (let i = 0; i < userIds.length; i += CHUNK) {
		const rows = await db
			.select({
				userId: predictions.userId,
				totalPoints: sql<number>`coalesce(sum(${predictions.points}) filter (where ${fixtures.status} = 'FINISHED'), 0)::int`,
				correctScorelines: sql<number>`(count(*) filter (where ${fixtures.status} = 'FINISHED' and ${predictions.points} = 3 * ${fixtures.pointsMultiplier}))::int`,
				correctOutcomes: sql<number>`(count(*) filter (where ${fixtures.status} = 'FINISHED' and ${predictions.points} > 0 and ${predictions.points} <> 3 * ${fixtures.pointsMultiplier}))::int`,
				predictedFixtures: sql<number>`count(*)::int`,
				completedFixtures: sql<number>`(count(*) filter (where ${fixtures.status} = 'FINISHED'))::int`
			})
			.from(predictions)
			.innerJoin(fixtures, eq(predictions.fixtureId, fixtures.id))
			.where(and(inArray(predictions.userId, userIds.slice(i, i + CHUNK)), eq(fixtures.season, season)))
			.groupBy(predictions.userId);
		for (const { userId, ...t } of rows) totals.set(userId, t);
	}
	return totals;
}

/**
 * Rewrites these players' rows in every league they're in (creating missing ones) from their picks.
 * Returns the leagues touched, so their cached leaderboards can be refreshed.
 */
export async function refreshLeagueRows(userIds: string[], season = CURRENT_SEASON): Promise<string[]> {
	const ids = [...new Set(userIds)];
	if (!ids.length) return [];

	const memberships: { userId: string; organizationId: string }[] = [];
	for (let i = 0; i < ids.length; i += CHUNK) {
		memberships.push(
			...(await db
				.select({ userId: member.userId, organizationId: member.organizationId })
				.from(member)
				.where(inArray(member.userId, ids.slice(i, i + CHUNK))))
		);
	}
	if (!memberships.length) return [];

	const totals = await seasonTotals(ids, season);
	const now = new Date();
	const rows = memberships.map((m) => ({
		id: randomUUID(),
		userId: m.userId,
		organizationId: m.organizationId,
		season,
		...(totals.get(m.userId) ?? EMPTY),
		lastUpdated: now
	}));
	for (let i = 0; i < rows.length; i += CHUNK) {
		await db
			.insert(leagueTable)
			.values(rows.slice(i, i + CHUNK))
			.onConflictDoUpdate({
				target: [leagueTable.userId, leagueTable.organizationId, leagueTable.season],
				set: {
					totalPoints: sql`excluded.total_points`,
					correctScorelines: sql`excluded.correct_scorelines`,
					correctOutcomes: sql`excluded.correct_outcomes`,
					predictedFixtures: sql`excluded.predicted_fixtures`,
					completedFixtures: sql`excluded.completed_fixtures`,
					lastUpdated: sql`excluded.last_updated`
				}
			});
	}
	return [...new Set(memberships.map((m) => m.organizationId))];
}

/** Every member of these leagues: for rebuilding whole tables. */
export async function leagueMemberIds(organizationIds: string[]): Promise<string[]> {
	if (!organizationIds.length) return [];
	const rows = await db
		.selectDistinct({ userId: member.userId })
		.from(member)
		.where(inArray(member.organizationId, organizationIds));
	return rows.map((r) => r.userId);
}
