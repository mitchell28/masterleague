/**
 * Onboarding progress: one smooth capsule track whose mint fill glides between steps (forward and
 * back) with a soft glow and a bright leading dot; small notches mark the five steps. Lives in the
 * onboarding layout, so it never resets between screens.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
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
				{/* Step notches. */}
				{width > 0
					? Array.from({ length: total - 1 }, (_, i) => (
							<View
								key={i}
								style={{
									position: 'absolute',
									left: ((i + 1) / total) * width - 1,
									top: 0,
									bottom: 0,
									width: 2,
									backgroundColor: light ? brand.light : brand.ink,
									opacity: 0.9,
								}}
							/>
						))
					: null}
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
