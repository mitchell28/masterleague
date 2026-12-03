/**
 * A Master League card, the same card the website deals on its landing page and Hall of Fame: a
 * mint frame with the site's two cut corners, a navy face mown in stripes like a pitch, the logo
 * and a label along the top, a hexagon badge, a big name, a line under it and a strip along the
 * foot. The reigning champion's card is the same card in solid gold.
 *
 * Everything is measured in `em`, a fourteenth of the card's width, so one `width` sizes it all.
 */
import MaskedViewImpl, { type MaskedViewProps } from '@react-native-masked-view/masked-view';
import { Image } from 'expo-image';
import { Crown } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Pattern, Polygon, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { brand } from '@/lib/theme';

// The package's class types don't fit React 19's JSX types; same cast as onboarding/crest-drift.tsx.
const MaskedView = MaskedViewImpl as unknown as React.ComponentType<MaskedViewProps>;

const NAVY = '#070C18';
/** The reigning champion's card is gold: a gold face in a near-black frame. */
const GOLD = '#F5C451';
const GOLD_INK = '#2A1C02';
const GOLD_FRAME = '#1A1204';
const STRIPE_A = '#0C1528';
const STRIPE_B = '#0F1A31';

type Props = {
	width: number;
	/** Top right, e.g. "2025/26" or "#1". */
	label: string;
	/** In the hexagon: a number, or a crown for the reigning champion. */
	badge: number | 'crown';
	name: string;
	note: string;
	footLeft: string;
	footRight: string;
	/** The reigning champion's card: solid gold. */
	reigning?: boolean;
	accessibilityLabel: string;
	style?: StyleProp<ViewStyle>;
	/** Drawn over the card and cut to its shape, e.g. a sweep of light. */
	overlay?: ReactNode;
};

/** "x,y x,y …" for an SVG polygon. */
const pts = (points: [number, number][]) => points.map(([x, y]) => `${x},${y}`).join(' ');

