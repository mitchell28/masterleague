import { Stack, useGlobalSearchParams, usePathname } from 'expo-router';
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';

import { Football } from '@/components/onboarding/football';
import { StepBars } from '@/components/onboarding/step-progress';
import { BALL_SIZE, isOnboardingStep, JOURNEY, journeyIndex, STEP_TEXT_HEIGHT } from '@/constants/onboarding';
import { quickFadeIn, quickFadeOut } from '@/lib/motion';
import { navTheme } from '@/lib/theme';
import { useOnboardingFx } from '@/stores/onboarding';

export const unstable_settings = { anchor: 'welcome' };

/** Height of every onboarding screen's top bar (the progress sits centred in it). The ball sits just below it. */
const TOP_BAR = 56;

/**
 * Onboarding sits on the welcome screen's green scene. Steps cross-fade quickly so each screen clears and rebuilds,
 * while the progress bar and one cartoon football stay mounted above them in the same spot: the bar
 * flows between segments and the ball rolls forward or back as you move, idling with a slow spin.
 */
export default function OnboardingLayout() {
	const { theme } = useUniwind();
	const scheme = theme === 'light' ? 'light' : 'dark';
	const pathname = usePathname();
	const insets = useSafeAreaInsets();
	const reduceMotion = useReducedMotion();
	// Extra turns asked for by a step (e.g. 'Lock in my pick'), on top of one per step.
	const rolls = useOnboardingFx((s) => s.rolls);
	const params = useGlobalSearchParams<{ mode?: string; fresh?: string }>();
	const slug = pathname.replace(/^\//, '');
	// One bar per step from the league step to reminders, carried across the account screens so it
	// never drops out or jumps; the football only lives on the step screens.
	const progress = journeyIndex(slug, params);
	const showBall = isOnboardingStep(slug);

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
			{progress >= 0 ? (
				// Centred in the screen's top bar.
				<Animated.View
					entering={quickFadeIn}
					exiting={quickFadeOut}
					pointerEvents="none"
					style={{ position: 'absolute', top: insets.top + TOP_BAR / 2 - 5, left: 110, right: 110 }}
				>
					<StepBars index={progress} total={JOURNEY.length} reduceMotion={reduceMotion} />
				</Animated.View>
			) : null}
			{showBall ? (
				<Animated.View
					entering={quickFadeIn}
					exiting={quickFadeOut}
					pointerEvents="none"
					style={{ position: 'absolute', top: insets.top + TOP_BAR + STEP_TEXT_HEIGHT, alignSelf: 'center' }}
				>
					<Football step={Math.max(0, progress) + rolls} size={BALL_SIZE} reduceMotion={reduceMotion} />
				</Animated.View>
			) : null}
		</View>
	);
}
