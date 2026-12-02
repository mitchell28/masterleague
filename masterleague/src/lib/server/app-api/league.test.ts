import { describe, it, expect } from 'vitest';
import { toLeagueTable } from './league';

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
		const out = toLeagueTable(league, table, 'u7', 5);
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
});
