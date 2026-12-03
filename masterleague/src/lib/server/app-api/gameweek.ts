import { z } from 'zod';

/**
 * Shapes the phone app reads and sends. The app keeps a copy of these types in
 * `masterleague-mobile/src/lib/api-types.ts`; change both together.
 */

export type AppTeam = { id: string; name: string; shortName: string; logo: string | null };

export type AppFixture = {
	id: string;
	week: number;
	/** ISO instant. The app shows it in the phone's own time zone. */
	kickoff: string;
	/** football-data.org status: SCHEDULED, TIMED, IN_PLAY, PAUSED, FINISHED, POSTPONED, … */
	status: string;
	homeScore: number | null;
	awayScore: number | null;
	pointsMultiplier: number;
	/** When predictions close for this match (ISO). The server's rule, so the app never guesses it. */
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

type EngineFixture = {
	id: string;
	weekId: number;
	matchDate: Date | string;
	status: string;
	homeScore: number | null;
	awayScore: number | null;
	pointsMultiplier: number;
	homeTeamId: string;
	awayTeamId: string;
	canPredict: boolean;
	predictionClosesAt: Date | string;
};

type EngineTeam = { id: string; name: string; shortName: string; logo: string | null };
type EnginePrediction = { home: number; away: number; points?: number | null };

const iso = (value: Date | string) => new Date(value).toISOString();

const toTeam = (id: string, teams: Record<string, EngineTeam>): AppTeam => {
	const team = teams[id];
	return team
		? { id: team.id, name: team.name, shortName: team.shortName, logo: team.logo ?? null }
		: { id, name: id, shortName: id, logo: null };
};

/** Statuses with a final score, so a prediction's points mean something. */
const SCORED = new Set(['FINISHED', 'AWARDED']);

/** Maps one row of `getFixturesWithPredictions()` to what the app needs, and nothing more. */
export function toAppFixture(
	fixture: EngineFixture,
	teams: Record<string, EngineTeam>,
	predictions: Record<string, EnginePrediction>
): AppFixture {
	const prediction = predictions[fixture.id];
	// The column defaults to 0, so before full time "0" would read as "scored nothing".
	const points = SCORED.has(fixture.status) ? (prediction?.points ?? null) : null;
	return {
		id: fixture.id,
		week: fixture.weekId,
		kickoff: iso(fixture.matchDate),
		status: fixture.status,
		homeScore: fixture.homeScore,
		awayScore: fixture.awayScore,
		pointsMultiplier: fixture.pointsMultiplier,
		closesAt: iso(fixture.predictionClosesAt),
		canPredict: fixture.canPredict,
		home: toTeam(fixture.homeTeamId, teams),
		away: toTeam(fixture.awayTeamId, teams),
		prediction: prediction ? { home: prediction.home, away: prediction.away, points } : null
	};
}

/** Highest score a pick can have: the website's score inputs and the app's stepper both stop here. */
export const MAX_SCORE = 20;
/** Most picks one request can carry (a gameweek has 10 matches). */
export const MAX_PREDICTIONS = 20;

// The app shows these messages as they are, so they're written for a person, not a developer.
const scoreMessage = `Scores must be whole numbers from 0 to ${MAX_SCORE}`;
const score = z
	.number({ error: scoreMessage })
	.int({ error: scoreMessage })
	.min(0, { error: scoreMessage })
	.max(MAX_SCORE, { error: scoreMessage });
const fixtureId = z
	.string({ error: 'Each prediction needs a match' })
	.min(1, { error: 'Each prediction needs a match' })
	// Fixture ids are UUIDs; anything this long can't be one, so don't send it to the database.
	.max(64, { error: 'Unknown match' });

/** Body of `PUT /api/app/predictions`. Unknown fields are dropped. */
export const savePredictionsSchema = z.object(
	{
		predictions: z
			.array(z.object({ fixtureId, home: score, away: score }, { error: 'Invalid prediction' }), {
				error: 'Send a list of predictions'
			})
			.min(1, { error: 'Send at least one prediction' })
			.max(MAX_PREDICTIONS, { error: `Send at most ${MAX_PREDICTIONS} predictions at a time` })
			.refine((list) => new Set(list.map((p) => p.fixtureId)).size === list.length, {
				message: 'Each match can only appear once'
			})
	},
	{ error: 'Send a list of predictions' }
);

export type SavePredictionsBody = z.infer<typeof savePredictionsSchema>;

/**
 * Strict `?week=` parsing for `GET /api/app/gameweek`: a plain positive whole number, so "1e1",
 * "0x10" and " 3" don't quietly turn into weeks. null when the value isn't one.
 */
export function parseWeekParam(value: string): number | null {
	return /^[1-9]\d{0,2}$/.test(value) ? Number(value) : null;
}

/**
 * Which requested matches can't take a pick: ones that don't exist, and ones already closed.
 * The route checks the whole request before saving anything, so a refused request saves nothing.
 */
export function unsavableFixtures<F extends { id: string }>(
	requested: string[],
	found: F[],
	isOpen: (fixture: F) => boolean
): { missing: string[]; closed: string[] } {
	const byId = new Map(found.map((f) => [f.id, f]));
	const missing: string[] = [];
	const closed: string[] = [];
	for (const id of requested) {
		const fixture = byId.get(id);
		if (!fixture) missing.push(id);
		else if (!isOpen(fixture)) closed.push(id);
	}
	return { missing, closed };
}
