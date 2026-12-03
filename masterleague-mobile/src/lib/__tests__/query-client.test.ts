/** The query cache is saved to the phone so the app opens on its last data, even with no signal. */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { forgetQueryCache, persistQueryCache, queryClient, restoreQueryCache } from '@/lib/query-client';

jest.mock('@/lib/auth-client', () => ({ authClient: { signOut: jest.fn(() => Promise.resolve()), getCookie: () => '' }, API_URL: 'http://test' }));

const KEY = 'masterleague-query-cache';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('loaded data is saved shortly after it changes and restored on the next launch; the crowd is not', async () => {
	persistQueryCache();
	queryClient.setQueryData(['me'], { user: { id: 'u1' } });
	queryClient.setQueryData(['crowd', 'f1'], { total: 3 });
	await jest.advanceTimersByTimeAsync(1000);

	queryClient.clear();
	await restoreQueryCache();
	expect(queryClient.getQueryData(['me'])).toEqual({ user: { id: 'u1' } });
	expect(queryClient.getQueryData(['crowd', 'f1'])).toBeUndefined();
});

test('a copy saved by another app version (or too old) is thrown away', async () => {
	await AsyncStorage.setItem(KEY, JSON.stringify({ buster: 'old', timestamp: Date.now(), state: { queries: [], mutations: [] } }));
	queryClient.clear();
	await restoreQueryCache();
	expect(await AsyncStorage.getItem(KEY)).toBeNull();
});

test('a broken copy is dropped without throwing', async () => {
	await AsyncStorage.setItem(KEY, '{not json');
	await expect(restoreQueryCache()).resolves.toBeUndefined();
	expect(await AsyncStorage.getItem(KEY)).toBeNull();
});

test('forgetting the cache (sign out) empties memory and the phone', async () => {
	queryClient.setQueryData(['me'], { user: { id: 'u1' } });
	await AsyncStorage.setItem(KEY, 'x');
	await forgetQueryCache();
	expect(queryClient.getQueryData(['me'])).toBeUndefined();
	expect(await AsyncStorage.getItem(KEY)).toBeNull();
});
