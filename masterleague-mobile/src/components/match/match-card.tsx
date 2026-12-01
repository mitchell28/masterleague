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
import type { SampleFixture } from '@/constants/sample-gameweek';
import { haptics } from '@/lib/haptics';
import { riseIn } from '@/lib/motion';
import { brand } from '@/lib/theme';
import { cn } from '@/lib/utils';

export type Prediction = { home: number; away: number };

type Props = {
	fixture: SampleFixture;
	prediction: Prediction | null;
	onPredictionChange?: (next: Prediction) => void;
};

export const MATCH_CARD_HEIGHT = 200;

const MULTIPLIER: Record<1 | 2 | 3, { text: string; colors: [string, string] | null }> = {
	1: { text: '1X Points', colors: null },
	2: { text: '2X Points', colors: ['#B97CF8', '#9333EA'] },
	3: { text: '3X Points', colors: ['#FACC15', '#F59E0B'] },
};

const MAX_GOALS = 20;

export function MatchCard({ fixture, prediction, onPredictionChange }: Props) {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const live = fixture.status === 'IN_PLAY';
	const finished = fixture.status === 'FINISHED';
	const showScore = live || finished;
	const canPredict = fixture.status === 'TIMED' && onPredictionChange !== undefined;
	const picked = prediction !== null;
	const value = prediction ?? { home: 0, away: 0 };
	const multiplier = MULTIPLIER[fixture.pointsMultiplier];
	// Direction of the last change per side, so the number rolls the right way.
	const [dir, setDir] = useState<{ home: 1 | -1; away: 1 | -1 }>({ home: 1, away: 1 });

	// The neutral tab colour sits in the notch over the page, so it must be solid, not translucent.
	const neutralTab = light ? brand.navyRaised : '#262B31';
	const tab = live
		? { fill: '#DC2626', ink: '#FFFFFF', label: `Live${fixture.minute ? ` ${fixture.minute}'` : ''}` }
		: finished
			? { fill: neutralTab, ink: brand.chalk, label: 'Full time' }
			: picked
				? { fill: brand.mint, ink: '#00160B', label: 'Predicted' }
				: { fill: neutralTab, ink: brand.chalk, label: 'Upcoming' };

	const set = (side: 'home' | 'away', delta: 1 | -1) => {
		const next = Math.max(0, Math.min(MAX_GOALS, value[side] + delta));
		if (next === value[side] && picked) return;
		haptics.tick();
		setDir((d) => ({ ...d, [side]: delta }));
		onPredictionChange?.({ ...value, [side]: next });
	};

	return (
		<View style={{ height: MATCH_CARD_HEIGHT }}>
			{/* Bottom-notch multiplier tab sits behind the card, like the site. */}
			<View style={[styles.notchTab, { bottom: 0 }]} pointerEvents="none">
				<LinearGradient
					colors={multiplier.colors ?? [neutralTab, neutralTab]}
					start={{ x: 0, y: 0 }}
					end={{ x: 1, y: 0 }}
					style={styles.notchFill}
				>
					<Text className={cn('font-display-regular pt-0.5 text-xs', multiplier.colors ? 'text-black' : 'text-chalk-muted')}>
						{multiplier.text}
					</Text>
				</LinearGradient>
			</View>

			<ClipShape
				style={StyleSheet.absoluteFill}
				layers={[
					{ points: SHAPES.topNotch, fill: tab.fill },
					light
						? { points: SHAPES.card, fill: brand.navy, gradient: [brand.navySurface, brand.navy] }
						: { points: SHAPES.card, fill: brand.inkCard, gradient: ['#1D2226', '#111417'], stroke: '#FFFFFF1F' },
				]}
			>
				<View style={[styles.notchTab, { top: 0 }]} className="flex-row gap-1.5">
					{live ? <LiveDot onRed /> : null}
					{!live && picked && !finished ? <Check size={12} color={tab.ink} strokeWidth={3.5} /> : null}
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
						picked={picked}
						canPredict={canPredict}
						showLabel={showScore}
						onMinus={() => set('home', -1)}
						onPlus={() => set('home', 1)}
					/>

					<View className="items-center gap-1.5" pointerEvents="none">
						{showScore ? (
							<>
								<Text className="font-body-semibold text-chalk-muted text-[11px] tracking-[0.6px] uppercase">
									{live ? 'Live score' : 'Result'}
								</Text>
								<Text className="font-display-bold text-chalk text-[30px] leading-9" style={{ fontVariant: ['tabular-nums'] }}>
									{fixture.homeScore}–{fixture.awayScore}
								</Text>
							</>
						) : (
							<ClipShape
								layers={[{ points: SHAPES.dateBadge, fill: light ? '#FFFFFF14' : '#FFFFFF12', stroke: '#FFFFFF1A' }]}
								className="px-3 pt-1.5 pb-1.5"
							>
								<Text className="font-body-semibold text-chalk-muted text-center text-[11px] leading-[14px] uppercase">
									{format(fixture.kickoff, 'EEE d MMM')}
								</Text>
								<Text className="font-display text-chalk text-center text-[15px] leading-5">{format(fixture.kickoff, 'h:mm a')}</Text>
							</ClipShape>
						)}
					</View>

					<TeamColumn
						crest={fixture.away.crest}
						name={fixture.away.short}
						score={value.away}
						dir={dir.away}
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
	picked: boolean;
	canPredict: boolean;
	showLabel: boolean;
	onMinus: () => void;
	onPlus: () => void;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<View className="w-28 items-center gap-2">
			<View className="size-14 items-center justify-center rounded-full" style={{ backgroundColor: '#FFFFFF0F' }}>
				<Image source={{ uri: crest }} style={{ width: 40, height: 40 }} contentFit="contain" accessibilityIgnoresInvertColors />
			</View>
			<Text className="font-body-semibold text-chalk text-[13px] tracking-[0.6px]">{name}</Text>
			{canPredict ? (
				<View className="flex-row items-center">
					<Stepper label={`Fewer ${name} goals`} onPress={onMinus} icon={<Minus size={15} color={brand.mint} strokeWidth={3} />} />
					<View className="h-8 w-9 items-center justify-center overflow-hidden" accessibilityLiveRegion="polite">
						<Animated.View key={`${score}-${picked}`} entering={reduceMotion ? undefined : riseIn(0, dir * 12)}>
							<Text
								className={cn('font-display-bold text-[22px] leading-7', picked ? 'text-chalk' : 'text-chalk-muted/50')}
								style={{ fontVariant: ['tabular-nums'] }}
							>
								{score}
							</Text>
						</Animated.View>
					</View>
					<Stepper label={`More ${name} goals`} onPress={onPlus} icon={<Plus size={15} color={brand.mint} strokeWidth={3} />} />
				</View>
			) : (
				<View className="h-8 items-center justify-center">
					<Text className="font-display text-chalk-muted text-lg leading-6">{picked ? score : '–'}</Text>
					{showLabel && picked ? <Text className="text-chalk-muted text-[10px]">Your pick</Text> : null}
				</View>
			)}
		</View>
	);
}

function Stepper({ label, onPress, icon }: { label: string; onPress: () => void; icon: React.ReactNode }) {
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
					layers={[{ points: SHAPES.stepper, fill: '#31FF9A1F', stroke: '#31FF9A47' }]}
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
