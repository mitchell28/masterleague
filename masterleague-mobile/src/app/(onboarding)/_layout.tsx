import { Stack, useGlobalSearchParams, usePathname } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';

import { Football } from '@/components/onboarding/football';
import { StepChapters } from '@/components/onboarding/step-progress';
import { BALL_SIZE, isOnboardingStep, journeyProgress, PROGRESS_INSET, STEP_TEXT_HEIGHT } from '@/constants/onboarding';
import { authClient } from '@/lib/auth-client';
import { quickFadeIn, quickFadeOut } from '@/lib/motion';
import { navTheme } from '@/lib/theme';
import { useAppStore } from '@/stores/app';
import { useOnboardingFx } from '@/stores/onboarding';

export const unstable_settings = { anchor: 'welcome' };

/** Height of every onboarding screen's top bar (the progress sits centred in it). The ball sits just below it. */
const TOP_BAR = 56;

/**
 * Onboarding sits on the welcome screen's green scene. Steps cross-fade quickly so each screen clears and rebuilds,
 * while the progress bar and one cartoon football stay mounted above them in the same spot: the bar
 * moves its glass pill from chapter to chapter and the ball rolls forward or back as you move, idling with a slow spin.
 */
export default function OnboardingLayout() {
	const { theme } = useUniwind();
	const scheme = theme === 'light' ? 'light' : 'dark';
	const pathname = usePathname();
	const insets = useSafeAreaInsets();
	const reduceMotion = useReducedMotion();
	// Extra turns asked for by a step (e.g. 'Lock in my pick'), on top of one per step.
	const rolls = useOnboardingFx((s) => s.rolls);
	// The finale is handing over to Home: the bar fades out with the ball.
	const leaving = useOnboardingFx((s) => s.leaving);
	const params = useGlobalSearchParams<{ mode?: string; fresh?: string }>();
	const slug = pathname.replace(/^\//, '');
	const hasFirstPick = useAppStore((st) => !!st.answers.firstPick);
	const leagueChoice = useAppStore((st) => st.answers.leagueChoice);
	// The progress bar sits on every onboarding page; the football only on the step screens.
	const live = journeyProgress(slug, params, { hasFirstPick, leagueChoice });
	// Signed in, the welcome screen only redirects to the next step (e.g. after the code screen's
	// dismissAll). Keep the bar and ball where they were for that moment instead of dropping them out.
	const session = authClient.useSession();
	const passingThrough = slug === 'welcome' && !!session.data;
	const [held, setHeld] = useState({ progress: live, ball: isOnboardingStep(slug) });
	if (!passingThrough && (held.progress?.index !== live?.index || held.progress?.total !== live?.total || held.progress?.chapters.length !== live?.chapters.length || held.ball !== isOnboardingStep(slug))) {
		setHeld({ progress: live, ball: isOnboardingStep(slug) });
	}
	const progress = leaving ? null : passingThrough ? held.progress : live;
	const showBall = passingThrough ? held.ball : isOnboardingStep(slug);

	return (
		<View style={{ flex: 1 }}>
			<Stack
				screenOptions={{
					headerShown: false,
					animation: 'fade',
					animationDuration: 220,
					contentStyle: { backgroundColor: navTheme[scheme].colors.background },
				}}
			>
				<Stack.Screen name="welcome" />
			</Stack>
			{progress ? (
				// Centred in the screen's top bar.
				<Animated.View
					entering={quickFadeIn}
					exiting={quickFadeOut}
					pointerEvents="none"
					style={{ position: 'absolute', top: insets.top + TOP_BAR / 2 - 15, left: PROGRESS_INSET, right: PROGRESS_INSET }}
				>
					<StepChapters progress={progress} reduceMotion={reduceMotion} />
				</Animated.View>
			) : null}
			{showBall ? (
				<Animated.View
					entering={quickFadeIn}
					exiting={quickFadeOut}
					pointerEvents="none"
					style={{ position: 'absolute', top: insets.top + TOP_BAR + STEP_TEXT_HEIGHT, alignSelf: 'center' }}
				>
					<Football step={(progress?.index ?? 0) + rolls} size={BALL_SIZE} reduceMotion={reduceMotion} />
				</Animated.View>
			) : null}
		</View>
	);
}
