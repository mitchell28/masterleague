/**
 * The Hall of Fame, opened from the trophy on the Leaderboard tab: every Master League champion as
 * the website's Master League cards, on the backdrop turned gold. The reigning champion's gold card
 * stands in the middle with the two seasons before it fanned behind
 * (components/hall-of-fame/champion-hand.tsx, which plays a short opening each visit; tap a card
 * behind to bring it forward); then every previous champion to swipe through, and the records at
 * the foot in one glass panel (seasons, champions, most titles, the best run). From /api/app/hall-of-fame.
 */
import MaskedViewImpl, { type MaskedViewProps } from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';

import { ChampionHand, ordinal, titleCase } from '@/components/hall-of-fame/champion-hand';
import { GlassBox } from '@/components/home/hero-kit';
import { HoloCard } from '@/components/hall-of-fame/holo-card';
import { LoadError, OfflineEmpty, waitingOffline } from '@/components/load-error';
import { NativeIconButton } from '@/components/native-button';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import type { AppChampionSeason, AppLegend } from '@/lib/api-types';
import { riseIn } from '@/lib/motion';
import { useHallOfFame } from '@/lib/queries';
import { useInk } from '@/lib/theme';

// The package's class types don't fit React 19's JSX types; same cast as onboarding/crest-drift.tsx.
const MaskedView = MaskedViewImpl as unknown as React.ComponentType<MaskedViewProps>;

const GOLD = { dark: '#F5C451', light: '#9A6A00' };
const PAD = 20;
const GAP = 12;
/** The rest of the page follows the opening in as the cards are dealt. */
const AFTER_OPENING = 650;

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

	// The opening plays every visit, except under Reduce Motion, where the page simply fades in.
	const intro = !useReducedMotion();
	const hasCards = !!data && data.seasons.length > 0;
	const after = intro ? AFTER_OPENING : 0;

	return (
		<View className="flex-1">
			<AppBackdrop tone="gold" />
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
							<ChampionHand seasons={data.seasons} legends={data.legends} streak={data.streak} intro={intro} />
							<PreviousChampions seasons={data.seasons.slice(1)} delay={after + 240} />
							<Records
								seasons={data.seasons.length}
								champions={data.legends.length}
								leader={data.legends[0]}
								streak={data.streak}
								gold={gold}
								delay={after + 320}
							/>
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

/** The records, at the foot of the page: one glass panel like the app's other cards, split by hairlines, big gold figures over small labels. */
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
		<Animated.View entering={riseIn(delay, 10)} className="px-5" style={{ marginTop: 16 }}>
			<Text
				accessibilityRole="header"
				className="font-body-semibold text-[13px] tracking-[0.6px] text-muted-foreground uppercase"
				style={{ marginBottom: 12 }}
			>
				Records
			</Text>
			<GlassBox radius={22} className="flex-row py-3.5">
				{items.map((it, i) => (
					<View
						key={it.label}
						accessible
						accessibilityLabel={it.say}
						className="flex-1 items-center px-1"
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
			</GlassBox>
		</Animated.View>
	);
}

/**
 * Every champion before the reigning one, newest first, as small cards three across, so the whole
 * roll can be read by scrolling down the page rather than swiping through one card at a time.
 */
function PreviousChampions({ seasons, delay }: { seasons: AppChampionSeason[]; delay: number }) {
	const { width: screen } = useWindowDimensions();
	const w = Math.floor((screen - 2 * PAD - 2 * GAP) / 3);
	if (seasons.length === 0) return null;
	return (
		<Animated.View entering={riseIn(delay, 10)} className="px-5">
			<View className="flex-row items-baseline justify-between" style={{ marginTop: 34, marginBottom: 12 }}>
				<Text
					accessibilityRole="header"
					className="font-body-semibold text-[13px] tracking-[0.6px] text-muted-foreground uppercase"
				>
					Previous champions
				</Text>
				<Text className="font-body-semibold text-[13px] text-muted-foreground" style={{ fontVariant: ['tabular-nums'] }}>
					{seasons.length}
				</Text>
			</View>
			<View className="flex-row flex-wrap" style={{ columnGap: GAP, rowGap: GAP + 2 }}>
				{seasons.map((s) => (
					<HoloCard
						key={s.year}
						width={w}
						compact
						label={s.season}
						badge={s.nth}
						name={s.name}
						note={`${ordinal(s.nth)} title`}
						accessibilityLabel={`${titleCase(s.name)}, champion ${s.season}, ${ordinal(s.nth)} title`}
					/>
				))}
			</View>
		</Animated.View>
	);
}
