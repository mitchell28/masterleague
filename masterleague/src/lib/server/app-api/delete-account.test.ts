import { describe, it, expect, vi } from 'vitest';

// planLeagues is pure; keep the module's database and Stripe imports out of the test.
vi.mock('$lib/server/db', () => ({}));
vi.mock('$lib/server/db/schema', () => ({}));
vi.mock('$lib/server/utils/env', () => ({ getEnvVar: () => '' }));

const { planLeagues } = await import('./delete-account');

describe('planLeagues', () => {
	it('only leaves the main league', () => {
		expect(
			planLeagues([{ organizationId: 'main', slug: 'master-league', role: 'member', others: [] }])
		).toEqual({
			deleteLeagues: [],
			newOwners: []
		});
	});

	it('deletes a league nobody else is in', () => {
		const plan = planLeagues([{ organizationId: 'solo', slug: 'solo', role: 'owner', others: [] }]);
		expect(plan.deleteLeagues).toEqual(['solo']);
	});

	it('hands an owned league to the longest-standing admin, else the longest-standing member', () => {
		const plan = planLeagues([
			{
				organizationId: 'a',
				slug: 'a',
				role: 'owner',
				others: [
					{ userId: 'm1', role: 'member' },
					{ userId: 'ad1', role: 'admin' },
					{ userId: 'ad2', role: 'admin' }
				]
			},
			{
				organizationId: 'b',
				slug: 'b',
				role: 'owner',
				others: [
					{ userId: 'm2', role: 'member' },
					{ userId: 'm3', role: 'member' }
				]
			}
		]);
		expect(plan.newOwners).toEqual([
			{ organizationId: 'a', userId: 'ad1' },
			{ organizationId: 'b', userId: 'm2' }
		]);
		expect(plan.deleteLeagues).toEqual([]);
	});

	it('leaves alone a league that still has another owner, or that the player only joined', () => {
		const plan = planLeagues([
			{
				organizationId: 'co',
				slug: 'co',
				role: 'owner',
				others: [{ userId: 'o2', role: 'owner' }]
			},
			{
				organizationId: 'joined',
				slug: 'joined',
				role: 'member',
				others: [{ userId: 'o', role: 'owner' }]
			}
		]);
		expect(plan).toEqual({ deleteLeagues: [], newOwners: [] });
	});
});
