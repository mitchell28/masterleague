import { describe, it, expect } from 'vitest';
import {
	MAX_SCORE,
	parseWeekParam,
	savePredictionsSchema,
	toAppFixture,
	unsavableFixtures
} from './gameweek';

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
		const finished = {
			...fixture,
			status: 'FINISHED',
			homeScore: 2,
			awayScore: 1,
			canPredict: false
		};
		const out = toAppFixture(finished, teams, { 'fx-1': { home: 2, away: 1, points: 3 } });
		expect(out.prediction).toEqual({ home: 2, away: 1, points: 3 });
	});

	it('keeps a zero-point result as 0 once the match is finished', () => {
		const finished = {
			...fixture,
			status: 'FINISHED',
			homeScore: 0,
			awayScore: 2,
			canPredict: false
		};
		const out = toAppFixture(finished, teams, { 'fx-1': { home: 2, away: 1, points: 0 } });
		expect(out.prediction?.points).toBe(0);
	});

	it.each(['TIMED', 'SCHEDULED', 'IN_PLAY', 'PAUSED'])(
		'reports points: null before full time (%s), whatever the column default says',
		(status) => {
			const out = toAppFixture({ ...fixture, status }, teams, {
				'fx-1': { home: 0, away: 0, points: 0 }
			});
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
	const one = (prediction: unknown) =>
		savePredictionsSchema.safeParse({ predictions: [prediction] });
	const firstMessage = (body: unknown) => {
		const result = savePredictionsSchema.safeParse(body);
		return result.success ? null : result.error.issues[0]?.message;
	};

	it('accepts whole scores from 0 up to the app and website maximum of 20', () => {
		expect(one({ fixtureId: 'fx-1', home: 0, away: 3 }).success).toBe(true);
		expect(one({ fixtureId: 'fx-1', home: MAX_SCORE, away: MAX_SCORE }).success).toBe(true);
	});

	it('drops unknown fields rather than passing them on', () => {
		const result = savePredictionsSchema.safeParse({
			userId: 'someone-else',
			predictions: [{ fixtureId: 'fx-1', home: 1, away: 0, points: 99, userId: 'x' }]
		});
		expect(result.success && result.data).toEqual({
			predictions: [{ fixtureId: 'fx-1', home: 1, away: 0 }]
		});
	});

	it.each([
		['a negative score', { fixtureId: 'fx-1', home: -1, away: 0 }],
		['a fractional score', { fixtureId: 'fx-1', home: 1.5, away: 0 }],
		['a score over 20', { fixtureId: 'fx-1', home: 21, away: 0 }],
		['a huge score', { fixtureId: 'fx-1', home: 1e9, away: 0 }],
		['an infinite score', { fixtureId: 'fx-1', home: Infinity, away: 0 }],
		['NaN', { fixtureId: 'fx-1', home: NaN, away: 0 }],
		['a score sent as text', { fixtureId: 'fx-1', home: '1', away: 0 }],
		['a null score', { fixtureId: 'fx-1', home: null, away: 0 }],
		['a missing score', { fixtureId: 'fx-1', home: 1 }]
	])('rejects %s with one readable message', (_, prediction) => {
		const result = one(prediction);
		expect(result.success).toBe(false);
		expect(result.error?.issues[0]?.message).toBe('Scores must be whole numbers from 0 to 20');
	});

	it.each([
		['an empty fixture id', { fixtureId: '', home: 1, away: 0 }],
		['a missing fixture id', { home: 1, away: 0 }],
		['a numeric fixture id', { fixtureId: 123, home: 1, away: 0 }],
		['an absurdly long fixture id', { fixtureId: 'a'.repeat(10_000), home: 1, away: 0 }],
		['null instead of a prediction', null]
	])('rejects %s', (_, prediction) => {
		expect(one(prediction).success).toBe(false);
	});

	it.each([
		['null', null, 'Send a list of predictions'],
		['an empty object', {}, 'Send a list of predictions'],
		['predictions: null', { predictions: null }, 'Send a list of predictions'],
		['predictions as text', { predictions: 'x' }, 'Send a list of predictions'],
		['an empty list', { predictions: [] }, 'Send at least one prediction']
	])('rejects %s', (_, body, message) => {
		expect(firstMessage(body)).toBe(message);
	});

	it('caps a request at 20 predictions', () => {
		const list = (n: number) =>
			Array.from({ length: n }, (_, i) => ({ fixtureId: `fx-${i}`, home: 1, away: 0 }));
		expect(savePredictionsSchema.safeParse({ predictions: list(20) }).success).toBe(true);
		expect(firstMessage({ predictions: list(21) })).toBe('Send at most 20 predictions at a time');
		expect(firstMessage({ predictions: list(500) })).toBe('Send at most 20 predictions at a time');
	});

	it('rejects the same match twice', () => {
		const body = {
			predictions: [
				{ fixtureId: 'fx-1', home: 1, away: 0 },
				{ fixtureId: 'fx-1', home: 2, away: 0 }
			]
		};
		expect(firstMessage(body)).toBe('Each match can only appear once');
	});
});

describe('parseWeekParam', () => {
	it.each([
		['1', 1],
		['14', 14],
		['38', 38]
	])('reads %s as week %i', (value, week) => {
		expect(parseWeekParam(value)).toBe(week);
	});

	it.each([
		'',
		'abc',
		'0',
		'-1',
		'1.5',
		'1e1',
		'0x10',
		' 3',
		'3 ',
		'+3',
		'014',
		'1000',
		'Infinity'
	])('rejects %j', (value) => {
		expect(parseWeekParam(value)).toBeNull();
	});
});

describe('unsavableFixtures', () => {
	const found = [
		{ id: 'open', open: true },
		{ id: 'closed', open: false }
	];
	const isOpen = (f: { open: boolean }) => f.open;

	it('passes a request whose matches all exist and are open', () => {
		expect(unsavableFixtures(['open'], found, isOpen)).toEqual({ missing: [], closed: [] });
	});

	it('lists unknown and closed matches separately, in request order', () => {
		expect(unsavableFixtures(['nope', 'open', 'closed', 'gone'], found, isOpen)).toEqual({
			missing: ['nope', 'gone'],
			closed: ['closed']
		});
	});
});
