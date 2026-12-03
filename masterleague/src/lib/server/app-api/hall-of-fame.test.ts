import { describe, expect, it } from 'vitest';
import { rollOfHonour } from '$lib/hall-of-fame';
import { toAppHallOfFame } from './hall-of-fame';

describe('toAppHallOfFame', () => {
	const hof = toAppHallOfFame(rollOfHonour);

	it('lists every season newest first, the reigning champion first', () => {
		expect(hof.seasons).toHaveLength(rollOfHonour.length);
		expect(hof.seasons[0]).toMatchObject({ year: 2026, season: '2025/26', name: 'BOB', nth: 1 });
		expect(hof.firstSeason).toBe('2003/04');
	});

	it('numbers each title for its winner', () => {
		const ash = hof.seasons.filter((s) => s.name === 'ASH').map((s) => s.nth);
		expect(ash).toEqual([8, 7, 6, 5, 4, 3, 2, 1]);
	});

	it('ranks the legends by titles and finds the longest streak', () => {
		expect(hof.legends[0]).toMatchObject({ name: 'ASH', wins: 8, rank: 1 });
		expect(hof.streak).toEqual({ name: 'BEN', length: 3, from: '2007/08', to: '2009/10' });
	});
});
