/**
 * The Hall of Fame's trading card (trial; ml-card.tsx is the striped card it replaces), with the
 * site's two cut corners: the crown (or the title number) and season top-left, the logo top-right,
 * the name big near the foot and a plate under it.
 *  - The reigning champion's card is the only holographic one: a gold foil frame and face with the
 *    logo spaced evenly across it, a rainbow wash and diagonal sheen, and on top a live holo foil
 *    that follows the card's tilt (holo-foil.tsx).
 *  - Past champions are plain: navy mown in stripes like a pitch, inside a thin mint outline.
 *
 * Everything is measured in `em`, a fourteenth of the card's width, so one `width` sizes it all.
 */
import MaskedViewImpl, { type MaskedViewProps } from '@react-native-masked-view/masked-view';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Pattern, Polygon, Rect, Stop } from 'react-native-svg';

import { HoloFoil } from '@/components/hall-of-fame/holo-foil';
import { Text } from '@/components/ui/text';

// The package's class types don't fit React 19's JSX types; same cast as onboarding/crest-drift.tsx.
const MaskedView = MaskedViewImpl as unknown as React.ComponentType<MaskedViewProps>;

const LOGO = require('@/assets/brand/masterleague.svg');

/** Foil colours: a light edge, the colour itself, a deep shade; then the ink on it and a near-black. */
const FOIL = {
	gold: { light: '#FFE9A8', mid: '#F5C451', deep: '#C38A24', ink: '#2A1C02', dark: '#1A1204' },
	mint: { light: '#B6FFDC', mid: '#31FF9A', deep: '#10A85D', ink: '#002815', dark: '#070C18' },
} as const;

/** The reigning card's rainbow wash, laid diagonally across the gold. */
const HOLO = [
	'rgba(255,80,200,0)',
	'rgba(255,80,200,0.2)',
	'rgba(80,220,255,0.22)',
	'rgba(120,255,160,0.18)',
	'rgba(255,230,90,0.2)',
	'rgba(255,80,200,0)',
] as const;

/** A past champion's navy face, mown in two shades of stripe. */
const STRIPES = ['#0C1528', '#101C35'] as const;
/** The thin mint outline round a past champion's card. */
const OUTLINE = 1.5;

type Props = {
	width: number;
	/** Under the crown or number, e.g. "2025/26". */
	label: string;
	/** Top-left: a number (which title it was), or a crown for the reigning champion. */
	badge: number | 'crown';
	name: string;
	/** On the plate along the foot, e.g. "Reigning champion" or "8th title". */
	note: string;
	/** The reigning champion's card: gold foil. */
	reigning?: boolean;
	accessibilityLabel: string;
	style?: StyleProp<ViewStyle>;
	/** Drawn over the card and cut to its shape, e.g. a sweep of light. */
	overlay?: ReactNode;
	/** Where a finger is on the card (-1 to 1), so the reigning card's holo follows the tilt. */
	tilt?: { across: SharedValue<number>; down: SharedValue<number> };
	/** A small card in a grid: no corner logo, and the season and title set larger to stay readable. */
	compact?: boolean;
};

/** "x,y x,y …" for an SVG polygon. */
const pts = (points: [number, number][]) => points.map(([x, y]) => `${x},${y}`).join(' ');

