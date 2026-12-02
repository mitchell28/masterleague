/**
 * Home, in the app's single design system (Opal): logo top-left with a points pill and the user's
 * crest, one hero (the deadline ring), tiny-label stats in a frosted card, then titled sections.
 * Sits on the ambient Skia backdrop (the welcome screen's family) so it feels like the same app as
 * onboarding. Sections arrive in a calm stagger; the ring draws in and stats count up.
 * Match cards stay the website's PredictionCardV2. Fixtures come from /api/app/gameweek and the
 * stats from the main league in /api/app/me.
 */
import { differenceInMinutes } from 'date-fns';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { UserRound } from 'lucide-react-native';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { GlassCard, Stat, StatDivider } from '@/components/glass-card';
import { DeadlineRing } from '@/components/home/deadline-ring';
import { LeagueRow } from '@/components/home/league-row';
import { SectionHeader } from '@/components/home/section-header';
import { LoadError } from '@/components/load-error';
import { MatchCard, MATCH_CARD_HEIGHT } from '@/components/match/match-card';
import { NativeButton } from '@/components/native-button';
import { SafeAreaView } from '@/components/safe-area-view';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { clubById } from '@/constants/clubs';
import { riseIn } from '@/lib/motion';
import { useMe } from '@/lib/queries';
import { brand } from '@/lib/theme';
import { useGameweekView } from '@/lib/use-gameweek-view';
import { useAppStore } from '@/stores/app';

const enter = (i: number) => riseIn(70 * i, 10);

/** "4d 13h", "5h 20m", "12m": two units, so the hero figure actually tells you something. */
function formatLockIn(lock: Date | null) {
	if (!lock) return '—';
	const mins = Math.max(0, differenceInMinutes(lock, new Date()));
	const d = Math.floor(mins / 1440);
	const h = Math.floor((mins % 1440) / 60);
	const m = mins % 60;
	if (d > 0) return `${d}d ${h}h`;
	if (h > 0) return `${h}h ${m}m`;
	return `${m}m`;
}

