/**
 * Answers of the backend's `/api/app/*` routes. A copy of the server's types in
 * `masterleague/src/lib/server/app-api/{gameweek,me}.ts`: change both together.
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
	points: number;
	exact: number;
	isMe: boolean;
};

export type AppLeagueTable = {
	id: string;
	name: string;
	isMain: boolean;
	players: number;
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
