/**
 * Development shortcuts (no effect in production builds). In Expo Go:
 *   exp://<host>:<port>/--/dev?action=skip   → mark onboarding done, land on Home
 *   exp://<host>:<port>/--/dev?action=reset  → replay onboarding from the welcome screen
 *   exp://<host>:<port>/--/dev?action=seed   → fill in a few sample predictions (to check predicted states)
 */
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { useAppStore } from '@/stores/app';
import { usePredictions } from '@/stores/predictions';

export default function DevShortcuts() {
	const { action } = useLocalSearchParams<{ action?: 'skip' | 'reset' | 'seed' }>();
	const completeOnboarding = useAppStore((s) => s.completeOnboarding);
	const resetOnboarding = useAppStore((s) => s.resetOnboarding);
	const setPrediction = usePredictions((s) => s.set);
	useEffect(() => {
		if (!__DEV__) return;
		if (action === 'skip') completeOnboarding();
		if (action === 'reset') resetOnboarding();
		if (action === 'seed') {
			setPrediction('f-headline', { home: 2, away: 1 });
			setPrediction('f-1', { home: 1, away: 1 });
			setPrediction('f-2', { home: 0, away: 2 });
		}
	}, [action, completeOnboarding, resetOnboarding, setPrediction]);
	return __DEV__ ? null : <Redirect href="/" />;
}
