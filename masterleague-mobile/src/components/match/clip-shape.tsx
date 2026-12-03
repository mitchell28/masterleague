/**
 * Draws a CSS clip-path polygon (percent points) as an SVG fill sized to its parent.
 * Lets the app reuse masterleague.app's angled card and badge shapes exactly.
 */
import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Polygon, Stop } from 'react-native-svg';

export type PercentPoint = readonly [x: number, y: number];

export const toPoints = (points: readonly PercentPoint[], width: number, height: number) =>
	points.map(([x, y]) => `${(x / 100) * width},${(y / 100) * height}`).join(' ');

type Layer = {
	points: readonly PercentPoint[];
	fill: string;
	/** Optional gradient across the shape; overrides `fill`. */
	gradient?: readonly [string, string];
	/** Which way the gradient runs: top to bottom (default) or left to right. */
	gradientAxis?: 'vertical' | 'horizontal';
	/** Optional hairline outline. */
	stroke?: string;
};

type Props = {
	layers: readonly Layer[];
	children?: ReactNode;
	style?: StyleProp<ViewStyle>;
	className?: string;
};

export function ClipShape({ layers, children, style, className }: Props) {
	const id = useId().replace(/:/g, '');
	const [size, setSize] = useState({ width: 0, height: 0 });
	const onLayout = (e: LayoutChangeEvent) => {
		const { width, height } = e.nativeEvent.layout;
		if (width !== size.width || height !== size.height) setSize({ width, height });
	};
	return (
		<View onLayout={onLayout} style={style} className={className}>
			{size.width > 0 ? (
				<Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} pointerEvents="none">
					<Defs>
						{layers.map((layer, i) =>
							layer.gradient ? (
								<LinearGradient
									key={i}
									id={`${id}-g${i}`}
									x1="0"
									y1="0"
									x2={layer.gradientAxis === 'horizontal' ? '1' : '0'}
									y2={layer.gradientAxis === 'horizontal' ? '0' : '1'}
								>
									<Stop offset="0" stopColor={layer.gradient[0]} />
									<Stop offset="1" stopColor={layer.gradient[1]} />
								</LinearGradient>
							) : null
						)}
					</Defs>
					{layers.map((layer, i) => (
						<Polygon
							key={i}
							points={toPoints(layer.points, size.width, size.height)}
							fill={layer.gradient ? `url(#${id}-g${i})` : layer.fill}
							stroke={layer.stroke}
							strokeWidth={layer.stroke ? 1 : 0}
							strokeLinejoin="round"
						/>
					))}
				</Svg>
			) : null}
			{children}
		</View>
	);
}

/** Shapes copied from PredictionCardV2.svelte on the website. */
export const SHAPES = {
	card: [
		[0, 9], [5, 0], [35, 0], [40, 13], [60, 13], [65, 0], [95, 0], [100, 9],
		[100, 91], [95, 100], [65, 100], [60, 87], [40, 87], [35, 100], [5, 100], [0, 91],
	],
	topNotch: [[35, 0], [65, 0], [60, 13], [40, 13]],
	bottomNotch: [[40, 87], [60, 87], [65, 100], [35, 100]],
	dateBadge: [[8, 0], [100, 0], [100, 76], [91, 100], [0, 100], [0, 29]],
	stepper: [[19, 0], [100, 0], [100, 85], [81, 100], [0, 100], [0, 15]],
} as const satisfies Record<string, readonly PercentPoint[]>;
