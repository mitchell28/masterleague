/**
 * An invite link opened in the app (masterleague://join/<id>, the same id as the website's
 * masterleague.app/join/<id>). Signed out: the invite is kept and onboarding opens on the league
 * step with it filled in (it's accepted once the account exists). Signed in: it's accepted now,
 * then you carry on where you were.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { toast } from 'sonner-native';

import { authClient } from '@/lib/auth-client';
import { acceptInvite, inviteIdFrom } from '@/lib/queries';
import { useAppStore } from '@/stores/app';

export default function JoinLink() {
	const { token = '' } = useLocalSearchParams<{ token: string }>();
	const signedIn = !!authClient.useSession().data;

	useEffect(() => {
		const id = inviteIdFrom(token);
		const { hasOnboarded, setAnswer } = useAppStore.getState();
		// Signed in mid-setup, the welcome screen sends you on to the right step.
		const carryOn = () => router.replace(hasOnboarded ? '/' : '/welcome');
		if (!id) return carryOn();
		if (!signedIn) {
			setAnswer('inviteToken', id);
			setAnswer('leagueChoice', 'invite');
			router.replace({ pathname: '/[step]', params: { step: 'league' } });
			return;
		}
		void acceptInvite(id)
			.then(() => toast.success('You’re in the league'))
			.catch((error: unknown) =>
				toast.error('Couldn’t join that league', { description: error instanceof Error ? error.message : 'Ask for a new invite.' })
			)
			.finally(carryOn);
		// Once per link opened.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [token]);

	return null;
}