export function HoloCard({
	width: w,
	label,
	badge,
	name,
	note,
	reigning = false,
	accessibilityLabel,
	style,
	overlay,
	tilt,
	compact = false,
}: Props) {
	const em = w / 14;
	const h = 19.6 * em;
	// The gold card's foil frame is a fifth of an em; a past champion's card is just outlined.
	const b = reigning ? 0.2 * em : OUTLINE / 2;
	const cut = 1.6 * em;
	const foil = reigning ? FOIL.gold : FOIL.mint;
	const ink = reigning ? foil.ink : '#FFFFFF';

	const outline = pts([
		[0, 0],
		[w - cut, 0],
		[w, cut],
		[w, h],
		[cut, h],
		[0, h - cut],
	]);
	const facePoints: [number, number][] = [
		[b, b],
		[w - b - cut, b],
		[w - b, b + cut],
		[w - b, h - b],
		[b + cut, h - b],
		[b, h - b - cut],
	];
	const faceShape = pts(facePoints);
	const cardMask = (
		<Svg width={w} height={h}>
			<Polygon points={faceShape} fill="#000" />
		</Svg>
	);
	const stripe = 1.75 * em;

	return (
		<View accessible accessibilityLabel={accessibilityLabel} style={[{ width: w, height: h }, style]}>
			{/* The drop shadow, from a solid block tucked inside the card (see ml-card.tsx) */}
			<View style={[styles.shadow, { top: em, left: em, right: em, bottom: em, backgroundColor: foil.dark }]} />

			{reigning ? (
				<>
					<Svg width={w} height={h} style={StyleSheet.absoluteFill}>
						<Defs>
							<SvgGradient id="frame" x1="0" y1="0" x2="1" y2="1">
								<Stop offset="0" stopColor={foil.light} />
								<Stop offset="0.35" stopColor={foil.mid} />
								<Stop offset="0.7" stopColor={foil.deep} />
								<Stop offset="1" stopColor={foil.light} />
							</SvgGradient>
							<SvgGradient id="face" x1="0" y1="0" x2="1" y2="0.75">
								<Stop offset="0" stopColor={foil.light} />
								<Stop offset="0.28" stopColor={foil.mid} />
								<Stop offset="0.56" stopColor={foil.deep} />
								<Stop offset="0.78" stopColor={foil.mid} />
								<Stop offset="1" stopColor={foil.light} />
							</SvgGradient>
						</Defs>
						<Polygon points={outline} fill="url(#frame)" />
						<Polygon points={faceShape} fill="url(#face)" />
					</Svg>
					<MaskedView pointerEvents="none" style={StyleSheet.absoluteFill} maskElement={cardMask}>
						<LogoPattern em={em} w={w} h={h} />
						{/* The shimmer: a rainbow wash and a diagonal white sheen across the gold */}
						<LinearGradient colors={HOLO} start={{ x: 0, y: 0.15 }} end={{ x: 1, y: 0.85 }} style={StyleSheet.absoluteFill} />
						<LinearGradient
							colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']}
							locations={[0.32, 0.43, 0.54]}
							start={{ x: 0, y: 0.1 }}
							end={{ x: 1, y: 0.9 }}
							style={StyleSheet.absoluteFill}
						/>
					</MaskedView>
				</>
			) : (
				<Svg width={w} height={h} style={StyleSheet.absoluteFill}>
					<Defs>
						<Pattern id="stripes" x={b} y={0} width={2 * stripe} height={h} patternUnits="userSpaceOnUse">
							<Rect x={0} y={0} width={stripe} height={h} fill={STRIPES[0]} />
							<Rect x={stripe} y={0} width={stripe} height={h} fill={STRIPES[1]} />
						</Pattern>
					</Defs>
					<Polygon points={faceShape} fill="url(#stripes)" stroke={foil.mid} strokeWidth={OUTLINE} strokeLinejoin="round" />
				</Svg>
			)}

			{/* Only the champion's card is holographic */}
			{reigning ? <HoloFoil width={w} height={h} shape={facePoints} across={tilt?.across} down={tilt?.down} /> : null}

			{/* Top-left: the crown or number with the season; top-right: the logo */}
			<View style={{ position: 'absolute', top: 1 * em, left: 1 * em }}>
				{badge === 'crown' ? (
					<CrownMark size={2.7 * em} ink={ink} shine={foil.light} />
				) : (
					<Text
						className="font-display-bold"
						style={{ fontSize: 3.2 * em, lineHeight: 3.2 * em, color: foil.mid, fontVariant: ['tabular-nums'] }}
					>
						{badge}
					</Text>
				)}
				<Text
					className="font-body-bold"
					style={{
						fontSize: (compact ? 1.1 : 0.75) * em,
						lineHeight: (compact ? 1.4 : 1) * em,
						marginTop: 0.3 * em,
						color: ink,
						opacity: 0.8,
					}}
				>
					{label}
				</Text>
			</View>
			{compact ? null : (
				<Image
					source={LOGO}
					style={{
						position: 'absolute',
						top: 1.1 * em,
						right: 1.9 * em,
						width: 3.8 * em,
						height: 1.8 * em,
						opacity: reigning ? 0.72 : 1,
					}}
					contentFit="contain"
					tintColor={reigning ? '#000000' : undefined}
				/>
			)}

			{/* The name, big near the foot, and the plate under it */}
			<View style={{ position: 'absolute', left: 0.6 * em, right: 0.6 * em, bottom: 4.1 * em, alignItems: 'center' }}>
				<Text
					className="font-display-bold uppercase"
					numberOfLines={1}
					adjustsFontSizeToFit
					minimumFontScale={0.55}
					style={{ fontSize: 3.05 * em, lineHeight: 3.4 * em, color: ink, letterSpacing: -0.04 * 3.05 * em }}
				>
					{name}
				</Text>
			</View>
			<View style={{ position: 'absolute', left: 1.8 * em, right: 1.8 * em, bottom: 1.5 * em, height: 1.65 * em }}>
				<Svg width={w - 3.6 * em} height={1.65 * em} style={StyleSheet.absoluteFill}>
					<Polygon
						points={pts([
							[0, 0],
							[w - 3.6 * em, 0],
							[w - 3.6 * em - 0.7 * em, 1.65 * em],
							[0.7 * em, 1.65 * em],
						])}
						fill={reigning ? foil.dark : foil.mid}
					/>
				</Svg>
				<View style={StyleSheet.absoluteFill} className="items-center justify-center">
					<Text
						className="font-body-bold uppercase"
						numberOfLines={1}
						style={{
							fontSize: (compact ? 1 : 0.72) * em,
							lineHeight: (compact ? 1.25 : 0.95) * em,
							letterSpacing: 0.06 * em,
							color: reigning ? foil.mid : foil.ink,
						}}
					>
						{note}
					</Text>
				</View>
			</View>

			{overlay ? (
				<MaskedView pointerEvents="none" style={StyleSheet.absoluteFill} maskElement={cardMask}>
					{overlay}
				</MaskedView>
			) : null}
		</View>
	);
}

