/**
 * All fixtures for the gameweek, in the order you need them: matches still to predict first, then
 * live, then the rest still to be played by day, then results. The header carries
 * the onboarding's glowing progress capsule so "how far am I" reads at a glance and glides as you
 * pick. Cards arrive in a short stagger. Fixtures come from /api/app/gameweek; picks save on their
 * own a moment after each change (lib/autosave.ts), and the Save button under the list sends them
 * straight away for anyone who'd rather press it.
 */
import { format, isSameDay } from 'date-fns';
import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';
import { useUniwind } from 'uniwind';

import { SectionHeader } from '@/components/home/section-header';
import { LoadError, OfflineEmpty, waitingOffline } from '@/components/load-error';
import { MatchCard, MATCH_CARD_HEIGHT } from '@/components/match/match-card';
import { NotPickedRow } from '@/components/match/not-picked-row';
import { NativeButton } from '@/components/native-button';
import { OfflineBanner } from '@/components/offline-banner';
import { StepProgress } from '@/components/onboarding/step-progress';
import { SafeAreaView } from '@/components/safe-area-view';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import type { MatchFixture } from '@/lib/fixtures';
import { riseIn } from '@/lib/motion';
import { refreshIfOnline } from '@/lib/network';
import { brand } from '@/lib/theme';
import { useGameweekView } from '@/lib/use-gameweek-view';
import { usePredictions, type SaveStatus } from '@/stores/predictions';

/** Under the list: where your picks are. */
const SAVE_LINE: Record<SaveStatus, string> = {
	idle: 'Picks also save automatically.',
	saved: 'Picks also save automatically.',
	saving: 'Saving…',
	queued: 'Saved on your phone. They’ll send when you’re back online.',
	error: 'Some picks didn’t save yet. We’ll try again when you change one or reopen the app.',
};

type Group = { key: string; title: string; live: boolean; detail?: string; fixtures: MatchFixture[] };

const byKickoff = (a: MatchFixture, b: MatchFixture) => a.kickoff.getTime() - b.kickoff.getTime();

/**
 * To predict → Live now → still to be played, by day → Results. `toPredict` is the set of matches
 * that had no pick when the screen was opened (see below), so a card doesn't jump away mid-edit.
 */
function groupFixtures(fixtures: MatchFixture[], toPredict: Set<string>): Group[] {
	const groups: Group[] = [];
	const todo = fixtures.filter((f) => f.status === 'TIMED' && f.canPredict && toPredict.has(f.id)).sort((a, b) => a.closesAt.getTime() - b.closesAt.getTime());
	if (todo.length) groups.push({ key: 'todo', title: 'To predict', live: false, fixtures: todo });
	const live = fixtures.filter((f) => f.status === 'IN_PLAY');
	if (live.length) groups.push({ key: 'live', title: 'Live now', live: true, fixtures: live });
	const upcoming = fixtures.filter((f) => f.status === 'TIMED' && !todo.includes(f)).sort(byKickoff);
	for (const f of upcoming) {
		const last = groups.at(-1);
		if (last && last.key.startsWith('day:') && isSameDay(last.fixtures[0]!.kickoff, f.kickoff)) last.fixtures.push(f);
		else groups.push({ key: `day:${f.kickoff.toDateString()}`, title: format(f.kickoff, 'EEEE d MMM'), live: false, fixtures: [f] });
	}
	const done = fixtures.filter((f) => f.status === 'FINISHED' || f.status === 'POSTPONED').sort(byKickoff);
	if (done.length) groups.push({ key: 'results', title: 'Results', live: false, fixtures: done });
	return groups;
}

/**
 * The Save button's label: what pressing it would do, or that there's nothing left to do. It only
 * sends scores the player has set, so it says "All saved" only once every open match has a pick.
 */
function saveLabel(status: SaveStatus, unsaved: number, predicted: number, remaining: number) {
	if (status === 'saving') return 'Saving…';
	if (unsaved) return `Save ${unsaved} ${unsaved === 1 ? 'prediction' : 'predictions'}`;
	if (!predicted) return 'Save predictions';
	return remaining === 0 ? 'All saved' : 'All changes saved';
}

