/**
 * Where the website lives: masterleague.app in release builds; in development the Mac's `pnpm dev`
 * (see devApiUrl), or `EXPO_PUBLIC_API_URL` from `.env.local`. Its own file so things like the club
 * list can build URLs without pulling in the auth client.
 */
import Constants from 'expo-constants';

/**
 * In development, the website's `pnpm dev` runs on the same Mac as Metro, so reuse the host the app
 * loaded its JavaScript from (`hostUri`, e.g. "192.168.1.20:8081"). That reaches the Mac from the
 * simulator and from a phone on the same Wi-Fi alike, where "localhost" would be the phone itself.
 */
function devApiUrl() {
	const host = Constants.expoConfig?.hostUri?.split(':')[0];
	// Vite's default port; EXPO_PUBLIC_API_PORT moves it when another project already has 5173.
	return `http://${host || 'localhost'}:${process.env.EXPO_PUBLIC_API_PORT || 5173}`;
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? (__DEV__ ? devApiUrl() : 'https://masterleague.app');
