/**
 * Better Auth client for the phone app, talking to masterleague.app's own Better Auth (the website's
 * backend). The session cookie lives in expo-secure-store (the Keychain on iOS), never in
 * async-storage, and goes out on our own API calls as `Cookie: authClient.getCookie()` (see api.ts).
 *
 * Dev: the app talks to `pnpm dev` on the Mac running Metro (see devApiUrl); `EXPO_PUBLIC_API_URL` in
 * `.env.local` overrides that. Release builds use the live site.
 */
import { expoClient } from '@better-auth/expo/client';
import { emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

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

const NETWORK_ERROR_MESSAGE = 'Can’t reach Master League. Check your connection and try again.';

/**
 * Better Auth resolves with `{ error }` for every server answer but rejects when the server can't be
 * reached at all, which the screens don't expect (an uncaught "fetch failed"). Turn that into an
 * ordinary error result so each screen shows its usual message instead.
 */
const fetchOrNetworkError: typeof fetch = async (input, init) => {
	try {
		return await fetch(input, init);
	} catch {
		return new Response(JSON.stringify({ code: 'NETWORK_ERROR', message: NETWORK_ERROR_MESSAGE }), {
			status: 503,
			headers: { 'Content-Type': 'application/json' },
		});
	}
};

export const authClient = createAuthClient({
	baseURL: API_URL,
	fetchOptions: { customFetchImpl: fetchOrNetworkError },
	plugins: [
		expoClient({
			scheme: 'masterleague',
			storagePrefix: 'masterleague',
			storage: SecureStore,
		}),
		emailOTPClient(),
	],
});

/** Better Auth error codes the screens turn into their own words. */
export type AuthErrorCode =
	| 'EMAIL_NOT_VERIFIED'
	| 'INVALID_EMAIL_OR_PASSWORD'
	| 'USER_ALREADY_EXISTS'
	| 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL'
	| 'SIGNUPS_CLOSED'
	| 'INVALID_OTP'
	| 'OTP_EXPIRED'
	| 'TOO_MANY_ATTEMPTS'
	| 'VALIDATION_ERROR'
	| 'PASSWORD_TOO_SHORT'
	| 'PASSWORD_TOO_LONG'
	| 'INVALID_EMAIL'
	| 'INVALID_NAME'
	| 'NETWORK_ERROR';

/** One friendly sentence for any auth failure; falls back to the server's own message. */
export function authErrorMessage(error: { code?: string; message?: string; status?: number } | null | undefined): string {
	if (!error) return 'Something went wrong. Please try again.';
	if (error.status === 429) return 'Too many attempts. Wait a minute and try again.';
	switch (error.code as AuthErrorCode | undefined) {
		case 'INVALID_EMAIL_OR_PASSWORD':
			return 'That email and password don’t match.';
		case 'USER_ALREADY_EXISTS':
		case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
			return 'There’s already an account with that email. Try signing in.';
		case 'INVALID_OTP':
			return 'That code isn’t right. Check the email and try again.';
		case 'OTP_EXPIRED':
			return 'That code has expired. Send a new one.';
		case 'TOO_MANY_ATTEMPTS':
			return 'Too many wrong codes. Send a new one.';
		case 'NETWORK_ERROR':
			return NETWORK_ERROR_MESSAGE;
		case 'INVALID_EMAIL':
			return 'Please enter a valid email address.';
		case 'PASSWORD_TOO_SHORT':
			return 'Password must be at least 8 characters.';
		case 'PASSWORD_TOO_LONG':
			return 'That password is too long. Try a shorter one.';
		case 'INVALID_NAME':
			// The server takes 1–100 characters for the whole name, after trimming.
			return 'Your name needs to be between 1 and 100 characters.';
		case 'EMAIL_NOT_VERIFIED':
			return 'Your email isn’t verified yet. Enter the code we emailed you.';
		case 'VALIDATION_ERROR':
			// Better Auth prefixes each field, e.g. "[body.email] Invalid email address"; show only the words.
			return error.message?.replace(/\[[^\]]*\]\s*/g, '').trim() || 'Something went wrong. Please try again.';
		default:
			return error.message || 'Something went wrong. Please try again.';
	}
}
