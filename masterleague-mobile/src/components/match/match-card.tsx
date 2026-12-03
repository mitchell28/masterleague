/**
 * Match card: masterleague.app's PredictionCardV2 with a Liquid Glass body.
 *
 *  - The notched angled card from the site, its body real glass (masked to the shape) with a thin
 *    light rim, on the flat light/dark background.
 *  - Top notch: a solid status tab. Mint with black type ("Upcoming", "✓ Predicted", "Locked"),
 *    red for live, white with black type for full time and postponed.
 *  - Bottom notch: the points tab. Mint for 1X, purple for 2X, gold for 3X.
 *  - Middle: a mint "Kick-off" label over the time and date, or the real score once a match is
 *    live or finished.
 *  - Each side: crest, short name and the site's solid mint angled steppers with black marks. The
 *    number rolls up or down; unpicked scores stay dim until touched. Read-only cards show your pick.
 */
import MaskedViewImpl, { type MaskedViewProps } from '@react-native-masked-view/masked-view';
import { format } from 'date-fns';
import { Image } from 'expo-image';
import { Check, Lock } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { Glass, GLASS_RIM } from '@/components/glass';
import { LiveDot } from '@/components/home/section-header';
import { ClipShape, SHAPES } from '@/components/match/clip-shape';
import { Text } from '@/components/ui/text';
import type { MatchFixture, Prediction } from '@/lib/fixtures';
import { haptics } from '@/lib/haptics';
import { riseIn } from '@/lib/motion';
import { brand } from '@/lib/theme';

export type { Prediction };

// The package's class typings don't fit React 19's JSX types (same workaround as crest-drift.tsx).
const MaskedView = MaskedViewImpl as unknown as React.ComponentType<MaskedViewProps>;

type Props = {
	fixture: MatchFixture;
	prediction: Prediction | null;
	/** Pass only while the server says the match is open; without it the card is read-only. */
	onPredictionChange?: (next: Prediction) => void;
	/** A score is set but not committed yet (onboarding's first pick): the tab stays 'Upcoming'. */
	pending?: boolean;
};

export const MATCH_CARD_HEIGHT = 200;

/** `ink` is the label colour on each tab: dark on the light mint and gold, white on the purple. */
const MULTIPLIER: Record<1 | 2 | 3, { text: string; colors: readonly [string, string]; ink: string }> = {
	1: { text: '1X Points', colors: [brand.mint, brand.mint], ink: '#000000' },
	2: { text: '2X Points', colors: ['#A855F7', '#9333EA'], ink: '#FFFFFF' },
	3: { text: '3X Points', colors: ['#FACC15', '#F59E0B'], ink: '#000000' },
};

const MAX_GOALS = 20;

/** Type colours on the glass, per theme. Tabs and steppers are solid and the same in both. */
const PALETTE = {
	dark: { ink: '#FFFFFF', muted: 'rgba(255,255,255,0.62)', dim: 'rgba(255,255,255,0.3)', neutralTab: '#FFFFFF', neutralInk: '#0B0B0D' },
	light: { ink: '#0B0B0D', muted: 'rgba(11,11,13,0.55)', dim: 'rgba(11,11,13,0.25)', neutralTab: '#0B0B0D', neutralInk: '#FFFFFF' },
} as const;

type Palette = (typeof PALETTE)['dark' | 'light'];