export default function Home() {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const answers = useAppStore((s) => s.answers);
	const club = clubById(answers.clubId);
	const gw = useGameweekView();
	const me = useMe();
	const main = me.data?.leagues.find((l) => l.isMain) ?? me.data?.leagues[0];

	const { open, live, predicted, unsaved, pick } = gw;
	const allDone = open.length > 0 && predicted === open.length;
	// Up next: unpredicted first, so the card you need is the one you see.
	const upNext = [...open].sort((a, b) => Number(!!pick(a.id)) - Number(!!pick(b.id))).slice(0, 2);
	const refreshing = (gw.query.isRefetching || me.isRefetching) && !gw.query.isLoading;

	const headline = open.length === 0 ? (live.length ? 'Matches under way' : 'Nothing to predict yet') : allDone ? 'You’re all set' : 'Next match locks in';
	const cta = unsaved.length ? 'Review and save' : allDone ? 'Review predictions' : predicted ? 'Keep predicting' : 'Make predictions';

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				<ScrollView
					contentContainerClassName="gap-7 px-5 pt-2 pb-36"
					showsVerticalScrollIndicator={false}
					refreshControl={
						<RefreshControl
							refreshing={refreshing}
							onRefresh={() => {
								void gw.query.refetch();
								void me.refetch();
							}}
							tintColor={light ? brand.navy : brand.mint}
						/>
					}
				>
					<Animated.View entering={enter(0)} className="h-12 flex-row items-center justify-between">
						<Image
							source={require('@/assets/brand/masterleague.svg')}
							style={{ width: 84, height: 40 }}
							contentFit="contain"
							tintColor={light ? brand.navy : undefined}
							accessibilityLabel="Master League"
						/>
						<View className="flex-row items-center gap-2">
							{main ? (
								<View
									className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5"
									style={{ backgroundColor: light ? '#FFFFFF' : '#FFFFFF12', borderColor: light ? '#0000000F' : '#FFFFFF1F' }}
									accessible
									accessibilityLabel={`${main.points} points`}
								>
									<View
										className="bg-highlight size-2 rounded-full"
										style={light ? undefined : { shadowColor: brand.mint, shadowOpacity: 0.9, shadowRadius: 5, shadowOffset: { width: 0, height: 0 } }}
									/>
									<Text className="font-body-semibold text-foreground text-[15px]">{main.points} pts</Text>
								</View>
							) : null}
							<View
								className="size-10 items-center justify-center overflow-hidden rounded-full border"
								style={{ backgroundColor: light ? '#FFFFFF' : '#FFFFFF12', borderColor: light ? '#0000000F' : '#FFFFFF1F' }}
								accessibilityLabel={club ? `${club.name} fan` : 'Profile'}
							>
								{club ? (
									<Image source={{ uri: club.crest }} style={{ width: 24, height: 24 }} contentFit="contain" />
								) : (
									<UserRound size={19} color={light ? '#0B0B0D' : brand.text} />
								)}
							</View>
						</View>
					</Animated.View>

					{gw.query.isError ? (
						<LoadError message={gw.query.error.message} onRetry={() => void gw.query.refetch()} />
					) : gw.query.isLoading ? (
						<HomeSkeleton />
					) : (
						<>
							<Animated.View entering={enter(1)} className="items-center gap-4">
								<View className="items-center gap-1">
									<Text className="font-body-semibold text-muted-foreground text-[13px] tracking-[0.6px] uppercase">Gameweek {gw.week}</Text>
									<Text className="font-display-regular text-foreground text-center text-[22px]">{headline}</Text>
								</View>
								<DeadlineRing
									progress={open.length ? predicted / open.length : live.length ? 1 : 0}
									label="Time left"
									value={formatLockIn(gw.nextLock)}
									caption={
										open.length === 0
											? live.length
												? `${live.length} live now`
												: 'Fixtures appear here when they’re out'
											: allDone
												? 'Every match predicted'
												: `${predicted} of ${open.length} predicted`
									}
								/>
							</Animated.View>

							{open.length || unsaved.length ? (
								<Animated.View entering={enter(2)} className="-mt-1 gap-2">
									<NativeButton label={cta} onPress={() => router.push('/predict')} />
									{unsaved.length ? (
										<Text className="text-muted-foreground text-center text-[13px]">
											{unsaved.length} {unsaved.length === 1 ? 'pick isn’t' : 'picks aren’t'} saved yet
										</Text>
									) : null}
								</Animated.View>
							) : null}
						</>
					)}

					{main ? (
						<Animated.View entering={enter(3)}>
							<GlassCard contentClassName="flex-row py-5">
								<Stat label="Points" value={main.points} />
								<StatDivider />
								{main.position ? <Stat label="Rank" value={main.position} prefix="#" /> : <Stat label="Players" value={main.players} />}
								<StatDivider />
								<Stat label="Exact" value={main.exact} />
							</GlassCard>
						</Animated.View>
					) : me.isLoading ? (
						<Skeleton className="h-[92px] rounded-3xl" />
					) : null}

					{live.length ? (
						<Animated.View entering={enter(4)} className="gap-3">
							<SectionHeader title="Live now" live />
							<View className="gap-5">
								{live.map((f) => (
									<MatchCard key={f.id} fixture={f} prediction={pick(f.id)} />
								))}
							</View>
						</Animated.View>
					) : null}

					{upNext.length ? (
						<Animated.View entering={enter(5)} className="gap-3">
							<SectionHeader title="Up next" onSeeAll={() => router.push('/predict')} />
							<View className="gap-5">
								{upNext.map((f) => (
									<MatchCard key={f.id} fixture={f} prediction={pick(f.id)} onPredictionChange={gw.edit(f)} />
								))}
							</View>
						</Animated.View>
					) : null}

					{me.data ? (
						<Animated.View entering={enter(6)} className="gap-3">
							<SectionHeader title="My leagues" />
							<GlassCard contentClassName="gap-1 py-2">
								{answers.inviteToken ? (
									<LeagueRow kind="private" name="Invite waiting" detail="Tap to join your mates" value="Join" highlight onPress={() => {}} />
								) : null}
								{me.data.leagues.map((league) => (
									<LeagueRow
										key={league.id}
										kind={league.isMain ? 'main' : 'private'}
										name={league.name}
										detail={league.isMain ? 'Everyone plays here' : `${league.players} ${league.players === 1 ? 'player' : 'players'}`}
										value={league.position ? `#${league.position}` : '–'}
										onPress={() => router.push({ pathname: '/league/[id]', params: { id: league.id } })}
									/>
								))}
							</GlassCard>
						</Animated.View>
					) : null}
				</ScrollView>
			</SafeAreaView>
		</View>
	);
}

function HomeSkeleton() {
	return (
		<View className="gap-7" accessibilityLabel="Loading your gameweek">
			<View className="items-center gap-4">
				<Skeleton className="h-4 w-28 rounded-full" />
				<Skeleton className="size-56 rounded-full" />
			</View>
			<Skeleton className="h-[50px] rounded-full" />
			<Skeleton className="rounded-3xl" style={{ height: MATCH_CARD_HEIGHT }} />
		</View>
	);
}
