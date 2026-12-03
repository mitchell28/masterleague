/**
 * Shared frame for the onboarding steps, in the welcome and sign-in look: the green scene behind,
 * a centred uppercase headline with the key words in mint, one helper line, the content, and the
 * white pill at the bottom. Minimal on purpose: no back button and no Skip (each step has its own
 * quiet way on). The progress bar and the football live in the onboarding layout, above this, so
 * they carry across steps.
 * Motion (lib/motion.ts): the content lands first, then the headline line by line, then the
 * helper. A change of `lines` (e.g. 'Locked in') replays the headline in place.
 * The content and the pill sit in a keyboard-avoiding view, so a step with a field (the invite)
 * keeps both above the keyboard; the headline and ball stay put, as the ball is drawn at a fixed spot.
 */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AnimatedHeadline } from '@/components/animated-headline';
import { NativeButton } from '@/components/native-button';
import { SafeAreaView } from '@/components/safe-area-view';
import { Backdrop } from '@/components/shaders/backdrop';
import { Text } from '@/components/ui/text';
import { BALL_SIZE, STEP_TEXT_HEIGHT } from '@/constants/onboarding';
import { heroIn, MOTION, riseIn } from '@/lib/motion';

type Props = {
	lines: readonly string[];
	helper: string;
	children: ReactNode;
	primaryLabel: string;
	onPrimary: () => void;
	primaryDisabled?: boolean;
	secondaryLabel?: string;
	onSecondary?: () => void;
};

export function OnboardingShell({ lines, helper, children, primaryLabel, onPrimary, primaryDisabled = false, secondaryLabel, onSecondary }: Props) {
	const helperDelay = MOTION.firstLineDelay + lines.length * MOTION.lineStagger + 40;
	const key = lines.join('|');

	return (
		<View className="flex-1 bg-black">
			<Backdrop />
			<SafeAreaView className="flex-1" edges={['top', 'bottom']}>
				{/* Room for the progress bar, which the onboarding layout draws here. */}
				<View className="h-14" />

				<View className="items-center gap-3 px-8 pt-2" style={{ height: STEP_TEXT_HEIGHT }}>
					<AnimatedHeadline
						key={key}
						lines={lines}
						align="center"
						accentClassName="text-mint"
						className="font-display-regular text-[30px] leading-[35px] tracking-[-0.2px] text-white uppercase"
					/>
					<Animated.View key={`${key}-helper`} entering={riseIn(helperDelay, 8)}>
						<Text className="text-center text-[16px] leading-6 text-white/70">{helper}</Text>
					</Animated.View>
				</View>

				{/* The football (in the onboarding layout) sits here, in the same place on every step. */}
				<View style={{ height: BALL_SIZE + 6 }} />

				<KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
					<Animated.View entering={heroIn()} className="flex-1 px-5 pt-4">
						{children}
					</Animated.View>

					<View className="gap-4 px-6 pt-4 pb-2">
						<NativeButton scheme="dark" label={primaryLabel} onPress={onPrimary} disabled={primaryDisabled} />
						{secondaryLabel && onSecondary ? <NativeButton scheme="dark" variant="link" label={secondaryLabel} onPress={onSecondary} /> : null}
					</View>
				</KeyboardAvoidingView>
			</SafeAreaView>
		</View>
	);
}
