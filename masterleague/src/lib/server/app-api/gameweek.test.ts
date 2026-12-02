import { describe, it, expect } from 'vitest';
import { savePredictionsSchema, toAppFixture } from './gameweek';

const fixture = {
	id: 'fx-1',
	weekId: 12,
	matchDate: new Date('2026-12-05T15:00:00Z'),
	status: 'TIMED',
	homeScore: null,
	awayScore: null,
	pointsMultiplier: 2,
	homeTeamId: '57',
	awayTeamId: '73',
	canPredict: true,
	predictionClosesAt: new Date('2026-12-05T14:30:00Z')
};

const teams = {
	'57': { id: '57', name: 'Arsenal FC', shortName: 'Arsenal', logo: 'https://crests/57.png' },
	'73': { id: '73', name: 'Tottenham Hotspur FC', shortName: 'Tottenham', logo: null }
};

describe('toAppFixture', () => {
	it('maps engine fields to the app shape with ISO instants', () => {
		const out = toAppFixture(fixture, teams, {});
		expect(out).toEqual({
			id: 'fx-1',
			week: 12,
			kickoff: '2026-12-05T15:00:00.000Z',
			status: 'TIMED',
			homeScore: null,
			awayScore: null,
			pointsMultiplier: 2,
			closesAt: '2026-12-05T14:30:00.000Z',
			canPredict: true,
			home: { id: '57', name: 'Arsenal FC', shortName: 'Arsenal', logo: 'https://crests/57.png' },
			away: { id: '73', name: 'Tottenham Hotspur FC', shortName: 'Tottenham', logo: null },
			prediction: null
		});
	});

	it('includes the points of a prediction on a finished match', () => {
		const finished = { ...fixture, status: 'FINISHED', homeScore: 2, awayScore: 1, canPredict: false };
		const out = toAppFixture(finished, teams, { 'fx-1': { home: 2, away: 1, points: 3 } });
		expect(out.prediction).toEqual({ home: 2, away: 1, points: 3 });
	});

	it('keeps a zero-point result as 0 once the match is finished', () => {
		const finished = { ...fixture, status: 'FINISHED', homeScore: 0, awayScore: 2, canPredict: false };
		const out = toAppFixture(finished, teams, { 'fx-1': { home: 2, away: 1, points: 0 } });
		expect(out.prediction?.points).toBe(0);
	});

	it.each(['TIMED', 'SCHEDULED', 'IN_PLAY', 'PAUSED'])(
		'reports points: null before full time (%s), whatever the column default says',
		(status) => {
			const out = toAppFixture({ ...fixture, status }, teams, { 'fx-1': { home: 0, away: 0, points: 0 } });
			expect(out.prediction).toEqual({ home: 0, away: 0, points: null });
		}
	);

	it('accepts string dates, as cached rows can carry them', () => {
		const out = toAppFixture(
			{ ...fixture, matchDate: '2026-12-05T15:00:00Z', predictionClosesAt: '2026-12-05T14:30:00Z' },
			teams,
			{}
		);
		expect(out.kickoff).toBe('2026-12-05T15:00:00.000Z');
		expect(out.closesAt).toBe('2026-12-05T14:30:00.000Z');
	});

	it('falls back to the team id when a team row is missing', () => {
		const out = toAppFixture({ ...fixture, awayTeamId: '999' }, teams, {});
		expect(out.away).toEqual({ id: '999', name: '999', shortName: '999', logo: null });
	});
});

describe('savePredictionsSchema', () => {
	it('accepts whole, non-negative scores', () => {
		const body = { predictions: [{ fixtureId: 'fx-1', home: 0, away: 3 }] };
		expect(savePredictionsSchema.safeParse(body).success).toBe(true);
	});

	it.each([
		['a negative score', { fixtureId: 'fx-1', home: -1, away: 0 }],
		['a fractional score', { fixtureId: 'fx-1', home: 1.5, away: 0 }],
		['a score over 99', { fixtureId: 'fx-1', home: 100, away: 0 }],
		['a missing fixture id', { fixtureId: '', home: 1, away: 0 }],
		['a score sent as text', { fixtureId: 'fx-1', home: '1', away: 0 }]
	])('rejects %s', (_, prediction) => {
		expect(savePredictionsSchema.safeParse({ predictions: [prediction] }).success).toBe(false);
	});

	it('rejects an empty list', () => {
		expect(savePredictionsSchema.safeParse({ predictions: [] }).success).toBe(false);
	});

	it('rejects the same match twice', () => {
		const body = {
			predictions: [
				{ fixtureId: 'fx-1', home: 1, away: 0 },
				{ fixtureId: 'fx-1', home: 2, away: 0 }
			]
		};
		expect(savePredictionsSchema.safeParse(body).success).toBe(false);
	});
});
