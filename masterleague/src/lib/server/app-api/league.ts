/**
 * Answer of `GET /api/app/leagues/[id]`. The app keeps a copy in
 * `masterleague-mobile/src/lib/api-types.ts`; change both together.
 */
export type AppStanding = {
	position: number;
	userId: string;
	name: string;
	points: number;
	exact: number;
	isMe: boolean;
};

export type AppLeagueTable = {
	id: string;
	name: string;
	isMain: boolean;
	players: number;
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

/** How many rows the app shows; the main league holds every player, so it's capped. */
export const TABLE_LIMIT = 50;

export function toLeagueTable(
	league: { id: string; name: string; slug: string | null },
	entries: Entry[],
	userId: string,
	limit = TABLE_LIMIT
): AppLeagueTable {
	const row = (e: Entry): AppStanding => ({
		position: e.position,
		userId: e.userId,
		name: e.displayName || e.username || 'Player',
		points: e.points,
		exact: e.correctScorelines,
		isMe: e.userId === userId
	});
	const standings = entries.slice(0, limit).map(row);
	const mine = entries.find((e) => e.userId === userId);
	return {
		id: league.id,
		name: league.name,
		isMain: league.slug === 'master-league',
		players: entries.length,
		standings,
		me: mine && !standings.some((s) => s.isMe) ? row(mine) : null
	};
}
