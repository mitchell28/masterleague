/**
 * Tells TanStack Query whether the phone is online and whether the app is in front, so:
 *  - queries pause instead of failing while offline (cached data stays on screen) and refetch the
 *    moment the connection is back;
 *  - stale queries refresh when the app returns to the foreground.
 * Call `watchNetwork()` once, at startup (the root layout does).
 */
import { focusManager, onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { haptics } from '@/lib/haptics';

/**
 * Connected and not known to be cut off. Either field can be missing for a moment at startup; treat
 * "unknown" as online so a request gets the chance to say otherwise.
 */
export const isOnlineState = (state: Network.NetworkState) => state.isConnected !== false && state.isInternetReachable !== false;

let watching = false;

export function watchNetwork() {
	if (watching) return;
	watching = true;

	onlineManager.setEventListener((setOnline) => {
		void Network.getNetworkStateAsync()
			.then((state) => setOnline(isOnlineState(state)))
			.catch(() => {});
		const sub = Network.addNetworkStateListener((state) => setOnline(isOnlineState(state)));
		return () => sub.remove();
	});

	// The browser build already follows tab visibility; native needs AppState.
	if (Platform.OS !== 'web') {
		focusManager.setEventListener((setFocused) => {
			const sub = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
			return () => sub.remove();
		});
	}
}

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const getOnline = () => onlineManager.isOnline();

/** Re-renders when the connection comes and goes. */
export function useIsOnline(): boolean {
	return useSyncExternalStore(subscribe, getOnline);
}

/**
 * Pull-to-refresh: offline there's nothing to fetch, so end the pull at once with a light buzz (the
 * offline banner already says why) instead of a spinner that waits for a connection.
 */
export function refreshIfOnline(refresh: () => void) {
	if (onlineManager.isOnline()) return refresh();
	haptics.warning();
}
