/**
 * Answers of the backend's `/api/app/*` routes. A copy of the server's types in
 * `masterleague/src/lib/server/app-api/{gameweek,me,hall-of-fame}.ts`: change both together.
 */

export type AppTeam = { id: string; name: string; shortName: string; logo: string | null };

export type AppFixture = {
	id: string;
	week: number;
	/** ISO instant. Shown in the phone's own time zone. */
	kickoff: string;
	/** football-data.org status: SCHEDULED, TIMED, IN_PLAY, PAUSED, FINISHED, POSTPONED, … */
	status: string;
	homeScore: number | null;
	awayScore: number | null;
	pointsMultiplier: number;
	/** When predictions close for this match (ISO), by the server's rule. */
	closesAt: string;
	canPredict: boolean;
	home: AppTeam;
	away: AppTeam;
	prediction: { home: number; away: number; points: number | null } | null;
};

export type AppGameweek = {
	week: number;
	currentWeek: number;
	weeks: number[];
	fixtures: AppFixture[];
};

export type AppLeague = {
	id: string;
	name: string;
	slug: string;
	isMain: boolean;
	role: string;
	players: number;
	position: number | null;
	points: number;
	exact: number;
};

export type AppMe = {
	user: { id: string; name: string; email: string; image: string | null };
	leagues: AppLeague[];
};

/** `GET /api/app/leagues/[id]` (server: `app-api/league.ts`) */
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

/** `GET /api/app/leagues/[id]?view=` (server: `app-api/league.ts`). */
export type AppLeagueTable = {
	id: string;
	name: string;
	isMain: boolean;
	players: number;
	view: LeagueView;
	/** The latest gameweek with a finished match, which `week` and `move` describe; null before any. */
	gameweek: number | null;
	standings: AppStanding[];
	/** The player's own row when it's below the rows shown. */
	me: AppStanding | null;
};

/** `GET /api/app/fixtures/[id]/crowd` (server: `app-api/crowd.ts`): how everyone called a match. */
export type AppCrowd = {
	fixtureId: string;
	total: number;
	/** Whole percentages adding up to 100 (all 0 when nobody has picked). */
	homeWin: number;
	draw: number;
	awayWin: number;
	/** Others who picked your exact score; null if you haven't picked. */
	sameAsYou: number | null;
};

/** `PUT /api/app/predictions` */
export type SavePredictionsBody = { predictions: { fixtureId: string; home: number; away: number }[] };

/** GET /api/app/first-pick: the match a new player calls on the welcome screen, before signing up. */
export type AppFirstPick = { fixture: AppFixture | null };

/** GET /api/app/invites/[id]: a league invite, shown before the player has an account. */
export type AppInvite = {
	id: string;
	/** The invite only works for an account with this email. */
	email: string;
	league: { id: string; name: string; players: number };
	inviter: string | null;
	expiresAt: string;
};

/** GET /api/app/hall-of-fame */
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
