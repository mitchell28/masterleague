/**
 * Home, in the app's single design system (Opal): logo top-left with a points pill and the user's
 * crest, one hero (the deadline ring), tiny-label stats in a frosted card, then titled sections.
 * Sits on the ambient Skia backdrop (the welcome screen's family) so it feels like the same app as
 * onboarding. Sections arrive in a calm stagger; the ring draws in and stats count up.
 * Match cards stay the website's PredictionCardV2. Fixtures and stats are SAMPLE DATA until the API step.
 */
import { differenceInMinutes } from 'date-fns';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { UserRound } from 'lucide-react-native';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { GlassCard, Stat, StatDivider } from '@/components/glass-card';
import { DeadlineRing } from '@/components/home/deadline-ring';
import { LeagueRow } from '@/components/home/league-row';
import { SectionHeader } from '@/components/home/section-header';
import { MatchCard } from '@/components/match/match-card';
import { NativeButton } from '@/components/native-button';
import { SafeAreaView } from '@/components/safe-area-view';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Text } from '@/components/ui/text';
import { clubById } from '@/constants/clubs';
import { buildSampleGameweek, SAMPLE_GAMEWEEK } from '@/constants/sample-gameweek';
import { riseIn } from '@/lib/motion';
import { brand } from '@/lib/theme';
import { useAppStore } from '@/stores/app';
import { usePredictions } from '@/stores/predictions';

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
	const predictions = usePredictions((s) => s.byFixture);
	const setPrediction = usePredictions((s) => s.set);

	const fixtures = useMemo(
		() => buildSampleGameweek(answers.clubId, answers.rivalIds[0] ?? null),
		[answers.clubId, answers.rivalIds]
	);
	const live = fixtures.filter((f) => f.status === 'IN_PLAY');
	const open = fixtures.filter((f) => f.status === 'TIMED');
	const predicted = open.filter((f) => predictions[f.id]).length;
	const allDone = open.length > 0 && predicted === open.length;
	const firstKickoff = open.reduce<Date | null>((min, f) => (!min || f.kickoff < min ? f.kickoff : min), null);
	const lock = firstKickoff ? new Date(firstKickoff.getTime() - 90 * 60_000) : null;
	// Up next: unpredicted first, so the card you need is the one you see.
	const upNext = [...open].sort((a, b) => Number(!!predictions[a.id]) - Number(!!predictions[b.id])).slice(0, 2);

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				<ScrollView contentContainerClassName="gap-7 px-5 pt-2 pb-36" showsVerticalScrollIndicator={false}>
					<Animated.View entering={enter(0)} className="h-12 flex-row items-center justify-between">
						<Image
							source={require('@/assets/brand/masterleague.svg')}
							style={{ width: 84, height: 40 }}
							contentFit="contain"
							tintColor={light ? brand.navy : undefined}
							accessibilityLabel="Master League"
						/>
						<View className="flex-row items-center gap-2">
							<View
								className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5"
								style={{ backgroundColor: light ? '#FFFFFF' : '#FFFFFF12', borderColor: light ? '#0000000F' : '#FFFFFF1F' }}
								accessible
								accessibilityLabel="23 points"
							>
								<View
									className="bg-highlight size-2 rounded-full"
									style={light ? undefined : { shadowColor: brand.mint, shadowOpacity: 0.9, shadowRadius: 5, shadowOffset: { width: 0, height: 0 } }}
								/>
								<Text className="font-body-semibold text-foreground text-[15px]">23 pts</Text>
							</View>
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

					<Animated.View entering={enter(1)} className="items-center gap-4">
						<View className="items-center gap-1">
							<Text className="font-body-semibold text-muted-foreground text-[13px] tracking-[0.6px] uppercase">
								Gameweek {SAMPLE_GAMEWEEK}
							</Text>
							<Text className="font-display-regular text-foreground text-center text-[22px]">
								{allDone ? 'You’re all set' : 'Predictions lock in'}
							</Text>
						</View>
						<DeadlineRing
							progress={open.length ? predicted / open.length : 0}
							label="Time left"
							value={formatLockIn(lock)}
							caption={allDone ? 'Every match predicted' : `${predicted} of ${open.length} predicted`}
						/>
					</Animated.View>

					<Animated.View entering={enter(2)} className="-mt-1">
						<NativeButton
							label={allDone ? 'Review predictions' : predicted ? 'Keep predicting' : 'Make predictions'}
							onPress={() => router.push('/predict')}
						/>
					</Animated.View>

					<Animated.View entering={enter(3)}>
						<GlassCard contentClassName="flex-row py-5">
							<Stat label="Points" value={23} accent="▲3" />
							<StatDivider />
							<Stat label="Rank" value={4} prefix="#" />
							<StatDivider />
							<Stat label="Exact" value={2} />
						</GlassCard>
					</Animated.View>

					{live.length ? (
						<Animated.View entering={enter(4)} className="gap-3">
							<SectionHeader title="Live now" live />
							<View className="gap-5">
								{live.map((f) => (
									<MatchCard key={f.id} fixture={f} prediction={predictions[f.id] ?? { home: 1, away: 0 }} />
								))}
							</View>
						</Animated.View>
					) : null}

					<Animated.View entering={enter(5)} className="gap-3">
						<SectionHeader title="Up next" onSeeAll={() => router.push('/predict')} />
						<View className="gap-5">
							{upNext.map((f) => (
								<MatchCard key={f.id} fixture={f} prediction={predictions[f.id] ?? null} onPredictionChange={(p) => setPrediction(f.id, p)} />
							))}
						</View>
					</Animated.View>

					<Animated.View entering={enter(6)} className="gap-3">
						<SectionHeader title="My leagues" />
						<GlassCard contentClassName="gap-1 py-2">
							{answers.inviteToken ? (
								<LeagueRow kind="private" name="Invite waiting" detail="Tap to join your mates" value="Join" highlight onPress={() => {}} />
							) : null}
							<LeagueRow kind="main" name="Master League" detail="Everyone plays here" value="#4" onPress={() => {}} />
						</GlassCard>
					</Animated.View>
				</ScrollView>
			</SafeAreaView>
		</View>
	);
}
