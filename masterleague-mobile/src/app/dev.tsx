/**
 * Development shortcuts (no effect in production builds). In Expo Go:
 *   exp://<host>:<port>/--/dev?action=skip    → mark onboarding done (Home, once signed in)
 *   exp://<host>:<port>/--/dev?action=reset   → replay onboarding from the welcome screen
 *   exp://<host>:<port>/--/dev?action=signin  → sign in as the local test account and open Home
 *   exp://<host>:<port>/--/dev?action=hof     → open the Hall of Fame
 *   (in the development build the scheme is masterleague://dev?action=…)
 *
 * `signin` reads EXPO_PUBLIC_DEV_EMAIL / EXPO_PUBLIC_DEV_PASSWORD from `.env.local` (git-ignored),
 * meant for a throwaway account on the local database (`pnpm db:local setup`, `pnpm dev:local`).
 */
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { toast } from 'sonner-native';

import { authClient, authErrorMessage } from '@/lib/auth-client';
import { useAppStore } from '@/stores/app';

export default function DevShortcuts() {
	const { action } = useLocalSearchParams<{ action?: 'skip' | 'reset' | 'signin' | 'hof' }>();
	const completeOnboarding = useAppStore((s) => s.completeOnboarding);
	const resetOnboarding = useAppStore((s) => s.resetOnboarding);
	const email = process.env.EXPO_PUBLIC_DEV_EMAIL;
	const password = process.env.EXPO_PUBLIC_DEV_PASSWORD;
	// Only a test sign-in has to wait (for the server); every other action is done at once.
	const signingIn = __DEV__ && action === 'signin' && !!email && !!password;
	const [signInFinished, setSignInFinished] = useState(false);

	useEffect(() => {
		if (!__DEV__) return;
		if (action === 'skip') completeOnboarding();
		if (action === 'reset') resetOnboarding();
		if (action !== 'signin') return;
		if (!email || !password) {
			toast.error('No test account', { description: 'Set EXPO_PUBLIC_DEV_EMAIL and EXPO_PUBLIC_DEV_PASSWORD in .env.local.' });
			return;
		}
		void authClient.signIn.email({ email, password }).then(({ error }) => {
			if (error) toast.error('Test sign-in failed', { description: authErrorMessage(error) });
			else completeOnboarding();
			setSignInFinished(true);
		});
	}, [action, email, password, completeOnboarding, resetOnboarding]);

	// This route sits outside the signed-in/onboarding guards, so leave it once the action is done.
	if (action === 'hof') return <Redirect href="/hall-of-fame" />;
	return !signingIn || signInFinished ? <Redirect href="/" /> : null;
}
