import { describe, it, expect } from 'vitest';
import { MAX_EMAIL_LENGTH, MAX_NAME_LENGTH, profileProblem } from './profile-limits';

describe('profileProblem', () => {
	it('passes an ordinary sign-up', () => {
		expect(
			profileProblem({ name: 'Billy Mitchell', email: 'billy@example.com', password: 'x' })
		).toBeNull();
	});

	it('leaves missing fields to Better Auth', () => {
		expect(profileProblem({ image: 'https://x/y.png' })).toBeNull();
		expect(profileProblem(undefined)).toBeNull();
		expect(profileProblem(null)).toBeNull();
	});

	it.each([
		['an empty name', ''],
		['a blank name', '   '],
		['a name over the limit', 'a'.repeat(MAX_NAME_LENGTH + 1)]
	])('rejects %s', (_, name) => {
		expect(profileProblem({ name, email: 'a@example.com' })?.code).toBe('INVALID_NAME');
	});

	it('accepts a name right at the limit', () => {
		expect(profileProblem({ name: 'a'.repeat(MAX_NAME_LENGTH) })).toBeNull();
	});

	it('rejects an email longer than an address can be', () => {
		const email = `${'a'.repeat(MAX_EMAIL_LENGTH)}@example.com`;
		expect(profileProblem({ name: 'QA', email })?.code).toBe('INVALID_EMAIL');
	});
});
