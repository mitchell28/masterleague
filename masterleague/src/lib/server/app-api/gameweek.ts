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

const score = z.number().int().min(0).max(99);

/** Body of `PUT /api/app/predictions`. */
export const savePredictionsSchema = z.object({
	predictions: z
		.array(z.object({ fixtureId: z.string().min(1), home: score, away: score }))
		.min(1)
		.max(20)
		.refine((list) => new Set(list.map((p) => p.fixtureId)).size === list.length, {
			message: 'Each match can only appear once'
		})
});

export type SavePredictionsBody = z.infer<typeof savePredictionsSchema>;
