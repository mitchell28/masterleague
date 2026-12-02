/**
 * Turns the API's fixtures into what the match card draws, and groups a gameweek for the screens.
 * Clubs come from the app's own list (same ids as the backend's `teams`: the lower-case TLA), with
 * the server's team as the fallback for a club the app doesn't know yet (e.g. after promotion).
 */
import { clubById, type Club } from '@/constants/clubs';
import type { AppFixture, AppTeam } from '@/lib/api-types';

/** What the card shows: open for picks, live, a result, or off (postponed, suspended, cancelled). */
export type CardStatus = 'TIMED' | 'IN_PLAY' | 'FINISHED' | 'POSTPONED';

export type MatchFixture = {
	id: string;
	home: Club;
	away: Club;
	kickoff: Date;
	closesAt: Date;
	status: CardStatus;
	homeScore: number | null;
	awayScore: number | null;
	minute?: number;
	pointsMultiplier: 1 | 2 | 3;
	/** The server's call: before the cutoff and not started. */
	canPredict: boolean;
};

export type Prediction = { home: number; away: number };

const FALLBACK_COLOUR = '#5B6470';

export function teamToClub(team: AppTeam): Club {
	return (
		clubById(team.id) ?? {
			id: team.id,
			name: team.shortName === team.id.toUpperCase() ? team.name : team.shortName,
			short: team.id.toUpperCase().slice(0, 3),
			crest: team.logo ?? '',
			colour: FALLBACK_COLOUR,
		}
	);
}

export function cardStatus(status: string): CardStatus {
	switch (status) {
		case 'IN_PLAY':
		case 'PAUSED':
			return 'IN_PLAY';
		case 'FINISHED':
		case 'AWARDED':
			return 'FINISHED';
		case 'POSTPONED':
		case 'SUSPENDED':
		case 'CANCELLED':
			return 'POSTPONED';
		default:
			return 'TIMED';
	}
}

const multiplier = (n: number): 1 | 2 | 3 => (n === 2 || n === 3 ? n : 1);

export function toMatchFixture(f: AppFixture): MatchFixture {
	return {
		id: f.id,
		home: teamToClub(f.home),
		away: teamToClub(f.away),
		kickoff: new Date(f.kickoff),
		closesAt: new Date(f.closesAt),
		status: cardStatus(f.status),
		homeScore: f.homeScore,
		awayScore: f.awayScore,
		pointsMultiplier: multiplier(f.pointsMultiplier),
		canPredict: f.canPredict,
	};
}

/** The server's saved pick for each fixture, keyed by id. */
export function savedPredictions(fixtures: AppFixture[]): Record<string, Prediction> {
	const out: Record<string, Prediction> = {};
	for (const f of fixtures) if (f.prediction) out[f.id] = { home: f.prediction.home, away: f.prediction.away };
	return out;
}

/** Drafts that differ from what's saved: the ones a Save would send. */
export function unsavedDrafts(drafts: Record<string, Prediction>, saved: Record<string, Prediction>, open: MatchFixture[]) {
	return open.filter((f) => {
		const draft = drafts[f.id];
		const stored = saved[f.id];
		return draft !== undefined && (!stored || stored.home !== draft.home || stored.away !== draft.away);
	});
}
