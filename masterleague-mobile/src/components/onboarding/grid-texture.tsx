import { StyleSheet } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

/** Fine square grid over the welcome gradient, like the reference's textured backdrop. */
export function GridTexture({
	size = 22,
	opacity = 0.08,
	color = '#FFFFFF',
}: {
	size?: number;
	opacity?: number;
	color?: string;
}) {
	return (
		<Svg style={StyleSheet.absoluteFill} pointerEvents="none">
			<Defs>
				<Pattern id="grid" width={size} height={size} patternUnits="userSpaceOnUse">
					<Path d={`M ${size} 0 L 0 0 0 ${size}`} fill="none" stroke={color} strokeWidth={0.6} strokeOpacity={opacity} />
				</Pattern>
			</Defs>
			<Rect width="100%" height="100%" fill="url(#grid)" />
		</Svg>
	);
}
