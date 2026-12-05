/**
 * Home, in the welcome screen's look: the green scene behind, the logo centred at the top (as on
 * welcome and sign-in), your standing as a line of text under it, then
 * the hero (it shows what's useful right now, see components/home/home-hero.tsx), then
 * the live and upcoming matches. Fixtures come from /api/app/gameweek, your leagues from
 * /api/app/me and each table from /api/app/leagues/[id].
 */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { HomeHero } from '@/components/home/home-hero';
import { StandingStrip } from '@/components/home/standing-strip';
import { SectionHeader } from '@/components/home/section-header';
import { LoadError, OfflineEmpty, waitingOffline } from '@/components/load-error';
import { MatchCard, MATCH_CARD_HEIGHT } from '@/components/match/match-card';
import { NotPickedRow } from '@/components/match/not-picked-row';
import { OfflineBanner } from '@/components/offline-banner';
import { SafeAreaView } from '@/components/safe-area-view';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Skeleton } from '@/components/ui/skeleton';
import { riseIn } from '@/lib/motion';
import { refreshIfOnline } from '@/lib/network';
import { prefetchLeagues, useMe } from '@/lib/queries';
import { ink, useInk } from '@/lib/theme';
import { useGameweekView } from '@/lib/use-gameweek-view';
import { useAppStore } from '@/stores/app';

const enter = (i: number) => riseIn(70 * i, 10);

export default function Home() {
	const c = useInk();
	const inviteToken = useAppStore((s) => s.answers.inviteToken);
	const gw = useGameweekView();
	const me = useMe();
	const main = me.data?.leagues.find((l) => l.isMain) ?? me.data?.leagues[0];
	// Load every league table now, so opening one is instant (and still works offline later).
	const queryClient = useQueryClient();
	const leagueIds = me.data?.leagues.map((l) => l.id).join(',') ?? '';
	useEffect(() => {
		if (leagueIds) prefetchLeagues(queryClient, leagueIds.split(','));
	}, [queryClient, leagueIds]);
	const pointsById = useMemo(
		() => Object.fromEntries((gw.query.data?.fixtures ?? []).map((f) => [f.id, f.prediction?.points ?? null])),
		[gw.query.data]
	);

	const { open, live, predicted, pick } = gw;
	// Up next: unpredicted first, so the card you need is the one you see.
	const upNext = [...open].sort((a, b) => Number(!!pick(a.id)) - Number(!!pick(b.id))).slice(0, 2);
	// The spinner answers a pull only. Home refetches on its own as it opens (e.g. straight after
	// onboarding), and showing the spinner for that put it over the hand-off from the finale.
	const [pulling, setPulling] = useState(false);
	const pull = () =>
		refreshIfOnline(() => {
			setPulling(true);
			void Promise.allSettled([gw.query.refetch(), me.refetch()]).finally(() => setPulling(false));
		});

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				<OfflineBanner updatedAt={gw.query.dataUpdatedAt || undefined} />
				<ScrollView
					contentContainerClassName="gap-7 px-5 pt-2 pb-36"
					showsVerticalScrollIndicator={false}
					refreshControl={
						<RefreshControl
							refreshing={pulling}
							onRefresh={pull}
							tintColor={c.accent}
						/>
					}
				>
					<Animated.View entering={enter(0)} className="h-12 flex-row items-center justify-center">
						<Image
							source={c === ink.light ? require('@/assets/brand/masterleague-light.svg') : require('@/assets/brand/masterleague.svg')}
							style={{ width: 84, height: 40 }}
							contentFit="contain"
							accessibilityLabel="Master League"
						/>
					</Animated.View>

					{/* Your standing in the main league, as a line of text under the logo. */}
					{main ? (
						<Animated.View entering={enter(1)} style={{ marginTop: -14 }}>
							<StandingStrip league={main} inviteWaiting={!!inviteToken} />
						</Animated.View>
					) : me.isLoading ? (
						<Skeleton className="-mt-3.5 h-14 rounded-2xl" />
					) : null}

					<View>
						{waitingOffline(gw.query) ? (
							<OfflineEmpty />
						) : gw.query.isError ? (
							<LoadError message={gw.query.error.message} onRetry={() => void gw.query.refetch()} />
						) : gw.query.isLoading ? (
							<Skeleton className="h-64 rounded-[28px]" />
						) : (
							<Animated.View entering={enter(2)}>
								<HomeHero
									week={gw.week}
									open={open}
									predicted={predicted}
									liveCount={live.length}
									nextLock={gw.nextLock}
									pick={pick}
									fixtures={gw.fixtures}
									pointsById={pointsById}
									edit={gw.edit}
								/>
							</Animated.View>
						)}
					</View>

					{live.length ? (
						<Animated.View entering={enter(3)} className="gap-3">
							<SectionHeader title="Live now" live />
							<View className="gap-5">
								{live.map((f) => (
									<MatchCard key={f.id} fixture={f} prediction={pick(f.id)} />
								))}
							</View>
						</Animated.View>
					) : null}

					{upNext.length ? (
						<Animated.View entering={enter(4)} className="gap-3">
							<SectionHeader title="Up next" onSeeAll={() => router.push('/predict')} />
							<View className="gap-5">
								{upNext.map((f) => (
									<View key={f.id} className="gap-2">
										<MatchCard fixture={f} prediction={pick(f.id)} onPredictionChange={gw.edit(f)} />
										<NotPickedRow fixture={f} prediction={pick(f.id)} onPredictionChange={gw.edit(f)} />
									</View>
								))}
							</View>
						</Animated.View>
					) : gw.query.isLoading ? (
						<Skeleton className="rounded-[22px]" style={{ height: MATCH_CARD_HEIGHT }} />
					) : null}
				</ScrollView>
			</SafeAreaView>
		</View>
	);
}
