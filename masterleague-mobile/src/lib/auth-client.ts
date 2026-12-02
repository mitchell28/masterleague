/**
 * Better Auth client for the phone app, talking to masterleague.app's own Better Auth (the website's
 * backend). The session cookie lives in expo-secure-store (the Keychain on iOS), never in
 * async-storage, and goes out on our own API calls as `Cookie: authClient.getCookie()` (see api.ts).
 *
 * Dev: `EXPO_PUBLIC_API_URL` in `.env.local` points the app at a local `pnpm dev` (the iOS simulator
 * reaches the Mac at localhost; a phone needs the Mac's LAN address). Release builds use the live site.
 */
import { expoClient } from '@better-auth/expo/client';
import { emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? (__DEV__ ? 'http://localhost:5173' : 'https://masterleague.app');

export const authClient = createAuthClient({
	baseURL: API_URL,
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
	| 'TOO_MANY_ATTEMPTS';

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
		default:
			return error.message || 'Something went wrong. Please try again.';
	}
}
