/**
 * Shared frame for every Matchday Setup question screen. Follows the app's light/dark theme.
 * Look: Opal (the app's single design system): segmented story progress, centred sentence-case
 * headline with a mint accent word, one input, white native pill button.
 * Motion: the user's Dribbble onboarding reference (measured frame by frame, see lib/motion.ts):
 * the input lands first, then the eyebrow, then the headline line by line, then the helper.
 */
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { AnimatedHeadline } from '@/components/animated-headline';
import { NativeButton, NativeIconButton } from '@/components/native-button';
import { SafeAreaView } from '@/components/safe-area-view';
import { Text } from '@/components/ui/text';
import { BALL_SIZE, STEP_TEXT_HEIGHT, type OnboardingStep } from '@/constants/onboarding';
import { haptics } from '@/lib/haptics';
import { heroIn, MOTION, riseIn } from '@/lib/motion';
import { brand } from '@/lib/theme';

type Props = {
	/** Which step this is (the layout reads progress from the route; kept for clarity at call sites). */
	step: OnboardingStep;
	lines: readonly string[];
	helper: string;
	children: ReactNode;
	primaryLabel?: string;
	onPrimary: () => void;
	primaryDisabled?: boolean;
	secondaryLabel?: string;
	onSecondary?: () => void;
	onSkip?: () => void;
	/** Full-screen layer drawn behind everything, e.g. the club colour tint. */
	background?: ReactNode;
};

export function OnboardingShell({
	lines,
	helper,
	children,
	primaryLabel = 'Continue',
	onPrimary,
	primaryDisabled = false,
	secondaryLabel,
	onSecondary,
	onSkip,
	background,
}: Props) {
	const { theme } = useUniwind();
	const iconColor = theme === 'light' ? brand.navy : brand.chalk;
	const helperDelay = MOTION.firstLineDelay + lines.length * MOTION.lineStagger + 40;

	return (
		<View className="bg-background flex-1">
			{background}
			<SafeAreaView className="flex-1" edges={['top', 'bottom']}>
				<View className="h-14 flex-row items-center gap-4 px-5">
					{/* The first step after signing up has nothing behind it (the account screens are gone). */}
					{router.canGoBack() ? (
						<NativeIconButton
							systemImage="chevron.left"
							accessibilityLabel="Back"
							onPress={() => router.back()}
							fallbackIcon={<ArrowLeft size={22} color={iconColor} />}
						/>
					) : (
						<View className="size-11" />
					)}
					{/* The progress bar lives in the onboarding layout so it flows between steps. */}
					<View className="flex-1" />
					{onSkip ? (
						<Pressable
							accessibilityRole="button"
							hitSlop={12}
							onPress={() => {
								haptics.tap();
								onSkip();
							}}
							className="h-10 w-12 items-end justify-center active:opacity-60"
						>
							<Text className="font-body-medium text-muted-foreground text-base">Skip</Text>
						</Pressable>
					) : (
						<View className="w-12" />
					)}
				</View>

				{/* Fixed-height text block directly under the progress bar. */}
				<View className="items-center gap-3 px-8 pt-2" style={{ height: STEP_TEXT_HEIGHT }}>
					<AnimatedHeadline lines={lines} align="center" className="font-display-regular tracking-[-0.2px] uppercase text-foreground text-[28px] leading-[33px]" />
					<Animated.View entering={riseIn(helperDelay, 8)}>
						<Text className="text-muted-foreground text-center text-[16px] leading-6">{helper}</Text>
					</Animated.View>
				</View>

				{/* The football (in the onboarding layout) sits here, in the same place on every step. */}
				<View style={{ height: BALL_SIZE + 6 }} />

				<Animated.View entering={heroIn()} className="flex-1 justify-center">
					{children}
				</Animated.View>

				<View className="gap-1 px-6 pt-4 pb-2">
					<NativeButton label={primaryLabel} onPress={onPrimary} disabled={primaryDisabled} />
					{secondaryLabel && onSecondary ? (
						<NativeButton variant="link" label={secondaryLabel} onPress={onSecondary} />
					) : null}
				</View>
			</SafeAreaView>
		</View>
	);
}