/** Beside the 'To predict' heading: how many are still without a score. */
function todoDetail(left: number) {
	return left === 0 ? 'All done' : `${left} left`;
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
	const saveStatus = usePredictions((s) => s.status);
	const requestSave = usePredictions((s) => s.requestSave);
	const loaded = gw.query.isSuccess;

	// Which matches go in 'To predict': taken each time you open the tab or pull to refresh, not on
	// every tap, so a card stays where it is while you set its score.
	const [visits, setVisits] = useState(0);
	useFocusEffect(useCallback(() => setVisits((n) => n + 1), []));
	const [refreshes, setRefreshes] = useState(0);
	const snapshotKey = `${visits}:${gw.week}:${refreshes}`;
	const [snapshot, setSnapshot] = useState<{ key: string; ids: Set<string> } | null>(null);
	if (loaded && snapshot?.key !== snapshotKey) {
		setSnapshot({ key: snapshotKey, ids: new Set(open.filter((f) => !pick(f.id)).map((f) => f.id)) });
	}
	const groups = useMemo(() => groupFixtures(fixtures, snapshot?.ids ?? new Set<string>()), [fixtures, snapshot]);
	// Position of each card in reading order, for a short stagger (capped so long lists don't lag).
	const position = useMemo(() => new Map(groups.flatMap((g) => g.fixtures).map((f, i) => [f.id, Math.min(i, 6)])), [groups]);
	const remaining = open.length - predicted;

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				<OfflineBanner updatedAt={gw.query.dataUpdatedAt || undefined} />
				<ScrollView
					contentContainerClassName="gap-7 px-5 pt-4 pb-36"
					showsVerticalScrollIndicator={false}
					refreshControl={
						<RefreshControl
							refreshing={gw.query.isRefetching && !gw.query.isLoading}
							onRefresh={() => refreshIfOnline(() => void gw.query.refetch().then(() => setRefreshes((n) => n + 1)))}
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

					{waitingOffline(gw.query) ? (
						<OfflineEmpty />
					) : gw.query.isError ? (
						<LoadError message={gw.query.error.message} onRetry={() => void gw.query.refetch()} />
					) : gw.query.isLoading ? (
						<View className="gap-5" accessibilityLabel="Loading fixtures">
							{[0, 1, 2].map((i) => (
								<Skeleton key={i} className="rounded-[22px]" style={{ height: MATCH_CARD_HEIGHT }} />
							))}
						</View>
					) : fixtures.length === 0 ? (
						<Text className="text-muted-foreground py-10 text-center text-[15px]">No fixtures for this gameweek yet.</Text>
					) : (
						groups.map((group) => (
							<View key={group.key} className="gap-3">
								<Animated.View entering={reduceMotion ? undefined : riseIn((position.get(group.fixtures[0]!.id) ?? 0) * 60 + 60, 8)}>
									<SectionHeader
										title={group.title}
										live={group.live}
										detail={group.key === 'todo' ? todoDetail(group.fixtures.filter((f) => !pick(f.id)).length) : undefined}
									/>
								</Animated.View>
								<View className="gap-5">
									{group.fixtures.map((f) => {
										const delay = (position.get(f.id) ?? 0) * 60 + 100;
										const onChange = gw.edit(f);
										return (
											<Animated.View key={f.id} entering={reduceMotion ? undefined : riseIn(delay, 14)} className="gap-2">
												<MatchCard fixture={f} prediction={pick(f.id)} onPredictionChange={onChange} />
												<NotPickedRow fixture={f} prediction={pick(f.id)} onPredictionChange={onChange} />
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
								label={saveLabel(saveStatus, unsaved.length, predicted, remaining)}
								scheme={light ? 'light' : 'dark'}
								disabled={unsaved.length === 0 || saveStatus === 'saving'}
								onPress={requestSave}
							/>
							<Text className="text-muted-foreground text-center text-[13px]">
								{SAVE_LINE[saveStatus]}
								{gw.lockMinutes ? ` Each match locks ${gw.lockMinutes} minutes before kick-off.` : ''}
							</Text>
						</View>
					) : null}
				</ScrollView>
			</SafeAreaView>
		</View>
	);
}
