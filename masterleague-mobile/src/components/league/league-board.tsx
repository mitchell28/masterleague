/**
 * A league's leaderboard, shared by the Leaderboard tab and a league opened from Home: the league's
 * name, chips to switch between your leagues (when you're in more than one), Season / Gameweek,
 * the top three as a fan of glass cards (podium.tsx), then everyone else in one glass card. Each row carries how many
 * places the latest gameweek moved them and what it scored them; your own row is tinted, and if
 * you're below the rows shown it's pinned under the table. From /api/app/leagues/[id].
 */
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { GlassCard } from '@/components/glass-card';
import { GlassBox } from '@/components/home/hero-kit';
import { Podium } from '@/components/league/podium';
import { LoadError, OfflineEmpty, waitingOffline } from '@/components/load-error';
import { OfflineBanner } from '@/components/offline-banner';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import type { AppLeague, AppLeagueTable, AppStanding, LeagueView } from '@/lib/api-types';
import { haptics } from '@/lib/haptics';
import { riseIn, settle } from '@/lib/motion';
import { refreshIfOnline } from '@/lib/network';
import { useLeague } from '@/lib/queries';
import { brand, useInk } from '@/lib/theme';
import { cn } from '@/lib/utils';

const tabular = { fontVariant: ['tabular-nums' as const] };

type Props = {
	leagueId: string;
	/** Your leagues, for the switcher; it shows only when there's more than one. */
	leagues?: AppLeague[];
	onPickLeague?: (id: string) => void;
	/** Room under the list (the tab bar floats over it on the tab). */
	bottomPadding?: number;
	/** Shown at the right of the heading, e.g. the Leaderboard tab's way into the Hall of Fame. */
	headerAction?: ReactNode;
};

export function LeagueBoard({ leagueId, leagues = [], onPickLeague, bottomPadding = 64, headerAction }: Props) {
	const { theme } = useUniwind();
	const [view, setView] = useState<LeagueView>('season');
	const league = useLeague(leagueId, view);
	const data = league.data;
	const known = leagues.find((l) => l.id === leagueId);
	const name = data?.name ?? known?.name;
	const players = data?.players ?? known?.players;
	// Switching league or view keeps the last table on screen until the new one lands; dim it meanwhile.
	const stale = !!data && (data.id !== leagueId || data.view !== view);
	// The spinner is for a pull only, not the refetch that runs whenever the tab comes back into view.
	const [pulling, setPulling] = useState(false);

	return (
		<>
			<OfflineBanner updatedAt={league.dataUpdatedAt || undefined} />
			<ScrollView
				contentContainerClassName="gap-5 px-5 pt-4"
				contentContainerStyle={{ paddingBottom: bottomPadding }}
				showsVerticalScrollIndicator={false}
				refreshControl={
					<RefreshControl
						refreshing={pulling}
						onRefresh={() =>
							refreshIfOnline(() => {
								setPulling(true);
								void league.refetch().finally(() => setPulling(false));
							})
						}
						tintColor={theme === 'light' ? brand.navy : brand.mint}
					/>
				}
			>
				<Animated.View entering={riseIn(0, 10)} className="flex-row items-start gap-3">
					<View className="flex-1 gap-1">
						<Text className="font-body-semibold text-muted-foreground text-[13px] tracking-[0.6px] uppercase">
							{players !== undefined ? `${players} ${players === 1 ? 'player' : 'players'}` : 'Leaderboard'}
							{data?.gameweek ? ` · after gameweek ${data.gameweek}` : ''}
						</Text>
						<Text accessibilityRole="header" className="font-display-regular text-foreground text-[30px] leading-9 tracking-[-0.2px] uppercase" numberOfLines={2}>
							{name ?? ' '}
						</Text>
					</View>
					{headerAction}
				</Animated.View>

				{leagues.length > 1 && onPickLeague ? <LeagueChips leagues={leagues} selected={leagueId} onPick={onPickLeague} /> : null}

				{data?.gameweek ? (
					<Animated.View entering={riseIn(60, 8)}>
						<Segmented
							options={[
								{ value: 'season', label: 'Season' },
								{ value: 'week', label: `Gameweek ${data.gameweek}` },
							]}
							value={view}
							onChange={setView}
						/>
					</Animated.View>
				) : null}

				{waitingOffline(league) ? (
					<OfflineEmpty />
				) : league.isError && !data ? (
					<LoadError message={league.error.message} onRetry={() => void league.refetch()} />
				) : !data ? (
					<View className="gap-4" accessibilityLabel="Loading the table">
						<Skeleton className="h-52 rounded-[28px]" />
						<Skeleton className="h-80 rounded-[22px]" />
					</View>
				) : (
					<View style={{ opacity: stale ? 0.55 : 1 }}>
						<Table key={`${data.id}:${data.view}`} data={data} />
					</View>
				)}
			</ScrollView>
		</>
	);
}

