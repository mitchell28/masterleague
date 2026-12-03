import { describe, it, expect } from 'vitest';
import { toCrowd } from './crowd';

describe('toCrowd', () => {
	it('splits picks into home win, draw and away win, adding up to 100', () => {
		const out = toCrowd(
			'f1',
			[
				{ home: 2, away: 1, count: 3 },
				{ home: 1, away: 0, count: 3 },
				{ home: 1, away: 1, count: 2 },
				{ home: 0, away: 2, count: 1 }
			],
			null
		);
		expect(out.total).toBe(9);
		expect(out.homeWin + out.draw + out.awayWin).toBe(100);
		expect(out).toMatchObject({ homeWin: 67, draw: 22, awayWin: 11, sameAsYou: null });
	});

	it('counts the others who picked your exact score, not you', () => {
		const out = toCrowd('f1', [{ home: 2, away: 1, count: 4 }, { home: 0, away: 0, count: 1 }], { home: 2, away: 1 });
		expect(out.sameAsYou).toBe(3);
	});

	it('returns zeros when nobody has picked yet', () => {
		expect(toCrowd('f1', [], { home: 1, away: 0 })).toMatchObject({ total: 0, homeWin: 0, draw: 0, awayWin: 0, sameAsYou: 0 });
	});
});
