/** Digits that roll: each character sits in its own fixed slot, and a changed one slides in from above. Still under Reduce Motion. */
import { View } from 'react-native';
import Animated, { type EntryExitAnimationFunction, useReducedMotion, withTiming } from 'react-native-reanimated';

import { EASE } from '@/lib/motion';

function rollIn(height: number): EntryExitAnimationFunction {
	return () => {
		'worklet';
		return {
			initialValues: { opacity: 0, transform: [{ translateY: -height * 0.6 }] },
			animations: {
				opacity: withTiming(1, { duration: 260 }),
				transform: [{ translateY: withTiming(0, { duration: 320, easing: EASE }) }],
			},
		};
	};
}

function rollOut(height: number): EntryExitAnimationFunction {
	return () => {
		'worklet';
		return {
			initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
			animations: {
				opacity: withTiming(0, { duration: 220 }),
				transform: [{ translateY: withTiming(height * 0.6, { duration: 320, easing: EASE }) }],
			},
		};
	};
}

export function Rolling({
	text,
	size,
	color = '#FFFFFF',
	weight,
	family,
	charWidth = 0.62,
}: {
	text: string;
	size: number;
	color?: string;
	weight?: '200' | '300' | '700';
	family?: string;
	charWidth?: number;
}) {
	const reduceMotion = useReducedMotion();
	const height = Math.round(size * 1.18);
	return (
		<View className="flex-row" accessible={false}>
			{text.split('').map((ch, i) => (
				<View key={i} style={{ width: ch === ':' ? size * 0.32 : size * charWidth, height, overflow: 'hidden' }}>
					<Animated.Text
						key={ch}
						entering={reduceMotion ? undefined : rollIn(height)}
						exiting={reduceMotion ? undefined : rollOut(height)}
						style={{
							position: 'absolute',
							left: 0,
							right: 0,
							textAlign: 'center',
							fontSize: size,
							lineHeight: height,
							color,
							fontWeight: weight,
							fontFamily: family,
							fontVariant: ['tabular-nums'],
						}}
					>
						{ch}
					</Animated.Text>
				</View>
			))}
		</View>
	);
}

