import { Stack, usePathname } from 'expo-router';
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';

import { Football } from '@/components/onboarding/football';
import { StepProgress } from '@/components/onboarding/step-progress';
import { BALL_SIZE, isOnboardingStep, ONBOARDING_STEPS, STEP_TEXT_HEIGHT } from '@/constants/onboarding';
import { quickFadeIn, quickFadeOut } from '@/lib/motion';
import { navTheme } from '@/lib/theme';

export const unstable_settings = { anchor: 'welcome' };

/** Height of the step screens' top bar (back, progress, Skip). The ball sits just below it. */
const TOP_BAR = 56;

/**
 * Onboarding follows the app theme. Steps cross-fade quickly so each screen clears and rebuilds,
 * while the progress bar and one cartoon football stay mounted above them in the same spot: the bar
 * flows between segments and the ball rolls forward or back as you move, idling with a slow spin.
 */
export default function OnboardingLayout() {
	const { theme } = useUniwind();
	const scheme = theme === 'light' ? 'light' : 'dark';
	const pathname = usePathname();
	const insets = useSafeAreaInsets();
	const reduceMotion = useReducedMotion();
	const slug = pathname.replace(/^\//, '');
	const stepIndex = isOnboardingStep(slug) ? ONBOARDING_STEPS.indexOf(slug) : -1;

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
			{stepIndex >= 0 ? (
				<>
					{/* Between the back button (left) and Skip (right) of the step screens' top bar. */}
					<Animated.View
						entering={quickFadeIn}
						exiting={quickFadeOut}
						pointerEvents="none"
						style={{ position: 'absolute', top: insets.top + TOP_BAR / 2 - 5, left: 80, right: 84 }}
					>
						<StepProgress index={stepIndex} total={ONBOARDING_STEPS.length} reduceMotion={reduceMotion} />
					</Animated.View>
					<Animated.View
						entering={quickFadeIn}
						exiting={quickFadeOut}
						pointerEvents="none"
						style={{ position: 'absolute', top: insets.top + TOP_BAR + STEP_TEXT_HEIGHT, alignSelf: 'center' }}
					>
						<Football step={stepIndex} size={BALL_SIZE} reduceMotion={reduceMotion} />
					</Animated.View>
				</>
			) : null}
		</View>
	);
}
