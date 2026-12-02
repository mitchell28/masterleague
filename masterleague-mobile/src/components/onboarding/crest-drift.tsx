/**
 * The welcome scene's centrepiece: Premier League crests floating in frosted-glass circles, in three
 * rows tilted to the backdrop's light angle and drifting along it. All crests are the same size (SVGs
 * for sharpness); depth comes from opacity, softness and speed. Kept to the middle band
 * with soft fades at its edges, clear of the logo and the headline. Shared by welcome and sign-in so the two screens read as one scene.
 * Static under Reduce Motion.
 */
import MaskedViewImpl, { type MaskedViewProps } from '@react-native-masked-view/masked-view';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { CLUBS, type Club } from '@/constants/clubs';

/** The package's class type doesn't satisfy React 19's JSX types; the component itself works. */
const MaskedView = MaskedViewImpl as unknown as React.ComponentType<MaskedViewProps>;

/** Matches the backdrop shader's light direction (down-right from the upper left). */
const ANGLE = '-8deg';

type RowSpec = { clubs: readonly Club[]; size: number; gap: number; direction: 1 | -1; duration: number; opacity: number; blur: number };

const SIZE = 34;

// Outer rows share one size; the middle row is slightly larger. Depth also comes from opacity, softness and speed.
const ROWS: RowSpec[] = [
	{ clubs: CLUBS.slice(12).concat(CLUBS.slice(0, 4)), size: SIZE, gap: 30, direction: -1, duration: 160000, opacity: 0.45, blur: 1.2 },
	// The middle row is a touch bigger and crisp: the focal row.
	{ clubs: CLUBS.slice(0, 10), size: 40, gap: 30, direction: 1, duration: 120000, opacity: 0.95, blur: 0 },
	{ clubs: CLUBS.slice(10), size: SIZE, gap: 30, direction: -1, duration: 140000, opacity: 0.65, blur: 0.5 },
];

export function CrestDrift({ top = '9%', bottom = '42%' }: { top?: `${number}%`; bottom?: `${number}%` }) {
	return (
		<MaskedView
			pointerEvents="none"
			style={[StyleSheet.absoluteFill, { top, bottom }]}
			maskElement={
				// Soft fade at the top and bottom of the band so crests never crowd the logo or the text.
				<LinearGradient colors={['transparent', '#000', '#000', 'transparent']} locations={[0, 0.2, 0.72, 1]} style={StyleSheet.absoluteFill} />
			}
		>
			<View style={{ flex: 1, justifyContent: 'center', gap: 18, transform: [{ rotate: ANGLE }, { scale: 1.2 }] }}>
				{ROWS.map((row, i) => (
					<Row key={i} {...row} />
				))}
			</View>
		</MaskedView>
	);
}

function Row({ clubs, size, gap, direction, duration, opacity, blur }: RowSpec) {
	const reduceMotion = useReducedMotion();
	const bubble = size + 18;
	const span = clubs.length * (bubble + gap);
	const t = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) return;
		t.set(withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false));
	}, [t, duration, reduceMotion]);

	const style = useAnimatedStyle(() => ({
		transform: [{ translateX: direction === 1 ? (t.value - 1) * span : -t.value * span }],
	}));

	// Rendered twice so the loop has no seam.
	const items = [...clubs, ...clubs];
	return (
		<Animated.View style={[{ flexDirection: 'row', gap, opacity }, style]}>
			{items.map((club, i) => (
				<View
					key={`${club.id}-${i}`}
					style={{
						width: bubble,
						height: bubble,
						borderRadius: bubble,
						alignItems: 'center',
						justifyContent: 'center',
						backgroundColor: '#FFFFFF14',
						borderWidth: StyleSheet.hairlineWidth,
						borderColor: '#FFFFFF2E',
					}}
				>
					<Image source={{ uri: club.crest }} style={{ width: size, height: size }} contentFit="contain" blurRadius={blur} />
				</View>
			))}
		</Animated.View>
	);
}
