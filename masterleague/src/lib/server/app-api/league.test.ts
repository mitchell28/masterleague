import { describe, it, expect } from 'vitest';
import { latestWeekForm, toLeagueTable } from './league';

const league = { id: 'org-1', name: 'Master League', slug: 'master-league' };
const entry = (n: number, points: number) => ({
	userId: `u${n}`,
	position: n,
	displayName: `Player ${n}`,
	points,
	correctScorelines: Math.floor(points / 3)
});
const table = Array.from({ length: 8 }, (_, i) => entry(i + 1, 40 - i * 3));

describe('toLeagueTable', () => {
	it('lists the table in order and marks the signed-in player', () => {
		const out = toLeagueTable(league, table, 'u2');
		expect(out.players).toBe(8);
		expect(out.isMain).toBe(true);
		expect(out.standings.map((s) => s.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		expect(out.standings.filter((s) => s.isMe).map((s) => s.userId)).toEqual(['u2']);
		expect(out.me).toBeNull();
	});

	it('caps the rows and still returns the player when they fall below the cap', () => {
		const out = toLeagueTable(league, table, 'u7', { limit: 5 });
		expect(out.standings).toHaveLength(5);
		expect(out.standings.some((s) => s.isMe)).toBe(false);
		expect(out.me).toMatchObject({ userId: 'u7', position: 7, isMe: true });
	});

	it('returns me: null for a player with no row yet', () => {
		expect(toLeagueTable(league, table, 'new-player').me).toBeNull();
	});

	it('falls back to username, then a neutral name', () => {
		const out = toLeagueTable(
			{ ...league, slug: 'mates' },
			[
				{ userId: 'a', position: 1, username: 'billy', points: 3, correctScorelines: 1 },
				{ userId: 'b', position: 2, points: 0, correctScorelines: 0 }
			],
			'a'
		);
		expect(out.isMain).toBe(false);
		expect(out.standings.map((s) => s.name)).toEqual(['billy', 'Player']);
	});

	it('reports the latest gameweek and how far each player moved in it', () => {
		// Before the week: u1 40, u2 37, u3 34. u3 scores 10 that week, u1 nothing, u2 1.
		const after = [
			{ userId: 'u3', position: 1, displayName: 'C', points: 44, correctScorelines: 3 },
			{ userId: 'u1', position: 2, displayName: 'A', points: 40, correctScorelines: 2 },
			{ userId: 'u2', position: 3, displayName: 'B', points: 38, correctScorelines: 2 }
		];
		const { gameweek, form } = latestWeekForm([
			{ userId: 'u1', weekId: 6, points: '5', correctScorelines: 1 },
			{ userId: 'u3', weekId: 7, points: '10', correctScorelines: 2 },
			{ userId: 'u2', weekId: 7, points: 1, correctScorelines: 0 }
		]);
		expect(gameweek).toBe(7);
		const out = toLeagueTable(league, after, 'u2', { gameweek, form });
		expect(out.view).toBe('season');
		expect(out.gameweek).toBe(7);
		expect(out.standings.map((s) => [s.userId, s.week, s.move])).toEqual([
			['u3', 10, 2],
			['u1', 0, -1],
			['u2', 1, -1]
		]);
	});

	it('ranks by the gameweek in the week view, without movement', () => {
		const form = new Map([
			['u5', { points: 9, exact: 1 }],
			['u2', { points: 4, exact: 0 }]
		]);
		const out = toLeagueTable(league, table, 'u2', { view: 'week', gameweek: 3, form });
		expect(out.view).toBe('week');
		expect(out.standings.slice(0, 3).map((s) => [s.userId, s.position, s.points, s.exact, s.move])).toEqual([
			['u5', 1, 9, 1, 0],
			['u2', 2, 4, 0, 0],
			['u1', 3, 0, 0, 0]
		]);
	});

	it('has no gameweek or movement before any match is scored', () => {
		expect(latestWeekForm([])).toEqual({ gameweek: null, form: new Map() });
		const out = toLeagueTable(league, table, 'u1');
		expect(out.gameweek).toBeNull();
		expect(out.standings.every((s) => s.move === 0 && s.week === 0)).toBe(true);
	});
});
