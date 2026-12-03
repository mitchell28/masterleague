/**
 * Gold light rays fanning out from behind the reigning champion's card, like a trophy lit on a
 * stage: thin wedges of gold that fade out towards the edges, turning very slowly. They hold still
 * under Reduce Motion.
 */
import { useEffect } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
	Easing,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';

const COUNT = 24;
/** Each ray's width, in degrees; the rest of its 15° slot is gap. */
const SPREAD = 6;
/** One full turn takes this long: slow enough to read as light, not as a spinner. */
const TURN_MS = 120_000;

export function Rays({ size, color, style }: { size: number; color: string; style?: StyleProp<ViewStyle> }) {
	const reduceMotion = useReducedMotion();
	const turn = useSharedValue(0);

	useEffect(() => {
		if (reduceMotion) return;
		turn.set(withRepeat(withTiming(360, { duration: TURN_MS, easing: Easing.linear }), -1, false));
	}, [reduceMotion, turn]);

	const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));

	const r = size / 2;
	const wedges = Array.from({ length: COUNT }, (_, i) => {
		const a = ((i * 360) / COUNT) * (Math.PI / 180);
		const b = a + SPREAD * (Math.PI / 180);
		return `M${r},${r} L${r + r * Math.cos(a)},${r + r * Math.sin(a)} L${r + r * Math.cos(b)},${r + r * Math.sin(b)} Z`;
	});

	return (
		<Animated.View pointerEvents="none" style={[{ width: size, height: size }, spin, style]}>
			<Svg width={size} height={size}>
				<Defs>
					<RadialGradient id="rayFade" cx={r} cy={r} r={r} gradientUnits="userSpaceOnUse">
						<Stop offset="0" stopColor={color} stopOpacity={0.4} />
						<Stop offset="0.45" stopColor={color} stopOpacity={0.16} />
						<Stop offset="1" stopColor={color} stopOpacity={0} />
					</RadialGradient>
				</Defs>
				<G>
					{wedges.map((d) => (
						<Path key={d} d={d} fill="url(#rayFade)" />
					))}
				</G>
			</Svg>
		</Animated.View>
	);
}
