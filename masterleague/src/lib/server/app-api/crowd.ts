/**
 * How everyone called one match, for the phone app's first-pick reveal: the share backing a home
 * win, a draw and an away win, and how many picked the same score as you. The route counts each
 * player once and passes one row per scoreline.
 */

export type AppCrowd = {
	fixtureId: string;
	/** Picks counted, yours included. */
	total: number;
	/** Whole percentages that add up to 100 (0s when nobody has picked yet). */
	homeWin: number;
	draw: number;
	awayWin: number;
	/** Players who picked exactly your score, yourself excluded; null when you haven't picked. */
	sameAsYou: number | null;
};

export type ScoreCount = { home: number; away: number; count: number };

/** Rounds three shares so they still add up to 100 (largest remainder). */
function percentages(counts: [number, number, number]): [number, number, number] {
	const total = counts[0] + counts[1] + counts[2];
	if (total === 0) return [0, 0, 0];
	const exact = counts.map((c) => (c / total) * 100);
	const floors = exact.map(Math.floor);
	let left = 100 - floors.reduce((a, b) => a + b, 0);
	const order = exact.map((v, i) => [v - floors[i]!, i] as const).sort((a, b) => b[0] - a[0]);
	for (const [, i] of order) {
		if (left <= 0) break;
		floors[i]!++;
		left--;
	}
	return floors as [number, number, number];
}

export function toCrowd(fixtureId: string, rows: ScoreCount[], myPick: { home: number; away: number } | null): AppCrowd {
	const outcome: [number, number, number] = [0, 0, 0];
	let total = 0;
	let same = 0;
	for (const r of rows) {
		total += r.count;
		outcome[r.home > r.away ? 0 : r.home === r.away ? 1 : 2] += r.count;
		if (myPick && r.home === myPick.home && r.away === myPick.away) same += r.count;
	}
	const [homeWin, draw, awayWin] = percentages(outcome);
	return { fixtureId, total, homeWin, draw, awayWin, sameAsYou: myPick ? Math.max(0, same - 1) : null };
}

/** A guest's held pick from the query string: two whole numbers from 0 to 20, or null. */
export function parseScore(home: string | null, away: string | null): { home: number; away: number } | null {
	const valid = (v: string | null) => v !== null && /^\d{1,2}$/.test(v) && Number(v) <= 20;
	return valid(home) && valid(away) ? { home: Number(home), away: Number(away) } : null;
}
