/**
 * Two rows of crests drifting in opposite directions behind the welcome headline.
 * Reference: Dazn welcome's crest row (Pablooo), made ambient. Static under reduce-motion.
 */
import { Image } from 'expo-image';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
	Easing,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';

import { CLUBS, type Club } from '@/constants/clubs';

const SIZE = 52;
const GAP = 34;

export function CrestMarquee({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
	const half = Math.ceil(CLUBS.length / 2);
	return (
		<View pointerEvents="none" className="gap-7" style={{ transform: [{ rotate: '-8deg' }, { scale: 1.15 }] }}>
			<Row tone={tone} clubs={CLUBS.slice(0, half)} direction={-1} duration={38000} />
			<Row tone={tone} clubs={CLUBS.slice(half)} direction={1} duration={44000} />
			<Row tone={tone} clubs={[...CLUBS.slice(5), ...CLUBS.slice(0, 5)]} direction={-1} duration={52000} />
		</View>
	);
}

function Row({
	clubs,
	direction,
	duration,
	tone,
}: {
	clubs: readonly Club[];
	direction: 1 | -1;
	duration: number;
	tone: 'dark' | 'light';
}) {
	const reduceMotion = useReducedMotion();
	const span = clubs.length * (SIZE + GAP);
	const t = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) return;
		t.set(withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false));
	}, [t, duration, reduceMotion]);

	const style = useAnimatedStyle(() => ({
		transform: [{ translateX: direction === -1 ? -t.value * span : (t.value - 1) * span }],
	}));

	// Rendered twice so the loop has no seam.
	const items = [...clubs, ...clubs];
	return (
		<Animated.View className="flex-row" style={[{ gap: GAP }, style]}>
			{items.map((club, i) => (
				<Image
					key={`${club.id}-${i}`}
					source={{ uri: club.crest }}
					style={{ width: SIZE, height: SIZE }}
					contentFit="contain"
					blurRadius={tone === 'light' ? 1.5 : 2}
				/>
			))}
		</Animated.View>
	);
}