type BackProps = {
	width: number;
	name: string;
	/** Their titles in all. */
	titles: number;
	/** Where they stand on the all-time list: 1 for the most titles. */
	rank: number;
	/** Every season they won, newest first ("2025/26"). */
	seasons: string[];
	/** Their run of back-to-back titles, if it's the league's record. */
	recordRun?: number;
	/** The tilt of a finger, for the holo foil. */
	tilt?: { across: SharedValue<number>; down: SharedValue<number> };
	accessibilityLabel: string;
};

/**
 * The back of the reigning champion's card: the same gold foil and holo as the front. The crown,
 * "Champion" and their name; their titles and all-time rank in ink between two fine
 * rules; then every season they won as chips (or the logo, for a first title); and a plate at
 * the foot with their record run if they hold it, otherwise "Hall of Fame".
 */
export function CardBack({ width: w, name, titles, rank, seasons, recordRun, tilt, accessibilityLabel }: BackProps) {
	const em = w / 14;
	const h = 19.6 * em;
	const b = 0.2 * em;
	const cut = 1.6 * em;
	const foil = FOIL.gold;
	const outline = pts([
		[0, 0],
		[w - cut, 0],
		[w, cut],
		[w, h],
		[cut, h],
		[0, h - cut],
	]);
	const facePoints: [number, number][] = [
		[b, b],
		[w - b - cut, b],
		[w - b, b + cut],
		[w - b, h - b],
		[b + cut, h - b],
		[b, h - b - cut],
	];
	const faceShape = pts(facePoints);
	const stats = [
		{ big: String(titles), label: titles === 1 ? 'Title' : 'Titles' },
		{ big: `#${rank}`, label: 'All-time' },
	];
	const label = (size: number) => ({
		fontSize: size * em,
		lineHeight: size * 1.3 * em,
		letterSpacing: 0.12 * em,
	});

	return (
		<View accessible accessibilityLabel={accessibilityLabel} style={{ width: w, height: h }}>
			<View style={[styles.shadow, { top: em, left: em, right: em, bottom: em, backgroundColor: foil.dark }]} />
			<Svg width={w} height={h} style={StyleSheet.absoluteFill}>
				<Defs>
					<SvgGradient id="backFrame" x1="0" y1="0" x2="1" y2="1">
						<Stop offset="0" stopColor={foil.light} />
						<Stop offset="0.35" stopColor={foil.mid} />
						<Stop offset="0.7" stopColor={foil.deep} />
						<Stop offset="1" stopColor={foil.light} />
					</SvgGradient>
					<SvgGradient id="backFace" x1="1" y1="0" x2="0" y2="0.75">
						<Stop offset="0" stopColor={foil.light} />
						<Stop offset="0.28" stopColor={foil.mid} />
						<Stop offset="0.56" stopColor={foil.deep} />
						<Stop offset="0.78" stopColor={foil.mid} />
						<Stop offset="1" stopColor={foil.light} />
					</SvgGradient>
				</Defs>
				<Polygon points={outline} fill="url(#backFrame)" />
				<Polygon points={faceShape} fill="url(#backFace)" />
			</Svg>
			<MaskedView
				pointerEvents="none"
				style={StyleSheet.absoluteFill}
				maskElement={
					<Svg width={w} height={h}>
						<Polygon points={faceShape} fill="#000" />
					</Svg>
				}
			>
				<LogoPattern em={em} w={w} h={h} />
				<LinearGradient colors={HOLO} start={{ x: 1, y: 0.15 }} end={{ x: 0, y: 0.85 }} style={StyleSheet.absoluteFill} />
			</MaskedView>
			<HoloFoil width={w} height={h} shape={facePoints} across={tilt?.across} down={tilt?.down} />

			{/* The crown, "Champion" and the name */}
			<View style={{ position: 'absolute', top: 1.3 * em, left: em, right: em, alignItems: 'center' }}>
				<CrownMark size={2.3 * em} ink={foil.ink} shine={foil.light} />
				<Text className="font-body-bold uppercase" style={{ ...label(0.7), color: foil.ink, opacity: 0.7, marginTop: 0.5 * em }}>
					Champion
				</Text>
				<Text
					className="font-display-bold uppercase"
					numberOfLines={1}
					adjustsFontSizeToFit
					minimumFontScale={0.5}
					style={{ fontSize: 3 * em, lineHeight: 3.3 * em, color: foil.ink, letterSpacing: -0.12 * em }}
				>
					{name}
				</Text>
			</View>

			{/* Titles and all-time rank, in ink on the gold between two fine rules, like the front's type */}
			<View
				className="flex-row"
				style={{
					position: 'absolute',
					top: 8.9 * em,
					left: 1.6 * em,
					right: 1.6 * em,
					paddingVertical: 0.55 * em,
					borderTopWidth: 0.08 * em,
					borderBottomWidth: 0.08 * em,
					borderColor: 'rgba(42,28,2,0.45)',
				}}
			>
				{stats.map((s, i) => (
					<View
						key={s.label}
						className="flex-1 items-center"
						style={i > 0 ? { borderLeftWidth: 0.08 * em, borderLeftColor: 'rgba(42,28,2,0.45)' } : undefined}
					>
						<Text
							className="font-display-bold"
							style={{
								fontSize: 2.2 * em,
								lineHeight: 2.5 * em,
								letterSpacing: -0.08 * em,
								color: foil.ink,
								fontVariant: ['tabular-nums'],
							}}
						>
							{s.big}
						</Text>
						<Text className="font-body-bold uppercase" style={{ ...label(0.6), color: foil.ink, opacity: 0.7 }}>
							{s.label}
						</Text>
					</View>
				))}
			</View>

			{/* Every season won, or the logo for a first title */}
			<View
				style={{
					position: 'absolute',
					top: 13.9 * em,
					left: 1.2 * em,
					right: 1.2 * em,
					height: 2.5 * em,
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				{seasons.length > 1 ? (
					<View className="flex-row flex-wrap justify-center" style={{ gap: 0.3 * em }}>
						{seasons.slice(0, 8).map((season) => (
							<View
								key={season}
								style={{
									backgroundColor: 'rgba(26,18,4,0.86)',
									borderRadius: 0.35 * em,
									paddingHorizontal: 0.45 * em,
									paddingVertical: 0.15 * em,
								}}
							>
								<Text
									className="font-body-bold"
									style={{ fontSize: 0.62 * em, lineHeight: 0.85 * em, color: foil.mid, fontVariant: ['tabular-nums'] }}
								>
									{season}
								</Text>
							</View>
						))}
					</View>
				) : (
					<Image
						source={LOGO}
						style={{ width: 4.6 * em, height: 2.2 * em, opacity: 0.75 }}
						contentFit="contain"
						tintColor="#000000"
					/>
				)}
			</View>

			<View style={{ position: 'absolute', left: 1.8 * em, right: 1.8 * em, bottom: 1.5 * em, height: 1.65 * em }}>
				<Svg width={w - 3.6 * em} height={1.65 * em} style={StyleSheet.absoluteFill}>
					<Polygon
						points={pts([
							[0, 0],
							[w - 3.6 * em, 0],
							[w - 3.6 * em - 0.7 * em, 1.65 * em],
							[0.7 * em, 1.65 * em],
						])}
						fill={foil.dark}
					/>
				</Svg>
				<View style={StyleSheet.absoluteFill} className="items-center justify-center">
					<Text
						className="font-body-bold uppercase"
						numberOfLines={1}
						style={{ fontSize: 0.72 * em, lineHeight: 0.95 * em, letterSpacing: 0.06 * em, color: foil.mid }}
					>
						{recordRun ? `Record: ${recordRun} in a row` : 'Hall of Fame'}
					</Text>
				</View>
			</View>
		</View>
	);
}

/**
 * The logo repeated evenly over the whole gold card: a staggered grid (each row shifted half a step)
 * with generous space between, tilted, and laid out past the edges so the tilt never leaves a gap.
 */
function LogoPattern({ em, w, h }: { em: number; w: number; h: number }) {
	const size = { width: 3 * em, height: 1.4 * em };
	const step = { x: 5.4 * em, y: 3.3 * em };
	const spill = 4 * em;
	const cols = Math.ceil((w + 2 * spill) / step.x) + 1;
	const rows = Math.ceil((h + 2 * spill) / step.y) + 1;
	const marks: { key: string; left: number; top: number }[] = [];
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			marks.push({ key: `${r}-${c}`, left: c * step.x + (r % 2 ? step.x / 2 : 0), top: r * step.y });
		}
	}
	return (
		<View
			style={{
				position: 'absolute',
				left: -spill,
				top: -spill,
				width: w + 2 * spill,
				height: h + 2 * spill,
				opacity: 0.12,
				transform: [{ rotate: '-14deg' }],
			}}
		>
			{marks.map((m) => (
				<Image
					key={m.key}
					source={LOGO}
					style={{ position: 'absolute', left: m.left - step.x / 2, top: m.top, ...size }}
					contentFit="contain"
					tintColor="#000000"
				/>
			))}
		</View>
	);
}

