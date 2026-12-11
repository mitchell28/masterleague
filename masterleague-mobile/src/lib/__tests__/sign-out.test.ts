/** Signing out is instant and works with no signal; unsent picks get a warning first. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

import { authClient } from '@/lib/auth-client';
import { queryClient } from '@/lib/query-client';
import { confirmSignOut, deleteAccount, signOut } from '@/lib/sign-out';
import { useAppStore } from '@/stores/app';
import { usePredictions } from '@/stores/predictions';

// A stand-in for Better Auth's Expo client: it drops the session on the phone at once, then (here)
// never hears back from the server, as with no signal.
jest.mock('@/lib/auth-client', () => {
	let session: { data: unknown } = { data: { user: { id: 'u1' } } };
	const listeners = new Set<() => void>();
	const atom = {
		get: () => session,
		listen: (fn: () => void) => {
			listeners.add(fn);
			return () => listeners.delete(fn);
		},
	};
	return {
		API_URL: 'http://test',
		authClient: {
			getCookie: () => '',
			$store: { atoms: { session: atom } },
			signOut: jest.fn(() => {
				queueMicrotask(() => {
					session = { data: null };
					listeners.forEach((fn) => fn());
				});
				return new Promise(() => {});
			}),
			__reset: () => {
				session = { data: { user: { id: 'u1' } } };
			},
		},
	};
});

beforeAll(() => usePredictions.persist.rehydrate());
beforeEach(() => {
	jest.restoreAllMocks();
	(authClient as unknown as { __reset: () => void }).__reset();
	usePredictions.setState({ drafts: {}, status: 'idle' });
});

test('clears picks and cached data without waiting for the server', async () => {
	usePredictions.getState().set('f1', { home: 1, away: 0 });
	queryClient.setQueryData(['me'], { user: { id: 'u1' } });
	await AsyncStorage.setItem('masterleague-query-cache', 'x');

	await signOut();
	expect(authClient.signOut).toHaveBeenCalledTimes(1);
	expect(usePredictions.getState().drafts).toEqual({});
	expect(queryClient.getQueryData(['me'])).toBeUndefined();
	expect(await AsyncStorage.getItem('masterleague-query-cache')).toBeNull();
});

test('forgets the welcome-screen pick and league choice, but keeps the club', async () => {
	const { setAnswer } = useAppStore.getState();
	setAnswer('clubId', 'ars');
	setAnswer('firstPick', { fixtureId: 'f1', home: 2, away: 1 });
	setAnswer('leagueChoice', 'invite');
	setAnswer('inviteToken', 'inv1');

	await signOut();
	const { answers } = useAppStore.getState();
	expect(answers.firstPick).toBeNull();
	expect(answers.leagueChoice).toBeNull();
	expect(answers.inviteToken).toBeNull();
	expect(answers.clubId).toBe('ars');
});

test('with no unsent picks it signs out straight away', async () => {
	const alert = jest.spyOn(Alert, 'alert');
	confirmSignOut();
	expect(alert).not.toHaveBeenCalled();
	expect(authClient.signOut).toHaveBeenCalledTimes(1);
});

test('with unsent picks it asks first, and only signs out if you say so', () => {
	const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
	usePredictions.getState().set('f1', { home: 1, away: 0 });
	usePredictions.getState().set('f2', { home: 0, away: 0 });

	confirmSignOut();
	expect(authClient.signOut).not.toHaveBeenCalled();
	expect(alert).toHaveBeenCalledWith('2 picks haven’t been sent yet', expect.any(String), expect.any(Array));

	const buttons = alert.mock.calls[0]![2]!;
	buttons.find((b) => b.style === 'destructive')!.onPress!();
	expect(authClient.signOut).toHaveBeenCalledTimes(1);
});

describe('deleteAccount', () => {
	const fetchMock = jest.fn();
	beforeEach(() => {
		fetchMock.mockReset();
		global.fetch = fetchMock as unknown as typeof fetch;
	});

	test('asks the server to delete the account, then forgets everything on the phone', async () => {
		fetchMock.mockResolvedValue({ ok: true, json: async () => ({ deleted: true }) });
		usePredictions.getState().set('f1', { home: 1, away: 0 });

		await deleteAccount();
		expect(fetchMock).toHaveBeenCalledWith('http://test/api/app/me', expect.objectContaining({ method: 'DELETE' }));
		expect(authClient.signOut).toHaveBeenCalledTimes(1);
		expect(usePredictions.getState().drafts).toEqual({});
	});

	test('if the server refuses, nothing on the phone changes and the message comes through', async () => {
		fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => ({ message: 'Try again later' }) });
		usePredictions.getState().set('f1', { home: 1, away: 0 });

		await expect(deleteAccount()).rejects.toThrow('Try again later');
		expect(authClient.signOut).not.toHaveBeenCalled();
		expect(Object.keys(usePredictions.getState().drafts)).toEqual(['f1']);
	});
});
