import { Alert } from 'react-native';

import { api } from '@/lib/api';
import { authClient } from '@/lib/auth-client';
import { haptics } from '@/lib/haptics';
import { forgetQueryCache } from '@/lib/query-client';
import { useAppStore } from '@/stores/app';
import { usePredictions } from '@/stores/predictions';

/**
 * Ends the session and forgets this player's data on the phone. The root layout's guard then shows
 * the welcome screen. Club, rivals and theme stay: they belong to the phone. The onboarding answers
 * that were this player's own (first pick, league choice, invite) go.
 *
 * Doesn't wait for the server: Better Auth's Expo client forgets the session on the phone before it
 * sends the request, so signing out is instant and works with no signal. We wait only for that
 * local step, so the screens have left before their data is cleared from under them.
 */
export async function signOut() {
	const request = authClient.signOut().catch(() => {});
	await Promise.race([sessionGone(), request]);
	usePredictions.getState().clear();
	useAppStore.getState().forgetPlayer();
	await forgetQueryCache();
}

/** Resolves once the app no longer holds a session. */
function sessionGone() {
	const atom = authClient.$store.atoms.session;
	return new Promise<void>((resolve) => {
		const gone = () => !(atom.get() as { data?: unknown } | undefined)?.data;
		if (gone()) return resolve();
		const off = atom.listen(() => {
			if (!gone()) return;
			off();
			resolve();
		});
	});
}

/**
 * Sign out from Settings. If picks are still waiting to be sent (no signal), signing out would lose
 * them, so ask first.
 */
export function confirmSignOut() {
	const unsent = Object.keys(usePredictions.getState().drafts).length;
	if (!unsent) return void signOut();
	Alert.alert(
		`${unsent} ${unsent === 1 ? 'pick hasn’t' : 'picks haven’t'} been sent yet`,
		'They’re saved on this phone and will send when you’re back online. If you sign out now, they’re lost.',
		[
			{ text: 'Stay signed in', style: 'cancel' },
			{ text: 'Sign out anyway', style: 'destructive', onPress: () => void signOut() },
		]
	);
}

/**
 * Deletes the account on the server (DELETE /api/app/me: predictions, league rows, invites, leagues
 * only this player was in), then forgets everything on the phone exactly as signing out does.
 * Apple requires account deletion inside the app (App Store Review Guideline 5.1.1(v)). Throws the
 * server's message if it fails, and then nothing on the phone has changed.
 */
export async function deleteAccount() {
	await api<{ deleted: true }>('/api/app/me', { method: 'DELETE' });
	await signOut();
}

/** Delete account from Settings: one clear warning, then delete. A failure is shown, not swallowed. */
export function confirmDeleteAccount() {
	Alert.alert(
		'Delete your account?',
		'This permanently deletes your account, your predictions and your place in every league. Leagues only you are in are deleted too. This can’t be undone.',
		[
			{ text: 'Cancel', style: 'cancel' },
			{
				text: 'Delete account',
				style: 'destructive',
				onPress: () =>
					void deleteAccount().then(
						() => haptics.success(),
						(error: unknown) => {
							haptics.warning();
							Alert.alert('Couldn’t delete your account', error instanceof Error ? error.message : 'Please try again.');
						}
					),
			},
		]
	);
}