export function MatchCard({ fixture, prediction, onPredictionChange, pending = false }: Props) {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const c = PALETTE[light ? 'light' : 'dark'];
	const live = fixture.status === 'IN_PLAY';
	const finished = fixture.status === 'FINISHED';
	const off = fixture.status === 'POSTPONED';
	const showScore = live || finished;
	const canPredict = fixture.status === 'TIMED' && onPredictionChange !== undefined;
	// Inside the cutoff but not kicked off yet.
	const locked = fixture.status === 'TIMED' && !fixture.canPredict;
	const picked = prediction !== null;
	const value = prediction ?? { home: 0, away: 0 };
	const multiplier = MULTIPLIER[fixture.pointsMultiplier];
	// Direction of the last change per side, so the number rolls the right way.
	const [dir, setDir] = useState<{ home: 1 | -1; away: 1 | -1 }>({ home: 1, away: 1 });

	const tab = live
		? { fill: '#DC2626', ink: '#FFFFFF', label: `Live${fixture.minute ? ` ${fixture.minute}'` : ''}`, icon: <LiveDot onRed /> }
		: finished
			? { fill: c.neutralTab, ink: c.neutralInk, label: 'Full time', icon: null }
			: off
				? { fill: c.neutralTab, ink: c.neutralInk, label: 'Postponed', icon: null }
				: locked
					? { fill: brand.mint, ink: '#000000', label: 'Locked', icon: <Lock size={11} color="#000000" strokeWidth={2.75} /> }
					: picked && !pending
						? { fill: brand.mint, ink: '#000000', label: 'Predicted', icon: <Check size={12} color="#000000" strokeWidth={3.5} /> }
						: { fill: brand.mint, ink: '#000000', label: 'Upcoming', icon: null };

	const set = (side: 'home' | 'away', delta: 1 | -1) => {
		const next = Math.max(0, Math.min(MAX_GOALS, value[side] + delta));
		if (next === value[side] && picked) return;
		haptics.tick();
		setDir((d) => ({ ...d, [side]: delta }));
		onPredictionChange?.({ ...value, [side]: next });
	};

	const team = (side: 'home' | 'away') => (
		<TeamColumn
			crest={fixture[side].crest}
			name={fixture[side].short}
			score={value[side]}
			dir={dir[side]}
			c={c}
			picked={picked}
			canPredict={canPredict}
			showLabel={showScore}
			onMinus={() => set(side, -1)}
			onPlus={() => set(side, 1)}
		/>
	);

	return (
		<View style={{ height: MATCH_CARD_HEIGHT }}>
			{/* Both notch tabs are their own solid shapes, so nothing shows through the glass. */}
			<ClipShape
				style={StyleSheet.absoluteFill}
				layers={[
					{ points: SHAPES.topNotch, fill: tab.fill },
					{ points: SHAPES.bottomNotch, fill: multiplier.colors[0], gradient: multiplier.colors, gradientAxis: 'horizontal' },
				]}
			/>

			<MaskedView
				style={StyleSheet.absoluteFill}
				pointerEvents="none"
				maskElement={<ClipShape style={StyleSheet.absoluteFill} layers={[{ points: SHAPES.card, fill: '#000000' }]} />}
			>
				<Glass />
			</MaskedView>

			<ClipShape style={StyleSheet.absoluteFill} layers={[{ points: SHAPES.card, fill: 'none', stroke: light ? GLASS_RIM.light : GLASS_RIM.dark }]}>
				<View style={[styles.notchTab, { top: 0 }]} className="flex-row gap-1.5" pointerEvents="none">
					{tab.icon}
					<Animated.View key={tab.label} entering={riseIn(0, 4)}>
						<Text className="font-display-regular text-xs" style={{ color: tab.ink }}>
							{tab.label}
						</Text>
					</Animated.View>
				</View>
				<View style={[styles.notchTab, { bottom: 0 }]} pointerEvents="none">
					<Text className="font-display-regular pt-0.5 text-xs" style={{ color: multiplier.ink }}>
						{multiplier.text}
					</Text>
				</View>

				<View className="flex-1 flex-row items-center justify-between px-4 py-8">
					{team('home')}

					<View className="items-center gap-1" pointerEvents="none">
						{showScore ? (
							<>
								<Text className="font-body-semibold text-[11px] tracking-[0.6px] uppercase" style={{ color: c.muted }}>
									{live ? 'Live score' : 'Result'}
								</Text>
								<Text className="font-display-bold text-[28px] leading-9" style={{ color: c.ink, fontVariant: ['tabular-nums'] }}>
									{fixture.homeScore}–{fixture.awayScore}
								</Text>
							</>
						) : (
							<Kickoff at={fixture.kickoff} c={c} />
						)}
					</View>

					{team('away')}
				</View>
			</ClipShape>
		</View>
	);
}

/** Before kick-off, the middle mirrors a result's "Result / 2–0": a mint "Kick-off" label, the time, the date. */
function Kickoff({ at, c }: { at: Date; c: Palette }) {
	return (
		<View className="items-center">
			<Text className="font-body-semibold text-[10px] tracking-[0.6px] uppercase" style={{ color: brand.mint }}>
				Kick-off
			</Text>
			<Text className="font-display-bold text-[18px] leading-[23px]" style={{ color: c.ink, fontVariant: ['tabular-nums'] }}>
				{format(at, 'h:mm a')}
			</Text>
			<Text className="font-body-medium text-[11px]" style={{ color: c.ink }}>
				{format(at, 'EEE d MMM')}
			</Text>
		</View>
	);
}

function TeamColumn({
	crest,
	name,
	score,
	dir,
	c,
	picked,
	canPredict,
	showLabel,
	onMinus,
	onPlus,
}: {
	crest: string;
	name: string;
	score: number;
	dir: 1 | -1;
	c: Palette;
	picked: boolean;
	canPredict: boolean;
	showLabel: boolean;
	onMinus: () => void;
	onPlus: () => void;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<View className="w-28 items-center gap-2">
			<Image source={{ uri: crest }} style={{ width: 40, height: 40 }} contentFit="contain" accessibilityIgnoresInvertColors />
			<Text className="font-display-regular text-[12px]" style={{ color: c.ink }}>
				{name}
			</Text>
			{canPredict ? (
				<View className="flex-row items-center">
					<Stepper label={`Fewer ${name} goals`} onPress={onMinus}>
						<View style={styles.bar} />
					</Stepper>
					<View className="h-8 w-9 items-center justify-center overflow-hidden" accessibilityLiveRegion="polite">
						<Animated.View key={`${score}-${picked}`} entering={reduceMotion ? undefined : riseIn(0, dir * 12)}>
							<Text className="font-display-regular text-[17px]" style={{ color: picked ? c.ink : c.dim, fontVariant: ['tabular-nums'] }}>
								{score}
							</Text>
						</Animated.View>
					</View>
					<Stepper label={`More ${name} goals`} onPress={onPlus}>
						<View style={styles.plus}>
							<View style={styles.bar} />
							<View style={[styles.bar, { width: 3, height: 14 }]} />
						</View>
					</Stepper>
				</View>
			) : (
				<View className="h-8 items-center justify-center">
					<Text className="font-display-regular text-[17px]" style={{ color: picked ? c.ink : c.muted }}>
						{picked ? score : '–'}
					</Text>
					{showLabel && picked ? (
						<Text className="text-[10px]" style={{ color: c.muted }}>
							Your pick
						</Text>
					) : null}
				</View>
			)}
		</View>
	);
}

/** The site's angled mint stepper with black marks. */
function Stepper({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
	const scale = useSharedValue(1);
	const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
	return (
		<Animated.View style={style}>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={label}
				hitSlop={4}
				onPressIn={() => scale.set(withTiming(0.9, { duration: 70 }))}
				onPressOut={() => scale.set(withTiming(1, { duration: 160 }))}
				onPress={onPress}
			>
				<ClipShape layers={[{ points: SHAPES.stepper, fill: brand.mint }]} style={{ width: 34, height: 34 }} className="items-center justify-center">
					{children}
				</ClipShape>
			</Pressable>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	notchTab: {
		position: 'absolute',
		left: '33%',
		width: '34%',
		height: 26,
		alignItems: 'center',
		justifyContent: 'center',
	},
	bar: { position: 'absolute', width: 14, height: 3, backgroundColor: '#000000' },
	plus: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
});
