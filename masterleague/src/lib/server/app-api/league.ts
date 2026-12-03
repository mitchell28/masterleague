/**
 * Answer of `GET /api/app/leagues/[id]`. The app keeps a copy in
 * `masterleague-mobile/src/lib/api-types.ts`; change both together.
 */
export type AppStanding = {
	position: number;
	userId: string;
	name: string;
	/** Season points, or the gameweek's in the week view. */
	points: number;
	/** Exact scores, over the same span as `points`. */
	exact: number;
	/** Points from the latest scored gameweek (0 if they didn't play it). */
	week: number;
	/** Places gained (+) or lost (−) in the latest gameweek; always 0 in the week view. */
	move: number;
	isMe: boolean;
};

export type LeagueView = 'season' | 'week';

export type AppLeagueTable = {
	id: string;
	name: string;
	isMain: boolean;
	players: number;
	view: LeagueView;
	/** The latest gameweek with a finished match, which `week` and `move` describe; null before any. */
	gameweek: number | null;
	/** The top of the table, in order. */
	standings: AppStanding[];
	/** The signed-in player's row when it falls below `standings`, so they always see where they are. */
	me: AppStanding | null;
};

type Entry = {
	userId: string;
	position: number;
	displayName?: string;
	username?: string;
	points: number;
	correctScorelines: number;
};

/** One player's latest scored gameweek: its points and exact scores. */
export type WeekForm = { points: number; exact: number };

/** Per-week rows as `getWeeklyPointsByOrganization()` returns them. */
type WeekRow = { userId: string; weekId: number; points: string | number | null; correctScorelines: number | string };

/** The latest gameweek in the rows, and each player's points and exact scores in it. */
export function latestWeekForm(rows: WeekRow[]): { gameweek: number | null; form: Map<string, WeekForm> } {
	const form = new Map<string, WeekForm>();
	if (!rows.length) return { gameweek: null, form };
	const gameweek = Math.max(...rows.map((r) => r.weekId));
	for (const r of rows) {
		if (r.weekId === gameweek) form.set(r.userId, { points: Number(r.points) || 0, exact: Number(r.correctScorelines) || 0 });
	}
	return { gameweek, form };
}

/** Standard competition rank (1, 2, 2, 4) of each player by a score, highest first. */
function competitionRanks(scores: Map<string, number>) {
	const sorted = [...scores.values()].sort((a, b) => b - a);
	const ranks = new Map<string, number>();
	for (const [id, score] of scores) ranks.set(id, sorted.indexOf(score) + 1);
	return ranks;
}

/** How many rows the app shows; the main league holds every player, so it's capped. */
export const TABLE_LIMIT = 50;

export function toLeagueTable(
	league: { id: string; name: string; slug: string | null },
	entries: Entry[],
	userId: string,
	options: { limit?: number; view?: LeagueView; gameweek?: number | null; form?: Map<string, WeekForm> } = {}
): AppLeagueTable {
	const { limit = TABLE_LIMIT, view = 'season', gameweek = null, form = new Map<string, WeekForm>() } = options;
	const weekOf = (id: string) => form.get(id) ?? { points: 0, exact: 0 };

	// Movement compares ranks by points (ties share a rank) with and without the latest gameweek, so
	// a tie broken by exact scores doesn't read as a move.
	const now = competitionRanks(new Map(entries.map((e) => [e.userId, e.points])));
	const before = competitionRanks(new Map(entries.map((e) => [e.userId, e.points - weekOf(e.userId).points])));

	const ordered: Entry[] =
		view === 'week'
			? entries
					.map((e) => ({ ...e, points: weekOf(e.userId).points, correctScorelines: weekOf(e.userId).exact }))
					.sort((a, b) => b.points - a.points || b.correctScorelines - a.correctScorelines || a.position - b.position)
					.map((e, i) => ({ ...e, position: i + 1 }))
			: entries;

	const row = (e: Entry): AppStanding => ({
		position: e.position,
		userId: e.userId,
		name: e.displayName || e.username || 'Player',
		points: e.points,
		exact: e.correctScorelines,
		week: weekOf(e.userId).points,
		move: view === 'week' || gameweek === null ? 0 : (before.get(e.userId) ?? 0) - (now.get(e.userId) ?? 0),
		isMe: e.userId === userId
	});
	const standings = ordered.slice(0, limit).map(row);
	const mine = ordered.find((e) => e.userId === userId);
	return {
		id: league.id,
		name: league.name,
		isMain: league.slug === 'master-league',
		players: entries.length,
		view,
		gameweek,
		standings,
		me: mine && !standings.some((s) => s.isMe) ? row(mine) : null
	};
}
