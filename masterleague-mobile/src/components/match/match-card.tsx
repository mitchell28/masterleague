/**
 * Match card, keeping masterleague.app's PredictionCardV2 silhouette: the angled card with top and
 * bottom notches, a status tab in the top notch, a points-multiplier tab in the bottom notch, an
 * angled date badge and angled +/- steppers.
 *
 * App polish on top of the site's shape:
 *  - Depth: a soft top-to-bottom fill and a hairline edge, so the card separates from the backdrop.
 *  - Colour only where it means something: the status tab turns mint once you've predicted
 *    ("Predicted"), 2X/3X tabs keep their purple/gold, everything routine is neutral. Steppers are
 *    mint-tinted rather than solid blocks.
 *  - Scores roll: a new number slides in from below (up) or above (down). Unpicked scores are dim.
 *  - Crests sit on a faint disc so dark crests (Spurs, Newcastle) don't vanish into the card.
 *  - Light mode is properly light: a white card with a soft shadow, ink type and deep-mint accents
 *    (a navy slab on a light screen was too heavy).
 */
import { format } from 'date-fns';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { LiveDot } from '@/components/home/section-header';
import { ClipShape, SHAPES } from '@/components/match/clip-shape';
import { Text } from '@/components/ui/text';
import type { MatchFixture, Prediction } from '@/lib/fixtures';
import { haptics } from '@/lib/haptics';
import { riseIn } from '@/lib/motion';
import { brand } from '@/lib/theme';

export type { Prediction };

type Props = {
	fixture: MatchFixture;
	prediction: Prediction | null;
	/** Pass only while the server says the match is open; without it the card is read-only. */
	onPredictionChange?: (next: Prediction) => void;
};

export const MATCH_CARD_HEIGHT = 200;

const MULTIPLIER: Record<1 | 2 | 3, { text: string; colors: [string, string] | null }> = {
	1: { text: '1X Points', colors: null },
	2: { text: '2X Points', colors: ['#B97CF8', '#9333EA'] },
	3: { text: '3X Points', colors: ['#FACC15', '#F59E0B'] },
};

const MAX_GOALS = 20;

/** Every colour the card uses, per theme, so light mode is designed rather than inherited. */
const PALETTE = {
	dark: {
		card: { fill: brand.inkCard, gradient: ['#1D2226', '#111417'] as const, stroke: '#FFFFFF1F' },
		neutralTab: '#262B31',
		neutralInk: brand.chalk,
		neutralMuted: brand.chalkMuted,
		pickedTab: brand.mint,
		pickedInk: '#00160B',
		ink: brand.chalk,
		muted: brand.chalkMuted,
		dim: '#9FA8B880',
		disc: '#FFFFFF0F',
		badge: { fill: '#FFFFFF12', stroke: '#FFFFFF1A' },
		stepper: { fill: '#31FF9A1F', stroke: '#31FF9A47', icon: brand.mint },
	},
	light: {
		card: { fill: '#FFFFFF', gradient: ['#FFFFFF', '#FAFBFA'] as const, stroke: '#0000000F' },
		neutralTab: '#E6E9EC',
		neutralInk: '#3A3F45',
		neutralMuted: '#6E6E73',
		pickedTab: brand.mintDeep,
		pickedInk: '#FFFFFF',
		ink: '#0B0B0D',
		muted: '#6E6E73',
		dim: '#0B0B0D40',
		disc: '#0000000A',
		badge: { fill: '#0000000A', stroke: '#0000000D' },
		stepper: { fill: '#00A25614', stroke: '#00A25638', icon: brand.mintDeep },
	},
} as const;