export function MlCard({
	width: w,
	label,
	badge,
	name,
	note,
	footLeft,
	footRight,
	reigning = false,
	accessibilityLabel,
	style,
	overlay,
}: Props) {
	const em = w / 14;
	const h = 19.5 * em;
	const b = 0.22 * em; // frame width
	const cut = 1.8 * em;
	const cutIn = 1.7 * em;
	const footH = 2.1 * em;
	const hex = 4.4 * em;
	const hexTop = 3.5 * em;
	const cx = w / 2;
	const outline = pts([
		[0, 0],
		[w - cut, 0],
		[w, cut],
		[w, h],
		[cut, h],
		[0, h - cut],
	]);

	const frame = reigning ? GOLD_FRAME : brand.mint;
	const ink = reigning ? GOLD_INK : '#FFFFFF';
	const soft = reigning ? 'rgba(42,28,2,0.75)' : 'rgba(255,255,255,0.72)';
	const accent = reigning ? GOLD_INK : brand.mint;
	const hexFill = reigning ? GOLD_FRAME : brand.mint;
	const hexInk = reigning ? GOLD : brand.mintInk;
	const footFill = reigning ? GOLD_FRAME : brand.mint;
	const footInk = reigning ? GOLD : brand.mintInk;

	return (
		<View accessible accessibilityLabel={accessibilityLabel} style={[{ width: w, height: h }, style]}>
			{/*
			 * The drop shadow comes from a solid block tucked inside the card (inset far enough to stay
			 * behind the cut corners), since iOS can't work out a shadow for a see-through view quickly.
			 */}
			<View style={[styles.shadow, { top: em, left: em, right: em, bottom: em }]} />
			<Svg width={w} height={h} style={StyleSheet.absoluteFill}>
				<Defs>
					<Pattern id="mown" patternUnits="userSpaceOnUse" x={0} y={0} width={3.5 * em} height={h}>
						<Rect x={0} y={0} width={1.75 * em} height={h} fill={STRIPE_A} />
						<Rect x={1.75 * em} y={0} width={1.75 * em} height={h} fill={STRIPE_B} />
					</Pattern>
				</Defs>
				{/* The frame, then the face inside it */}
				<Polygon points={outline} fill={frame} />
				<Polygon
					points={pts([
						[b, b],
						[w - b - cutIn, b],
						[w - b, b + cutIn],
						[w - b, h - b],
						[b + cutIn, h - b],
						[b, h - b - cutIn],
					])}
					fill={reigning ? GOLD : 'url(#mown)'}
				/>
				{/* The hexagon badge */}
				<Polygon
					points={pts([
						[cx, hexTop],
						[cx + hex / 2, hexTop + hex * 0.25],
						[cx + hex / 2, hexTop + hex * 0.75],
						[cx, hexTop + hex],
						[cx - hex / 2, hexTop + hex * 0.75],
						[cx - hex / 2, hexTop + hex * 0.25],
					])}
					fill={hexFill}
				/>
				{/* The strip along the foot, following the face's cut corner */}
				<Polygon
					points={pts([
						[b, h - b - footH],
						[w - b, h - b - footH],
						[w - b, h - b],
						[b + cutIn, h - b],
						[b, h - b - cutIn],
					])}
					fill={footFill}
				/>
			</Svg>

			<View style={[styles.top, { top: em, left: em, right: 2 * em }]}>
				<Image
					source={require('@/assets/brand/masterleague.svg')}
					style={{ width: 4.2 * em, height: 2 * em }}
					contentFit="contain"
					tintColor={reigning ? GOLD_INK : undefined}
				/>
				<Text className="font-body-bold" style={{ fontSize: 0.9 * em, color: accent }}>
					{label}
				</Text>
			</View>

			<View style={[styles.centre, { top: hexTop, width: w, height: hex }]}>
				{badge === 'crown' ? (
					<Crown size={1.9 * em} color={hexInk} strokeWidth={2.4} />
				) : (
					<Text
						className="font-display-bold"
						style={{ fontSize: 1.9 * em, lineHeight: 2.2 * em, color: hexInk, fontVariant: ['tabular-nums'] }}
					>
						{badge}
					</Text>
				)}
			</View>

			<View style={[styles.centre, { top: hexTop + hex + 0.6 * em, width: w, paddingHorizontal: 0.6 * em }]}>
				<Text
					className="font-display-bold uppercase"
					numberOfLines={1}
					adjustsFontSizeToFit
					minimumFontScale={0.6}
					style={{ fontSize: 2.2 * em, lineHeight: 2.5 * em, color: ink, letterSpacing: -0.03 * 2.2 * em }}
				>
					{name}
				</Text>
				<Text className="font-body-bold" numberOfLines={1} style={{ fontSize: 0.9 * em, marginTop: 0.2 * em, color: soft }}>
					{note}
				</Text>
			</View>

			<View style={[styles.foot, { left: 2.2 * em, right: 2.2 * em, bottom: b, height: footH }]}>
				<Text className="font-body-bold" style={{ fontSize: 0.85 * em, color: footInk }}>
					{footLeft}
				</Text>
				<Text className="font-body-bold" style={{ fontSize: 0.85 * em, color: footInk, fontVariant: ['tabular-nums'] }}>
					{footRight}
				</Text>
			</View>

			{overlay ? (
				<MaskedView
					pointerEvents="none"
					style={StyleSheet.absoluteFill}
					maskElement={
						<Svg width={w} height={h}>
							<Polygon points={outline} fill="#000" />
						</Svg>
					}
				>
					{overlay}
				</MaskedView>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	shadow: {
		position: 'absolute',
		backgroundColor: NAVY,
		shadowColor: '#000',
		shadowOpacity: 0.5,
		shadowRadius: 20,
		shadowOffset: { width: 0, height: 14 },
	},
	top: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
	centre: { position: 'absolute', left: 0, alignItems: 'center', justifyContent: 'center' },
	foot: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
