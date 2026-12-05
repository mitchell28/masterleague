/**
 * Master League champions, one per season. `year` is the season's end year (2026 = 2025/26).
 * The landing page and the Hall of Fame both read from here. Add each new champion at the top.
 */
export type SeasonWinner = { year: number; name: string };

export const rollOfHonour: SeasonWinner[] = [
	{ year: 2026, name: 'BOB' },
	{ year: 2025, name: 'SIMON' },
	{ year: 2024, name: 'ASH' },
	{ year: 2023, name: 'ASH' },
	{ year: 2022, name: 'LAURIE' },
	{ year: 2021, name: 'ASH' },
	{ year: 2020, name: 'LAURIE' },
	{ year: 2019, name: 'LAURIE' },
	{ year: 2018, name: 'ASH' },
	{ year: 2017, name: 'LAURIE' },
	{ year: 2016, name: 'PAUL' },
	{ year: 2015, name: 'ASH' },
	{ year: 2014, name: 'BEN' },
	{ year: 2013, name: 'LAURIE' },
	{ year: 2012, name: 'BEN' },
	{ year: 2011, name: 'ASH' },
	{ year: 2010, name: 'BEN' },
	{ year: 2009, name: 'BEN' },
	{ year: 2008, name: 'BEN' },
	{ year: 2007, name: 'ASH' },
	{ year: 2006, name: 'PAUL' },
	{ year: 2005, name: 'ASH' },
	{ year: 2004, name: 'PAUL' }
];

export type Legend = { name: string; wins: number; years: number[]; rank: number };

/** "2026" → "2025/26" */
export function seasonName(year: number): string {
	return `${year - 1}/${String(year).slice(-2)}`;
}

/**
 * The roll, plus last season's winner from the database when that season isn't recorded yet
 * (the layout only loads the podium in the off-season). Newest first.
 */
export function withLatestWinner(
	winnerName: string | null | undefined,
	winYear: number | null | undefined
): SeasonWinner[] {
	if (!winnerName || !winYear || rollOfHonour.some((w) => w.year === winYear)) {
		return rollOfHonour;
	}
	return [{ year: winYear, name: winnerName.toUpperCase() }, ...rollOfHonour].sort(
		(a, b) => b.year - a.year
	);
}

/** Champions ranked by titles, ties broken by the most recent title. */
export function legendsFrom(roll: SeasonWinner[]): Legend[] {
	const byName = new Map<string, number[]>();
	for (const { name, year } of roll) {
		byName.set(name, [...(byName.get(name) ?? []), year]);
	}
	return [...byName.entries()]
		.map(([name, years]) => ({ name, wins: years.length, years: years.sort((a, b) => b - a) }))
		.sort((a, b) => b.wins - a.wins || b.years[0] - a.years[0])
		.map((l, i) => ({ ...l, rank: i + 1 }));
}

export type Streak = { name: string; from: number; to: number; length: number };

/** The longest run of back-to-back titles (the earliest, when two runs tie). */
export function longestStreak(roll: SeasonWinner[]): Streak {
	const ordered = [...roll].sort((a, b) => a.year - b.year);
	let best: Streak = { name: '', from: 0, to: 0, length: 0 };
	let run = { name: '', from: 0, length: 0 };
	for (const w of ordered) {
		if (w.name === run.name) run.length += 1;
		else run = { name: w.name, from: w.year, length: 1 };
		if (run.length > best.length) best = { ...run, to: w.year };
	}
	return best;
}

/** "2025-26" → 2026 */
export function endYearOf(season: string | null | undefined): number | null {
	if (!season) return null;
	const end = parseInt(season.split('-')[1] ?? '', 10);
	return Number.isFinite(end) ? 2000 + end : null;
}

export type ChampionSeason = SeasonWinner & {
	/** "2025/26" */
	season: string;
	/** Which title this was for its winner: 1 for their first. */
	nth: number;
};

/** The roll with each season's name and which title it was for its winner, newest first. */
export function championSeasons(roll: SeasonWinner[]): ChampionSeason[] {
	return roll.map((w) => ({
		...w,
		season: seasonName(w.year),
		nth: roll.filter((r) => r.name === w.name && r.year <= w.year).length
	}));
}