export function MatchCard({ fixture, prediction, onPredictionChange }: Props) {
	const { theme } = useUniwind();
	const light = theme === 'light';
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
	const c = PALETTE[light ? 'light' : 'dark'];
	// Direction of the last change per side, so the number rolls the right way.
	const [dir, setDir] = useState<{ home: 1 | -1; away: 1 | -1 }>({ home: 1, away: 1 });

	// The neutral tab sits in the notch over the page, so it must be solid, not translucent.
	const tab = live
		? { fill: '#DC2626', ink: '#FFFFFF', label: `Live${fixture.minute ? ` ${fixture.minute}'` : ''}` }
		: finished
			? { fill: c.neutralTab, ink: c.neutralInk, label: 'Full time' }
			: off
				? { fill: c.neutralTab, ink: c.neutralInk, label: 'Postponed' }
				: picked
					? { fill: c.pickedTab, ink: c.pickedInk, label: 'Predicted' }
					: { fill: c.neutralTab, ink: c.neutralInk, label: locked ? 'Locked' : 'Upcoming' };

	const set = (side: 'home' | 'away', delta: 1 | -1) => {
		const next = Math.max(0, Math.min(MAX_GOALS, value[side] + delta));
		if (next === value[side] && picked) return;
		haptics.tick();
		setDir((d) => ({ ...d, [side]: delta }));
		onPredictionChange?.({ ...value, [side]: next });
	};

	return (
		<View
			style={[
				{ height: MATCH_CARD_HEIGHT },
				// iOS shadows follow the drawn polygon's alpha, so the angled shape casts its own shadow.
				light && { shadowColor: '#0B1F17', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
			]}
		>
			{/* Bottom-notch multiplier tab sits behind the card, like the site. */}
			<View style={[styles.notchTab, { bottom: 0 }]} pointerEvents="none">
				<LinearGradient
					colors={multiplier.colors ?? [c.neutralTab, c.neutralTab]}
					start={{ x: 0, y: 0 }}
					end={{ x: 1, y: 0 }}
					style={styles.notchFill}
				>
					<Text className="font-display-regular pt-0.5 text-xs" style={{ color: multiplier.colors ? '#000000' : c.neutralMuted }}>
						{multiplier.text}
					</Text>
				</LinearGradient>
			</View>

			<ClipShape
				style={StyleSheet.absoluteFill}
				layers={[
					{ points: SHAPES.topNotch, fill: tab.fill },
					{ points: SHAPES.card, ...c.card },
				]}
			>
				<View style={[styles.notchTab, { top: 0 }]} className="flex-row gap-1.5">
					{live ? <LiveDot onRed /> : null}
					{!live && picked && !finished && !off ? <Check size={12} color={tab.ink} strokeWidth={3.5} /> : null}
					<Animated.View key={tab.label} entering={riseIn(0, 4)}>
						<Text className="font-display-regular text-xs" style={{ color: tab.ink }}>
							{tab.label}
						</Text>
					</Animated.View>
				</View>

				<View className="flex-1 flex-row items-center justify-between px-4 py-8">
					<TeamColumn
						crest={fixture.home.crest}
						name={fixture.home.short}
						score={value.home}
						dir={dir.home}
						c={c}
						picked={picked}
						canPredict={canPredict}
						showLabel={showScore}
						onMinus={() => set('home', -1)}
						onPlus={() => set('home', 1)}
					/>

					<View className="items-center gap-1.5" pointerEvents="none">
						{showScore ? (
							<>
								<Text className="font-body-semibold text-[11px] tracking-[0.6px] uppercase" style={{ color: c.muted }}>
									{live ? 'Live score' : 'Result'}
								</Text>
								<Text className="font-display-bold text-[30px] leading-9" style={{ color: c.ink, fontVariant: ['tabular-nums'] }}>
									{fixture.homeScore}–{fixture.awayScore}
								</Text>
							</>
						) : (
							<ClipShape
								layers={[{ points: SHAPES.dateBadge, ...c.badge }]}
								className="px-3 pt-1.5 pb-1.5"
							>
								<Text className="font-body-semibold text-center text-[11px] leading-[14px] uppercase" style={{ color: c.muted }}>
									{format(fixture.kickoff, 'EEE d MMM')}
								</Text>
								<Text className="font-display text-center text-[15px] leading-5" style={{ color: c.ink }}>
									{format(fixture.kickoff, 'h:mm a')}
								</Text>
							</ClipShape>
						)}
					</View>

					<TeamColumn
						crest={fixture.away.crest}
						name={fixture.away.short}
						score={value.away}
						dir={dir.away}
						c={c}
						picked={picked}
						canPredict={canPredict}
						showLabel={showScore}
						onMinus={() => set('away', -1)}
						onPlus={() => set('away', 1)}
					/>
				</View>
			</ClipShape>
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
	c: (typeof PALETTE)['dark' | 'light'];
	picked: boolean;
	canPredict: boolean;
	showLabel: boolean;
	onMinus: () => void;
	onPlus: () => void;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<View className="w-28 items-center gap-2">
			<View className="size-14 items-center justify-center rounded-full" style={{ backgroundColor: c.disc }}>
				<Image source={{ uri: crest }} style={{ width: 40, height: 40 }} contentFit="contain" accessibilityIgnoresInvertColors />
			</View>
			<Text className="font-body-semibold text-[13px] tracking-[0.6px]" style={{ color: c.ink }}>
				{name}
			</Text>
			{canPredict ? (
				<View className="flex-row items-center">
					<Stepper label={`Fewer ${name} goals`} onPress={onMinus} colors={c.stepper} icon={<Minus size={15} color={c.stepper.icon} strokeWidth={3} />} />
					<View className="h-8 w-9 items-center justify-center overflow-hidden" accessibilityLiveRegion="polite">
						<Animated.View key={`${score}-${picked}`} entering={reduceMotion ? undefined : riseIn(0, dir * 12)}>
							<Text className="font-display-bold text-[22px] leading-7" style={{ color: picked ? c.ink : c.dim, fontVariant: ['tabular-nums'] }}>
								{score}
							</Text>
						</Animated.View>
					</View>
					<Stepper label={`More ${name} goals`} onPress={onPlus} colors={c.stepper} icon={<Plus size={15} color={c.stepper.icon} strokeWidth={3} />} />
				</View>
			) : (
				<View className="h-8 items-center justify-center">
					<Text className="font-display text-lg leading-6" style={{ color: c.muted }}>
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

function Stepper({
	label,
	onPress,
	icon,
	colors,
}: {
	label: string;
	onPress: () => void;
	icon: React.ReactNode;
	colors: { fill: string; stroke: string };
}) {
	const scale = useSharedValue(1);
	const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
	return (
		<Animated.View style={style}>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={label}
				hitSlop={6}
				onPressIn={() => scale.set(withTiming(0.92, { duration: 70 }))}
				onPressOut={() => scale.set(withTiming(1, { duration: 160 }))}
				onPress={onPress}
			>
				<ClipShape
					layers={[{ points: SHAPES.stepper, fill: colors.fill, stroke: colors.stroke }]}
					style={{ width: 32, height: 32 }}
					className="items-center justify-center"
				>
					{icon}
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
	notchFill: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
});
