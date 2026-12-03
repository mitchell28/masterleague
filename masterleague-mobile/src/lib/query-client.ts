import AsyncStorage from '@react-native-async-storage/async-storage';
import { dehydrate, hydrate, QueryCache, QueryClient, type DehydratedState } from '@tanstack/react-query';
import Constants from 'expo-constants';

import { ApiError } from '@/lib/api';
import { authClient } from '@/lib/auth-client';
import { useAppStore } from '@/stores/app';
import { usePredictions } from '@/stores/predictions';

/** How long a saved copy of the server's data is worth showing when the app opens offline. */
const MAX_AGE = 3 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
	queryCache: new QueryCache({
		onError: (error) => {
			// The server no longer knows this session (expired or signed out elsewhere): sign out here
			// too, and the root layout's guard takes the player back to the welcome screen.
			if (error instanceof ApiError && error.status === 401) {
				void authClient.signOut().then(() => {
					usePredictions.getState().clear();
					useAppStore.getState().forgetPlayer();
					return forgetQueryCache();
				});
			}
		},
	}),
	defaultOptions: {
		queries: {
			staleTime: 60_000,
			// Kept around as long as the saved copy is, so data restored at launch isn't dropped unused.
			gcTime: MAX_AGE,
			// Retry once for network and server errors; a 4xx won't change on a retry.
			retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 1,
		},
	},
});

/*
 * The cache is saved to the phone, so the app opens on the last data it had (instantly, and with no
 * signal) and then refreshes. Built on TanStack's own dehydrate/hydrate, the same format its
 * persister packages write.
 */

const STORAGE_KEY = 'masterleague-query-cache';
/** Bump when the shape of an /api/app response changes, so an old saved copy is thrown away. */
const CACHE_VERSION = 1;
const BUSTER = `${Constants.expoConfig?.version ?? '0'}:${CACHE_VERSION}`;
const SAVE_EVERY_MS = 1000;

type SavedCache = { buster: string; timestamp: number; state: DehydratedState };

/** Loads the saved cache into the client. Never throws: a bad or old copy is simply dropped. */
export async function restoreQueryCache(): Promise<void> {
	try {
		const raw = await AsyncStorage.getItem(STORAGE_KEY);
		if (!raw) return;
		const saved = JSON.parse(raw) as SavedCache;
		if (saved.buster !== BUSTER || Date.now() - saved.timestamp > MAX_AGE) {
			await AsyncStorage.removeItem(STORAGE_KEY);
			return;
		}
		hydrate(queryClient, saved.state);
	} catch {
		await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
	}
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function saveSoon() {
	if (saveTimer) return;
	saveTimer = setTimeout(() => {
		saveTimer = null;
		const saved: SavedCache = {
			buster: BUSTER,
			timestamp: Date.now(),
			state: dehydrate(queryClient, {
				// Only answers that loaded; the crowd changes with every pick and is cheap to fetch again.
				shouldDehydrateQuery: (query) => query.state.status === 'success' && query.queryKey[0] !== 'crowd',
				shouldDehydrateMutation: () => false,
			}),
		};
		void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved)).catch(() => {});
	}, SAVE_EVERY_MS);
}

let saving = false;

/** Starts saving the cache whenever it changes (at most once a second). Call after restoring. */
export function persistQueryCache() {
	if (saving) return;
	saving = true;
	queryClient.getQueryCache().subscribe((event) => {
		if (event.type === 'added' || event.type === 'removed' || event.type === 'updated') saveSoon();
	});
}

/** Forgets this player's data in memory and on the phone (signing out). */
export async function forgetQueryCache() {
	if (saveTimer) clearTimeout(saveTimer);
	saveTimer = null;
	queryClient.clear();
	await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
}
