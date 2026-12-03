/**
 * Answer of `GET /api/app/hall-of-fame`: the roll of champions as the website's Hall of Fame shows
 * it. The app keeps a copy of these types in `masterleague-mobile/src/lib/api-types.ts`.
 */
import { legendsFrom, longestStreak, seasonName, type SeasonWinner } from '$lib/hall-of-fame';

export type AppChampionSeason = {
	/** The season's end year: 2026 is 2025/26. */
	year: number;
	/** "2025/26" */
	season: string;
	/** As on the roll, in capitals: "BOB" */
	name: string;
	/** Which title this was for them: 1 for their first. */
	nth: number;
};

export type AppLegend = { name: string; wins: number; rank: number; seasons: string[] };

export type AppHallOfFame = {
	/** Newest first; the first is the reigning champion. */
	seasons: AppChampionSeason[];
	/** Ranked by titles, ties broken by the most recent title. */
	legends: AppLegend[];
	/** The longest run of back-to-back titles. */
	streak: { name: string; length: number; from: string; to: string };
	/** "2003/04" */
	firstSeason: string;
};

export function toAppHallOfFame(roll: SeasonWinner[]): AppHallOfFame {
	const streak = longestStreak(roll);
	return {
		seasons: roll.map((w) => ({
			year: w.year,
			season: seasonName(w.year),
			name: w.name,
			nth: roll.filter((r) => r.name === w.name && r.year <= w.year).length
		})),
		legends: legendsFrom(roll).map((l) => ({
			name: l.name,
			wins: l.wins,
			rank: l.rank,
			seasons: l.years.map(seasonName)
		})),
		streak: {
			name: streak.name,
			length: streak.length,
			from: seasonName(streak.from),
			to: seasonName(streak.to)
		},
		firstSeason: seasonName(roll[roll.length - 1].year)
	};
}