function Table({ data }: { data: AppLeagueTable }) {
	const reduceMotion = useReducedMotion();
	const weekView = data.view === 'week';
	const podium = data.standings.length >= 3 ? data.standings.slice(0, 3) : [];
	const rest = data.standings.slice(podium.length);
	const nobodyScored = weekView && data.standings.every((s) => s.points === 0);

	if (!data.standings.length) {
		return <Text className="text-muted-foreground py-10 text-center text-[15px]">No one’s on the table yet. Points arrive once the first match is scored.</Text>;
	}

	return (
		<View className="gap-4">
			{nobodyScored ? (
				<Text className="text-muted-foreground text-center text-[14px]">No points yet in gameweek {data.gameweek}.</Text>
			) : podium.length ? (
				<Podium rows={podium} weekView={weekView} gameweek={data.gameweek} />
			) : null}

			{rest.length || data.me ? (
				<Animated.View entering={reduceMotion ? undefined : riseIn(160, 12)}>
					<GlassCard contentClassName="px-2 py-2">
						{rest.map((row, i) => (
							<StandingRow key={row.userId} row={row} weekView={weekView} gameweek={data.gameweek} divider={i > 0} />
						))}
						{data.me ? (
							<>
								<Text className="text-muted-foreground py-1 text-center text-[13px]" accessibilityElementsHidden>
									···
								</Text>
								<StandingRow row={data.me} weekView={weekView} gameweek={data.gameweek} divider={false} />
							</>
						) : null}
					</GlassCard>
				</Animated.View>
			) : null}

			{data.players > data.standings.length ? (
				<Text className="text-muted-foreground text-center text-[13px]">Showing the top {data.standings.length} of {data.players}</Text>
			) : null}
		</View>
	);
}

function StandingRow({ row, weekView, gameweek, divider }: { row: AppStanding; weekView: boolean; gameweek: number | null; divider: boolean }) {
	const c = useInk();
	const detail = weekView
		? `${row.exact} exact`
		: `${row.exact} exact${gameweek ? ` · ${row.week > 0 ? `+${row.week}` : 'no points'} in GW${gameweek}` : ''}`;
	const moved = row.move > 0 ? `up ${row.move}` : row.move < 0 ? `down ${-row.move}` : 'no change';
	return (
		<View
			accessible
			accessibilityLabel={`${row.isMe ? 'You, ' : ''}${row.name}, position ${row.position}, ${row.points} points, ${detail}${weekView || !gameweek ? '' : `, ${moved}`}`}
			className="flex-row items-center gap-3 rounded-2xl px-2 py-2.5"
			style={[row.isMe ? { backgroundColor: c.accentSoft } : undefined, divider && !row.isMe ? { borderTopWidth: 0.5, borderTopColor: c.divider } : undefined]}
		>
			<View className="w-8 items-center">
				<Text className="font-display-bold text-foreground text-[16px] leading-5" style={tabular}>
					{row.position}
				</Text>
				{weekView || !gameweek ? null : <Move move={row.move} />}
			</View>
			<View className="flex-1 gap-0.5">
				<Text className={cn('text-[16px]', row.isMe ? 'font-body-semibold text-highlight' : 'font-body-medium text-foreground')} numberOfLines={1}>
					{row.isMe ? `${row.name} (you)` : row.name}
				</Text>
				<Text className="text-muted-foreground text-[12px]" numberOfLines={1}>
					{detail}
				</Text>
			</View>
			<Text className="font-display-bold text-foreground text-[18px]" style={tabular}>
				{row.points}
			</Text>
		</View>
	);
}

