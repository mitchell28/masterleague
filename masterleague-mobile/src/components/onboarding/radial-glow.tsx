import { StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

/** Soft radial light, centred at (cx, cy) in percent. Smoother than stacked linear gradients. */
export function RadialGlow({ color, cx = '50%', cy = '30%', r = '60%', opacity = 0.6 }: {
	color: string;
	cx?: string;
	cy?: string;
	r?: string;
	opacity?: number;
}) {
	return (
		<Svg style={StyleSheet.absoluteFill} pointerEvents="none">
			<Defs>
				<RadialGradient id="glow" cx={cx} cy={cy} r={r} gradientUnits="objectBoundingBox">
					<Stop offset="0" stopColor={color} stopOpacity={opacity} />
					<Stop offset="1" stopColor={color} stopOpacity={0} />
				</RadialGradient>
			</Defs>
			<Rect width="100%" height="100%" fill="url(#glow)" />
		</Svg>
	);
}
