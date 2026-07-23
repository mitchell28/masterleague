import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { leagueTable, predictions } from '$lib/server/db/schema';
import { organization, member, user as authUser } from '$lib/server/db/auth/auth-schema';
import { eq, and, desc, sql } from 'drizzle-orm';
import { CURRENT_SEASON } from '$lib/server/config/season';
import { lightCache } from '$lib/server/light-cache';

interface PodiumEntry {
	name: string;
	totalPoints: number;
	position: number;
}

interface LandingData {
	topThree: PodiumEntry[];
	totalPredictions: number;
	totalPlayers: number;
}

export const load: PageServerLoad = async () => {
	const cacheKey = 'landing:top3-and-stats';
	const cached = lightCache.stable.get(cacheKey);
	if (cached) {
		return cached as LandingData;
	}

	let topThree: PodiumEntry[] = [];
	let totalPredictions = 0;
	let totalPlayers = 0;

	try {
		const defaultOrg = await db
			.select({ id: organization.id })
			.from(organization)
			.where(eq(organization.slug, 'master-league'))
			.limit(1);

		if (defaultOrg[0]) {
			const rows = await db
				.select({ name: authUser.name, totalPoints: leagueTable.totalPoints })
				.from(leagueTable)
				.innerJoin(authUser, eq(leagueTable.userId, authUser.id))
				.where(
					and(
						eq(leagueTable.season, CURRENT_SEASON),
						eq(leagueTable.organizationId, defaultOrg[0].id)
					)
				)
				.orderBy(desc(leagueTable.totalPoints))
				.limit(3);

			topThree = rows.map((row, i) => ({
				name: row.name ?? 'Player',
				totalPoints: row.totalPoints ?? 0,
				position: i + 1
			}));
		}

		const [predictionCount] = await db.select({ count: sql<number>`count(*)` }).from(predictions);
		totalPredictions = Number(predictionCount?.count ?? 0);

		const [playerCount] = await db
			.select({ count: sql<number>`count(distinct ${member.userId})` })
			.from(member);
		totalPlayers = Number(playerCount?.count ?? 0);
	} catch {
		// Non-critical — landing page still renders fine without live stats/podium
	}

	const result: LandingData = { topThree, totalPredictions, totalPlayers };

	// Cache for 5 minutes - this is public marketing data, doesn't need to be real-time
	lightCache.stable.set(cacheKey, result, 5 * 60 * 1000, ['leaderboard']);

	return result;
};
