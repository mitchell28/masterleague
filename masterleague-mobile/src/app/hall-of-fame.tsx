/**
 * The Hall of Fame, opened from the trophy on the Leaderboard tab: every Master League champion as
 * the website's Master League cards, on a midnight-navy scene under a gold light. The reigning
 * champion's gold card stands in gold light rays with the two seasons before it fanned behind
 * (components/hall-of-fame/champion-hand.tsx, which plays an opening on the first visit); then the
 * records in a row (seasons, champions, most titles, the best run) and every previous champion to
 * swipe through. From /api/app/hall-of-fame.
 */
import MaskedViewImpl, { type MaskedViewProps } from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';

import { ChampionHand, ordinal, titleCase } from '@/components/hall-of-fame/champion-hand';
import { MlCard } from '@/components/hall-of-fame/ml-card';
import { LoadError, OfflineEmpty, waitingOffline } from '@/components/load-error';
import { NativeIconButton } from '@/components/native-button';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import type { AppChampionSeason, AppLegend } from '@/lib/api-types';
import { riseIn } from '@/lib/motion';
import { useHallOfFame } from '@/lib/queries';
import { useInk } from '@/lib/theme';
import { useAppStore } from '@/stores/app';

// The package's class types don't fit React 19's JSX types; same cast as onboarding/crest-drift.tsx.
const MaskedView = MaskedViewImpl as unknown as React.ComponentType<MaskedViewProps>;

const GOLD = { dark: '#F5C451', light: '#9A6A00' };
const PAD = 20;
const GAP = 12;
/** With the opening, the rest of the page waits for the cards to be dealt. */
const AFTER_OPENING = 1400;

export default function HallOfFameScreen() {
	const c = useInk();
	const hof = useHallOfFame();
	const data = hof.data;
	const { theme } = useUniwind();
	const gold = theme === 'light' ? GOLD.light : GOLD.dark;
	const insets = useSafeAreaInsets();
	const { height } = useWindowDimensions();
	// Where the back button's bar ends; the page starts below it.
	const barBottom = insets.top + 56;

	// Decided once, when the page opens: the opening plays only on the first visit.
	const [intro] = useState(() => !useAppStore.getState().hasSeenHallOfFame);
	const markSeen = useAppStore((st) => st.markHallOfFameSeen);
	const hasCards = !!data && data.seasons.length > 0;
	useEffect(() => {
		if (intro && hasCards) markSeen();
	}, [intro, hasCards, markSeen]);
	const after = intro ? AFTER_OPENING : 0;

	return (
		<View className="flex-1">
			<AppBackdrop tone="navy" />
			{/*
			 * The page scrolls the full height of the screen, under the back button, and fades out just
			 * below the notch (a soft edge rather than a hard cut), so only the status bar stays clear.
			 */}
			<MaskedView
				style={StyleSheet.absoluteFill}
				maskElement={
					<LinearGradient
						colors={['transparent', 'transparent', '#000', '#000']}
						locations={[0, (insets.top - 6) / height, (insets.top + 10) / height, 1]}
						style={StyleSheet.absoluteFill}
					/>
				}
			>
				<ScrollView
					contentContainerStyle={{ paddingTop: barBottom + 8, paddingBottom: insets.bottom + 64 }}
					scrollIndicatorInsets={{ top: barBottom }}
					showsVerticalScrollIndicator={false}
				>
					<Animated.View entering={riseIn(0, 10)} className="gap-1 px-5">
						<Text className="font-body-semibold text-[13px] tracking-[1.2px] uppercase" style={{ color: gold }}>
							{data ? `Every champion since ${data.firstSeason}` : 'Every champion'}
						</Text>
						<Text
							accessibilityRole="header"
							className="font-display-regular text-[34px] leading-10 tracking-[-0.2px] text-foreground uppercase"
						>
							Hall of Fame
						</Text>
					</Animated.View>

					{data && hasCards ? (
						<>
							<ChampionHand seasons={data.seasons} intro={intro} rayColor={gold} />
							<Animated.View entering={riseIn(after + 160, 8)}>
								<Text className="text-center font-body-semibold text-[13px] tracking-[0.6px] text-muted-foreground uppercase">
									{`${titleCase(data.seasons[0].name)} · ${ordinal(data.seasons[0].nth)} title`}
								</Text>
							</Animated.View>
							<Records
								seasons={data.seasons.length}
								champions={data.legends.length}
								leader={data.legends[0]}
								streak={data.streak}
								gold={gold}
								delay={after + 240}
							/>
							<PreviousChampions seasons={data.seasons.slice(1)} delay={after + 320} />
						</>
					) : (
						<View className="gap-5 px-5 pt-6">
							{waitingOffline(hof) ? (
								<OfflineEmpty />
							) : hof.isError ? (
								<LoadError message={hof.error.message} onRetry={() => void hof.refetch()} />
							) : (
								<>
									<Skeleton className="h-80 rounded-[22px]" />
									<Skeleton className="h-40 rounded-[22px]" />
								</>
							)}
						</View>
					)}
				</ScrollView>
			</MaskedView>

			<View className="absolute right-0 left-0 h-14 flex-row items-center px-5" style={{ top: insets.top }}>
				<NativeIconButton
					systemImage="chevron.left"
					accessibilityLabel="Back"
					onPress={() => router.back()}
					fallbackIcon={<ChevronLeft size={22} color={c.text} />}
				/>
			</View>
		</View>
	);
}

