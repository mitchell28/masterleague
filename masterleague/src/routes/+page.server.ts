import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { fixtures, leagueTable, predictions, teams } from '$lib/server/db/schema';
import { member, organization, user as authUser } from '$lib/server/db/auth/auth-schema';
import { and, asc, desc, eq, gt, inArray, isNull, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { lightCache } from '$lib/server/light-cache';
import {
	CURRENT_SEASON,
	CURRENT_SEASON_CONFIG,
	getSeasonState,
	daysUntilSeasonStart,
	type SeasonState
} from '$lib/server/config/season';

export interface LandingFixture {
	id: string;
	weekId: number;
	matchDate: string;
	multiplier: number;
	home: { name: string; short: string; crest: string | null };
	away: { name: string; short: string; crest: string | null };
}

/** A player on this season's main table, named as "Jamie H." so full names stay off the public page. */
export interface LandingPlayer {
	name: string;
	initials: string;
	points: number;
}

/** "Connor Walsh" → "Connor W." and "CW": full names stay off the public page */
function publicName(full: string | null) {
	const parts = (full ?? 'Player').trim().split(/\s+/);
	const first = parts[0];
	const last = parts.length > 1 ? parts[parts.length - 1] : '';
	return {
		name: last ? `${first} ${last[0].toUpperCase()}.` : first,
		initials: (first[0] + (last ? last[0] : '')).toUpperCase()
	};
}

interface LandingData {
	upcomingFixtures: LandingFixture[];
	topPlayers: LandingPlayer[];
	totalPredictions: number;
	totalPlayers: number;
	seasonState: SeasonState;
	daysUntilStart: number;
	nextSeasonStart: string;
	currentSeason: string;
}

export const load: PageServerLoad = async () => {
	const cacheKey = 'landing:stats:v5';
	const cached = lightCache.stable.get(cacheKey);
	if (cached) {
		return cached as LandingData;
	}

	let totalPredictions = 0;
	let totalPlayers = 0;
	let upcomingFixtures: LandingFixture[] = [];
	let topPlayers: LandingPlayer[] = [];

	try {
		const [predictionCount] = await db.select({ count: sql<number>`count(*)` }).from(predictions);
		totalPredictions = Number(predictionCount?.count ?? 0);

		const [playerCount] = await db
			.select({ count: sql<number>`count(distinct ${member.userId})` })
			.from(member);
		totalPlayers = Number(playerCount?.count ?? 0);

		// The next few matches to predict, for the hero's kick-off card
		const homeTeam = alias(teams, 'home_team');
		const awayTeam = alias(teams, 'away_team');
		const rows = await db
			.select({
				id: fixtures.id,
				weekId: fixtures.weekId,
				matchDate: fixtures.matchDate,
				multiplier: fixtures.pointsMultiplier,
				homeName: homeTeam.name,
				homeShort: homeTeam.shortName,
				homeCrest: homeTeam.logo,
				awayName: awayTeam.name,
				awayShort: awayTeam.shortName,
				awayCrest: awayTeam.logo
			})
			.from(fixtures)
			.innerJoin(homeTeam, eq(fixtures.homeTeamId, homeTeam.id))
			.innerJoin(awayTeam, eq(fixtures.awayTeamId, awayTeam.id))
			.where(
				and(
					eq(fixtures.season, CURRENT_SEASON),
					gt(fixtures.matchDate, new Date()),
					inArray(fixtures.status, ['TIMED', 'SCHEDULED'])
				)
			)
			.orderBy(asc(fixtures.matchDate))
			.limit(5);
		upcomingFixtures = rows.map((r) => ({
			id: r.id,
			weekId: r.weekId,
			matchDate: r.matchDate.toISOString(),
			multiplier: r.multiplier,
			home: { name: r.homeName, short: r.homeShort, crest: r.homeCrest },
			away: { name: r.awayName, short: r.awayShort, crest: r.awayCrest }
		}));

		// The top of this season's main table, for the hero's social proof
		const [mainLeague] = await db
			.select({ id: organization.id })
			.from(organization)
			.where(eq(organization.slug, 'master-league'))
			.limit(1);
		if (mainLeague) {
			const top = await db
				.select({ name: authUser.name, points: leagueTable.totalPoints })
				.from(leagueTable)
				.innerJoin(authUser, eq(leagueTable.userId, authUser.id))
				.where(
					and(
						eq(leagueTable.season, CURRENT_SEASON),
						eq(leagueTable.organizationId, mainLeague.id),
						or(eq(authUser.banned, false), isNull(authUser.banned))
					)
				)
				.orderBy(desc(leagueTable.totalPoints))
				.limit(5);
			topPlayers = top.map((p) => ({ ...publicName(p.name), points: p.points ?? 0 }));
		}
	} catch {
		// Non-critical — landing page still renders fine without live stats
	}

	const result: LandingData = {
		upcomingFixtures,
		topPlayers,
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