/** Places moved in the latest gameweek: a mint chevron up, a red one down, a dash for none. */
function Move({ move }: { move: number }) {
	const c = useInk();
	if (move === 0) return <Text className="text-[11px] leading-[14px]" style={{ color: c.faint }}>–</Text>;
	const up = move > 0;
	const color = up ? c.accent : c.danger;
	const Icon = up ? ChevronUp : ChevronDown;
	return (
		<View className="flex-row items-center">
			<Icon size={11} color={color} strokeWidth={3} />
			<Text className="font-body-semibold text-[11px] leading-[14px]" style={[{ color }, tabular]}>
				{Math.abs(move)}
			</Text>
		</View>
	);
}

/** Your leagues as pills; the chosen one is solid (white on the dark scene, ink on the light one). */
function LeagueChips({ leagues, selected, onPick }: { leagues: AppLeague[]; selected: string; onPick: (id: string) => void }) {
	const c = useInk();
	const { theme } = useUniwind();
	const solidInk = theme === 'light' ? '#FFFFFF' : '#0B0B0D';
	return (
		<ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerClassName="gap-2 px-5">
			{leagues.map((l) => {
				const on = l.id === selected;
				return (
					<Pressable
						key={l.id}
						accessibilityRole="tab"
						accessibilityState={{ selected: on }}
						onPress={() => {
							if (on) return;
							haptics.tick();
							onPick(l.id);
						}}
						className="h-9 justify-center rounded-full px-4 active:opacity-70"
						style={{ backgroundColor: on ? c.text : c.chip }}
					>
						<Text className="font-body-semibold text-[14px]" style={{ color: on ? solidInk : c.text }} numberOfLines={1}>
							{l.name}
						</Text>
					</Pressable>
				);
			})}
		</ScrollView>
	);
}

/** Two-way switch on glass; the solid pill slides to the chosen side. */
function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
	const c = useInk();
	const { theme } = useUniwind();
	const reduceMotion = useReducedMotion();
	const solidInk = theme === 'light' ? '#FFFFFF' : '#0B0B0D';
	const [width, setWidth] = useState(0);
	const index = Math.max(0, options.findIndex((o) => o.value === value));
	const x = useSharedValue(0);
	const segment = width / options.length;
	useEffect(() => {
		x.set(reduceMotion ? index * segment : settle(index * segment));
	}, [index, segment, reduceMotion, x]);
	const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

	return (
		<GlassBox radius={999} className="p-1">
			<View className="h-9 flex-row" accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
				{width ? <Animated.View pointerEvents="none" className="absolute inset-y-0 left-0 rounded-full" style={[{ width: segment, backgroundColor: c.text }, pill]} /> : null}
				{options.map((o) => {
					const on = o.value === value;
					return (
						<Pressable
							key={o.value}
							accessibilityRole="tab"
							accessibilityState={{ selected: on }}
							onPress={() => {
								if (on) return;
								haptics.tick();
								onChange(o.value);
							}}
							className="flex-1 items-center justify-center"
						>
							<Text className="font-body-semibold text-[14px]" style={{ color: on ? solidInk : c.soft }}>
								{o.label}
							</Text>
						</Pressable>
					);
				})}
			</View>
		</GlassBox>
	);
}