type RecordsProps = {
	seasons: number;
	champions: number;
	leader?: AppLegend;
	streak: { name: string; length: number; from: string; to: string };
	gold: string;
	delay: number;
};

/** The records in one row, split by hairlines: big gold figures over small labels. */
function Records({ seasons, champions, leader, streak, gold, delay }: RecordsProps) {
	const c = useInk();
	const items = [
		{ big: String(seasons), label: 'Seasons', say: `${seasons} seasons played` },
		{ big: String(champions), label: 'Champions', say: `${champions} different champions` },
		...(leader
			? [{ big: leader.name, label: 'Most titles', say: `Most titles: ${titleCase(leader.name)}, ${leader.wins}` }]
			: []),
		{
			big: streak.name,
			label: 'Best run',
			say: `Best run: ${titleCase(streak.name)}, ${streak.length} in a row from ${streak.from} to ${streak.to}`,
		},
	];
	return (
		<Animated.View entering={riseIn(delay, 10)} className="flex-row px-5" style={{ marginTop: 22 }}>
			{items.map((it, i) => (
				<View
					key={it.label}
					accessible
					accessibilityLabel={it.say}
					className="flex-1 items-center px-1 py-1.5"
					style={i > 0 ? { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.hairline } : undefined}
				>
					<Text
						className="font-display-regular text-[24px] leading-8 uppercase"
						numberOfLines={1}
						adjustsFontSizeToFit
						minimumFontScale={0.6}
						style={{ color: gold, fontVariant: ['tabular-nums'] }}
					>
						{it.big}
					</Text>
					<Text className="font-body-semibold text-[12px] text-muted-foreground" numberOfLines={1}>
						{it.label}
					</Text>
				</View>
			))}
		</Animated.View>
	);
}

/** Every champion before the reigning one, newest first, in a row to swipe through. */
function PreviousChampions({ seasons, delay }: { seasons: AppChampionSeason[]; delay: number }) {
	const w = 132;
	if (seasons.length === 0) return null;
	return (
		<Animated.View entering={riseIn(delay, 10)}>
			<Text
				accessibilityRole="header"
				className="px-5 font-body-semibold text-[13px] tracking-[0.6px] text-muted-foreground uppercase"
				style={{ marginTop: 34, marginBottom: 12 }}
			>
				Previous champions
			</Text>
			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				snapToInterval={w + GAP}
				decelerationRate="fast"
				contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: 18, gap: GAP }}
			>
				{seasons.map((s) => (
					<MlCard
						key={s.year}
						width={w}
						label={s.season}
						badge={s.nth}
						name={s.name}
						note={`${ordinal(s.nth)} title`}
						footLeft="Champion"
						footRight={s.season}
						accessibilityLabel={`${titleCase(s.name)}, champion ${s.season}, ${ordinal(s.nth)} title`}
					/>
				))}
			</ScrollView>
		</Animated.View>
	);
}
