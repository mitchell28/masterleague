/**
 * All fixtures for the gameweek, grouped Live → by day, on the ambient backdrop. The header carries
 * the onboarding's glowing progress capsule so "how far am I" reads at a glance and glides as you
 * pick. Cards arrive in a short stagger. SAMPLE DATA until the API step.
 */
import { format, isSameDay } from 'date-fns';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { toast } from 'sonner-native';
import { useUniwind } from 'uniwind';

import { SectionHeader } from '@/components/home/section-header';
import { MatchCard } from '@/components/match/match-card';
import { NativeButton } from '@/components/native-button';
import { StepProgress } from '@/components/onboarding/step-progress';
import { SafeAreaView } from '@/components/safe-area-view';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Text } from '@/components/ui/text';
import { buildSampleGameweek, SAMPLE_GAMEWEEK, type SampleFixture } from '@/constants/sample-gameweek';
import { haptics } from '@/lib/haptics';
import { riseIn } from '@/lib/motion';
import { useAppStore } from '@/stores/app';
import { usePredictions } from '@/stores/predictions';

type Group = { key: string; title: string; live: boolean; fixtures: SampleFixture[] };

function groupFixtures(fixtures: SampleFixture[]): Group[] {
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

export default function Predict() {
	const { theme } = useUniwind();
	const reduceMotion = useReducedMotion();
	const answers = useAppStore((s) => s.answers);
	const predictions = usePredictions((s) => s.byFixture);
	const setPrediction = usePredictions((s) => s.set);
	const fixtures = useMemo(
		() => buildSampleGameweek(answers.clubId, answers.rivalIds[0] ?? null),
		[answers.clubId, answers.rivalIds]
	);
	const groups = useMemo(() => groupFixtures(fixtures), [fixtures]);
	// Position of each card in reading order, for a short stagger (capped so long lists don't lag).
	const position = useMemo(() => new Map(groups.flatMap((g) => g.fixtures).map((f, i) => [f.id, Math.min(i, 6)])), [groups]);
	const open = fixtures.filter((f) => f.status === 'TIMED');
	const done = open.filter((f) => predictions[f.id]).length;
	const remaining = open.length - done;

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				<ScrollView contentContainerClassName="gap-7 px-5 pt-4 pb-36" showsVerticalScrollIndicator={false}>
					<Animated.View entering={riseIn(0, 10)} className="gap-3">
						<View className="flex-row items-end justify-between">
							<View className="gap-1">
								<Text className="font-body-semibold text-muted-foreground text-[13px] tracking-[0.6px] uppercase">This weekend</Text>
								<Text className="font-display-regular text-foreground text-[30px] leading-9 tracking-[-0.2px] uppercase">
									Gameweek {SAMPLE_GAMEWEEK}
								</Text>
							</View>
							<Text className="font-body-semibold text-foreground pb-1 text-[15px]" style={{ fontVariant: ['tabular-nums'] }}>
								{done}
								<Text className="text-muted-foreground text-[15px]"> / {open.length}</Text>
							</Text>
						</View>
						<StepProgress index={done - 1} total={open.length} reduceMotion={reduceMotion} />
						<Text className="text-muted-foreground text-[14px]">
							{remaining === 0 ? 'Every match predicted. Nice.' : `${remaining} ${remaining === 1 ? 'match' : 'matches'} left to predict`}
						</Text>
					</Animated.View>

					{groups.map((group) => (
						<View key={group.key} className="gap-3">
							<Animated.View entering={reduceMotion ? undefined : riseIn((position.get(group.fixtures[0]!.id) ?? 0) * 60 + 60, 8)}>
								<SectionHeader title={group.title} live={group.live} />
							</Animated.View>
							<View className="gap-5">
								{group.fixtures.map((f) => {
									const delay = (position.get(f.id) ?? 0) * 60 + 100;
									return (
										<Animated.View key={f.id} entering={reduceMotion ? undefined : riseIn(delay, 14)}>
											<MatchCard
												fixture={f}
												prediction={predictions[f.id] ?? (f.status === 'IN_PLAY' ? { home: 1, away: 0 } : null)}
												onPredictionChange={f.status === 'TIMED' ? (p) => setPrediction(f.id, p) : undefined}
											/>
										</Animated.View>
									);
								})}
							</View>
						</View>
					))}

					<View className="gap-2 pt-2">
						<NativeButton
							label={done ? `Save ${done} ${done === 1 ? 'prediction' : 'predictions'}` : 'Save predictions'}
							scheme={theme === 'light' ? 'light' : 'dark'}
							disabled={done === 0}
							onPress={() => {
								haptics.success();
								toast.success('Saved on this phone', { description: 'Syncing with your account comes next.' });
							}}
						/>
						<Text className="text-muted-foreground text-center text-[13px]">Each match locks 90 minutes before kick-off.</Text>
					</View>
				</ScrollView>
			</SafeAreaView>
		</View>
	);
}