/**
 * A solid crown, the same weight as the title numbers on the other cards: three points with a ball
 * on each, a band underneath, and a thin highlight along the band like a struck coin.
 */
function CrownMark({ size, ink, shine }: { size: number; ink: string; shine: string }) {
	return (
		<Svg width={size} height={size * 0.82} viewBox="0 0 24 19.7">
			<Path
				d="M2.6 6.2 L7.6 10.6 L12 3.4 L16.4 10.6 L21.4 6.2 L19.7 15.2 L4.3 15.2 Z"
				fill={ink}
				strokeLinejoin="round"
				stroke={ink}
				strokeWidth={0.8}
			/>
			<Circle cx={2.4} cy={5.1} r={1.75} fill={ink} />
			<Circle cx={12} cy={2.1} r={1.95} fill={ink} />
			<Circle cx={21.6} cy={5.1} r={1.75} fill={ink} />
			<Rect x={4.1} y={16.4} width={15.8} height={3.1} rx={1} fill={ink} />
			<Rect x={5.6} y={17.5} width={12.8} height={0.7} rx={0.35} fill={shine} opacity={0.55} />
		</Svg>
	);
}

const styles = StyleSheet.create({
	shadow: {
		position: 'absolute',
		shadowColor: '#000',
		shadowOpacity: 0.5,
		shadowRadius: 20,
		shadowOffset: { width: 0, height: 14 },
	},
});
