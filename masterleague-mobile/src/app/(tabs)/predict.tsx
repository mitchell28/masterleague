/**
 * All fixtures for the gameweek, grouped Live → by day, on the ambient backdrop. The header carries
 * the onboarding's glowing progress capsule so "how far am I" reads at a glance and glides as you
 * pick. Cards arrive in a short stagger. Fixtures come from /api/app/gameweek; Save sends only the
 * picks that changed, and the server's own message comes back if a match has locked meanwhile.
 */
import { format, isSameDay } from 'date-fns';
import { useMemo } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { toast } from 'sonner-native';
import { useUniwind } from 'uniwind';

import { SectionHeader } from '@/components/home/section-header';
import { LoadError } from '@/components/load-error';
import { MatchCard, MATCH_CARD_HEIGHT } from '@/components/match/match-card';
import { NativeButton } from '@/components/native-button';
import { StepProgress } from '@/components/onboarding/step-progress';
import { SafeAreaView } from '@/components/safe-area-view';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import type { MatchFixture } from '@/lib/fixtures';
import { haptics } from '@/lib/haptics';
import { riseIn } from '@/lib/motion';
import { brand } from '@/lib/theme';
import { useGameweekView } from '@/lib/use-gameweek-view';

type Group = { key: string; title: string; live: boolean; fixtures: MatchFixture[] };

function groupFixtures(fixtures: MatchFixture[]): Group[] {
	const groups: Group[] = [];
	const live = fixtures.filter((f) => f.status === 'IN_PLAY');
	if (live.length) groups.push({ key: 'live', title: 'Live now', live: true, fixtures: live });
	const rest = fixtures.filter((f) => f.status !== 'IN_PLAY').sort((a, b) => a.kickoff.getTime() - b.kickoff.getTime());
	for (const f of rest) {
		const last = groups.at(-1);
		if (last && !last.live && isSameDay(last.fixtures[0]!.kickoff, f.kickoff)) last.fixtures.push(f);
		else groups.push({ key: f.kickoff.toDateString(), title: format(f.kickoff, 'EEEE d MMM'), live: false, fixtures: [f] });
	}
	return groups;
}

/** "Sat 6 – Mon 8 Dec" for the header, from the first and last kick-off. */
function dateRange(fixtures: MatchFixture[]) {
	if (!fixtures.length) return 'Premier League';
	const times = fixtures.map((f) => f.kickoff.getTime());
	const first = new Date(Math.min(...times));
	const last = new Date(Math.max(...times));
	if (isSameDay(first, last)) return format(first, 'EEEE d MMM');
	return `${format(first, 'EEE d')} – ${format(last, 'EEE d MMM')}`;
}

export default function Predict() {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const reduceMotion = useReducedMotion();
	const gw = useGameweekView();
	const { fixtures, open, predicted, unsaved, pick } = gw;
	const groups = useMemo(() => groupFixtures(fixtures), [fixtures]);
	// Position of each card in reading order, for a short stagger (capped so long lists don't lag).
	const position = useMemo(() => new Map(groups.flatMap((g) => g.fixtures).map((f, i) => [f.id, Math.min(i, 6)])), [groups]);
	const remaining = open.length - predicted;

	const save = async () => {
		try {
			const saved = await gw.save();
			haptics.success();
			toast.success(saved === 1 ? 'Prediction saved' : `${saved} predictions saved`);
		} catch (error) {
			haptics.warning();
			toast.error('Not saved', { description: error instanceof Error ? error.message : 'Please try again.' });
		}
	};

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				<ScrollView
					contentContainerClassName="gap-7 px-5 pt-4 pb-36"
					showsVerticalScrollIndicator={false}
					refreshControl={
						<RefreshControl
							refreshing={gw.query.isRefetching && !gw.query.isLoading}
							onRefresh={() => void gw.query.refetch()}
							tintColor={light ? brand.navy : brand.mint}
						/>
					}
				>
					<Animated.View entering={riseIn(0, 10)} className="gap-3">
						<View className="flex-row items-end justify-between">
							<View className="gap-1">
								<Text className="font-body-semibold text-muted-foreground text-[13px] tracking-[0.6px] uppercase">{dateRange(fixtures)}</Text>
								<Text className="font-display-regular text-foreground text-[30px] leading-9 tracking-[-0.2px] uppercase">
									{gw.week ? `Gameweek ${gw.week}` : 'Gameweek'}
								</Text>
							</View>
							{open.length ? (
								<Text className="font-body-semibold text-foreground pb-1 text-[15px]" style={{ fontVariant: ['tabular-nums'] }}>
									{predicted}
									<Text className="text-muted-foreground text-[15px]"> / {open.length}</Text>
								</Text>
							) : null}
						</View>
						{open.length ? (
							<>
								<StepProgress index={predicted - 1} total={open.length} reduceMotion={reduceMotion} />
								<Text className="text-muted-foreground text-[14px]">
									{remaining === 0 ? 'Every open match predicted. Nice.' : `${remaining} ${remaining === 1 ? 'match' : 'matches'} left to predict`}
								</Text>
							</>
						) : null}
					</Animated.View>

					{gw.query.isError ? (
						<LoadError message={gw.query.error.message} onRetry={() => void gw.query.refetch()} />
					) : gw.query.isLoading ? (
						<View className="gap-5" accessibilityLabel="Loading fixtures">
							{[0, 1, 2].map((i) => (
								<Skeleton key={i} className="rounded-3xl" style={{ height: MATCH_CARD_HEIGHT }} />
							))}
						</View>
					) : fixtures.length === 0 ? (
						<Text className="text-muted-foreground py-10 text-center text-[15px]">No fixtures for this gameweek yet.</Text>
					) : (
						groups.map((group) => (
							<View key={group.key} className="gap-3">
								<Animated.View entering={reduceMotion ? undefined : riseIn((position.get(group.fixtures[0]!.id) ?? 0) * 60 + 60, 8)}>
									<SectionHeader title={group.title} live={group.live} />
								</Animated.View>
								<View className="gap-5">
									{group.fixtures.map((f) => {
										const delay = (position.get(f.id) ?? 0) * 60 + 100;
										return (
											<Animated.View key={f.id} entering={reduceMotion ? undefined : riseIn(delay, 14)}>
												<MatchCard fixture={f} prediction={pick(f.id)} onPredictionChange={gw.edit(f)} />
											</Animated.View>
										);
									})}
								</View>
							</View>
						))
					)}

					{open.length ? (
						<View className="gap-2 pt-2">
							<NativeButton
								label={
									gw.saving
										? 'Saving…'
										: unsaved.length
											? `Save ${unsaved.length} ${unsaved.length === 1 ? 'prediction' : 'predictions'}`
											: predicted
												? 'All saved'
												: 'Save predictions'
								}
								scheme={light ? 'light' : 'dark'}
								disabled={unsaved.length === 0 || gw.saving}
								onPress={() => void save()}
							/>
							{gw.lockMinutes ? (
								<Text className="text-muted-foreground text-center text-[13px]">Each match locks {gw.lockMinutes} minutes before kick-off.</Text>
							) : null}
						</View>
					) : null}
				</ScrollView>
			</SafeAreaView>
		</View>
	);
}
