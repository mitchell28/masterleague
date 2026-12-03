/**
 * Onboarding progress: one smooth capsule track whose mint fill glides between steps (forward and
 * back) with a soft glow and a bright leading dot. No notches: one clean line. Lives in the
 * onboarding layout, so it never resets between screens (Predict uses it too).
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { EASE } from '@/lib/motion';
import { brand } from '@/lib/theme';

type Props = { index: number; total: number; reduceMotion?: boolean };

const TRACK = 6;
const DOT = 10;

export function StepProgress({ index, total, reduceMotion = false }: Props) {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const [width, setWidth] = useState(0);
	const progress = useSharedValue(index / total);

	useEffect(() => {
		const target = (index + 1) / total;
		progress.set(reduceMotion ? target : withTiming(target, { duration: 750, easing: EASE }));
	}, [index, total, reduceMotion, progress]);

	const fillStyle = useAnimatedStyle(() => ({ width: Math.max(TRACK, progress.value * width) }));
	const dotStyle = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, progress.value * width - DOT) }] }));

	return (
		<View
			onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
			style={{ height: DOT, justifyContent: 'center' }}
			accessibilityRole="progressbar"
			accessibilityLabel={`Step ${index + 1} of ${total}`}
			accessibilityValue={{ min: 0, max: total, now: index + 1 }}
		>
			<View style={{ height: TRACK, borderRadius: TRACK, backgroundColor: light ? '#0000000F' : '#FFFFFF1F', overflow: 'hidden' }}>
				<Animated.View style={[{ height: TRACK, borderRadius: TRACK, overflow: 'hidden' }, fillStyle]}>
					<LinearGradient colors={[light ? brand.mintDeep : '#1FCB7C', brand.mint]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
				</Animated.View>
			</View>
			<Animated.View
				style={[
					{
						position: 'absolute',
						left: 0,
						width: DOT,
						height: DOT,
						borderRadius: DOT,
						backgroundColor: '#FFFFFF',
						shadowColor: brand.mint,
						shadowOpacity: 0.9,
						shadowRadius: 8,
						shadowOffset: { width: 0, height: 0 },
					},
					dotStyle,
				]}
			/>
		</View>
	);
}

const BAR = 5;

/**
 * Onboarding progress as one bar per step, so you can see how many there are. Steps you've done
 * are full mint; the current one fills in from the left as you arrive (and empties if you go back).
 */
export function StepBars({ index, total, reduceMotion = false }: Props) {
	return (
		<View
			className="flex-row"
			style={{ gap: 6, height: DOT, alignItems: 'center' }}
			accessibilityRole="progressbar"
			accessibilityLabel={`Step ${index + 1} of ${total}`}
			accessibilityValue={{ min: 0, max: total, now: index + 1 }}
		>
			{Array.from({ length: total }, (_, i) => (
				<Bar key={i} filled={i <= index} delay={i === index ? 120 : 0} reduceMotion={reduceMotion} />
			))}
		</View>
	);
}

function Bar({ filled, delay, reduceMotion }: { filled: boolean; delay: number; reduceMotion: boolean }) {
	const fill = useSharedValue(filled ? 1 : 0);
	useEffect(() => {
		const to = filled ? 1 : 0;
		fill.set(reduceMotion ? to : withDelay(delay, withTiming(to, { duration: 600, easing: EASE })));
	}, [filled, delay, reduceMotion, fill]);
	const style = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));
	return (
		<View style={{ flex: 1, height: BAR, borderRadius: BAR, backgroundColor: '#FFFFFF1F' }}>
			<Animated.View
				style={[
					{
						height: BAR,
						borderRadius: BAR,
						backgroundColor: brand.mint,
						shadowColor: brand.mint,
						shadowOpacity: 0.8,
						shadowRadius: 6,
						shadowOffset: { width: 0, height: 0 },
					},
					style,
				]}
			/>
		</View>
	);
}
