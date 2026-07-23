import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { predictions } from '$lib/server/db/schema';
import { member } from '$lib/server/db/auth/auth-schema';
import { sql } from 'drizzle-orm';
import { lightCache } from '$lib/server/light-cache';
import {
	CURRENT_SEASON,
	CURRENT_SEASON_CONFIG,
	getSeasonState,
	daysUntilSeasonStart,
	type SeasonState
} from '$lib/server/config/season';

interface LandingData {
	totalPredictions: number;
	totalPlayers: number;
	seasonState: SeasonState;
	daysUntilStart: number;
	nextSeasonStart: string;
	currentSeason: string;
}

export const load: PageServerLoad = async () => {
	const cacheKey = 'landing:stats';
	const cached = lightCache.stable.get(cacheKey);
	if (cached) {
		return cached as LandingData;
	}

	let totalPredictions = 0;
	let totalPlayers = 0;

	try {
		const [predictionCount] = await db.select({ count: sql<number>`count(*)` }).from(predictions);
		totalPredictions = Number(predictionCount?.count ?? 0);

		const [playerCount] = await db
			.select({ count: sql<number>`count(distinct ${member.userId})` })
			.from(member);
		totalPlayers = Number(playerCount?.count ?? 0);
	} catch {
		// Non-critical — landing page still renders fine without live stats
	}

	const result: LandingData = {
		totalPredictions,
		totalPlayers,
		seasonState: getSeasonState(),
		daysUntilStart: daysUntilSeasonStart(),
		nextSeasonStart: CURRENT_SEASON_CONFIG.startDate.toISOString(),
		currentSeason: CURRENT_SEASON
	};

	// Cache for 5 minutes - this is public marketing data, doesn't need to be real-time
	lightCache.stable.set(cacheKey, result, 5 * 60 * 1000, ['leaderboard']);

	return result;
};
