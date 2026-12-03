import { journeyProgress } from '../onboarding';

const fresh = { hasFirstPick: true, leagueChoice: 'everyone' };

describe('journeyProgress chapters', () => {
	it('leaves the welcome page without a bar', () => {
		expect(journeyProgress('welcome', {}, { hasFirstPick: false, leagueChoice: null })).toBeNull();
	});

	it('starts a new player on the first of four chapters at their first call', () => {
		const p = journeyProgress('first-pick', {}, { hasFirstPick: false, leagueChoice: null });
		expect(p).toMatchObject({ chapters: ['call', 'league', 'account', 'kickoff'], chapter: 0, chapterFill: 1 });
	});

	it('fills the account chapter across the sign-up and its code', () => {
		expect(journeyProgress('sign-in', {}, fresh)).toMatchObject({ chapter: 2, chapterFill: 0.5 });
		expect(journeyProgress('verify', { fresh: '1' }, fresh)).toMatchObject({ chapter: 2, chapterFill: 1 });
	});

	it('keeps four chapters when the paywall joins kick-off', () => {
		const plain = journeyProgress('reminders', {}, fresh);
		const league = journeyProgress('reminders', {}, { ...fresh, leagueChoice: 'start' });
		expect(plain).toMatchObject({ chapters: ['call', 'league', 'account', 'kickoff'], chapter: 3, chapterFill: 0.5 });
		expect(league).toMatchObject({ chapters: ['call', 'league', 'account', 'kickoff'], chapter: 3 });
		expect(league?.chapterFill).toBeCloseTo(1 / 3);
		expect(journeyProgress('ready', {}, fresh)).toMatchObject({ chapter: 3, chapterFill: 1 });
	});

	it('gives a returning player just the welcome and the account', () => {
		expect(journeyProgress('sign-in', { mode: 'returning' }, fresh)).toMatchObject({ chapters: ['call', 'account'], chapter: 1, chapterFill: 1 });
	});

	it('is null off the onboarding pages', () => {
		expect(journeyProgress('settings', {}, fresh)).toBeNull();
	});
});
