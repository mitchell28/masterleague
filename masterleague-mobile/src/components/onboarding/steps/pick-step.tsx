/**
 * Onboarding step 1: call your first real score. The next match that's still open, on the app's
 * own match card. Setting the score shows what it would earn ("If it ends 2–1, you get +9"); 'Lock
 * in my pick' saves it, flips the card's tab to ✓ Predicted, rolls the football and replays the
 * headline as 'Locked in'. On the same screen the card eases up and the crowd rises in beneath it:
 * how everyone called the match, the bar filling left to right, and how many went your way.
 */
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { toast } from 'sonner-native';

import { Slab } from '@/components/home/kickoff-card';
import { Rolling } from '@/components/home/rolling-digits';
import { MatchCard, MATCH_CARD_HEIGHT } from '@/components/match/match-card';
import { OnboardingShell } from '@/components/onboarding/onboarding-shell';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { STEP_COPY } from '@/constants/onboarding';
import type { AppCrowd } from '@/lib/api-types';
import type { MatchFixture, Prediction } from '@/lib/fixtures';
import { haptics } from '@/lib/haptics';
import { EASE, riseIn } from '@/lib/motion';
import { useCrowd, useSavePredictions } from '@/lib/queries';
import { brand } from '@/lib/theme';
import { useGameweekView } from '@/lib/use-gameweek-view';
import { useOnboardingFx } from '@/stores/onboarding';

const toReminders = () => router.push({ pathname: '/[step]', params: { step: 'reminders' } });

export function PickStep() {
	const gw = useGameweekView();
	const save = useSavePredictions();
	const roll = useOnboardingFx((s) => s.roll);
	const reduceMotion = useReducedMotion();

	// The match that locks soonest, so the first pick is one that matters now.
	const fixture = useMemo(() => [...gw.open].sort((a, b) => a.closesAt.getTime() - b.closesAt.getTime())[0] ?? null, [gw.open]);
	const [edited, setScore] = useState<Prediction | null>(null);
	// A returning player (or a replay) already has a pick here: start from it, not 0–0.
	const score = edited ?? (fixture ? gw.pick(fixture.id) : null);
	const [lockedId, setLockedId] = useState<string | null>(null);
	const crowd = useCrowd(lockedId);
	const locked = !!fixture && lockedId === fixture.id;

	if (gw.query.isLoading) {
		return (
			<OnboardingShell {...STEP_COPY.pick} primaryLabel="Lock in my pick" primaryDisabled onPrimary={() => {}}>
				<Skeleton className="rounded-[22px]" style={{ height: MATCH_CARD_HEIGHT }} />
			</OnboardingShell>
		);
	}

	if (!fixture) {
		return (
			<OnboardingShell {...STEP_COPY.noMatch} primaryLabel="Continue" onPrimary={toReminders}>
				<View />
			</OnboardingShell>
		);
	}

	const lockIn = async () => {
		if (!score) return;
		try {
			await save.mutateAsync({ predictions: [{ fixtureId: fixture.id, ...score }] });
			haptics.success();
			roll();
			setLockedId(fixture.id);
		} catch (error) {
			haptics.warning();
			toast.error('Your pick didn’t save', { description: error instanceof Error ? error.message : 'Please try again.' });
		}
	};

	const copy = locked ? STEP_COPY.locked : STEP_COPY.pick;
	return (
		<OnboardingShell
			{...copy}
			primaryLabel={locked ? 'Continue' : save.isPending ? 'Locking in…' : 'Lock in my pick'}
			primaryDisabled={!locked && (!score || save.isPending)}
			onPrimary={locked ? toReminders : () => void lockIn()}
		>
			<View className="gap-4">
				<Animated.View layout={reduceMotion ? undefined : LinearTransition.duration(420).easing(EASE)}>
					<MatchCard
						fixture={fixture}
						prediction={score}
						pending={!locked}
						onPredictionChange={locked ? undefined : setScore}
					/>
				</Animated.View>
				{locked ? (
					<Animated.View entering={reduceMotion ? undefined : riseIn(120, 18)}>
						<CrowdSlab fixture={fixture} pick={score!} crowd={crowd.data} />
					</Animated.View>
				) : (
					<PointsPreview fixture={fixture} score={score} />
				)}
			</View>
		</OnboardingShell>
	);
}

/** "If it ends 2–1, you get +9": the exact-score points for this match, before you lock in. */
function PointsPreview({ fixture, score }: { fixture: MatchFixture; score: Prediction | null }) {
	if (!score) {
		return <Text className="text-center text-[15px] text-white/60">Tap + and − to set the score.</Text>;
	}
	const points = 3 * fixture.pointsMultiplier;
	return (
		<View className="flex-row items-center justify-center gap-2" accessible accessibilityLabel={`If it ends ${score.home}–${score.away}, you get ${points} points`}>
			<Text className="text-[15px] text-white/70" style={{ fontVariant: ['tabular-nums'] }}>
				If it ends {score.home}–{score.away}, you get
			</Text>
			<Rolling text={`+${points}`} size={26} weight="700" family="System" color={brand.mint} />
			{fixture.pointsMultiplier > 1 ? <Text className="text-[13px] text-white/55">({fixture.pointsMultiplier}X match)</Text> : null}
		</View>
	);
}

/** How everyone called the match: a three-way bar that fills in, then how many went your way. */
function CrowdSlab({ fixture, pick, crowd }: { fixture: MatchFixture; pick: Prediction; crowd: AppCrowd | undefined }) {
	const others = crowd ? crowd.total - 1 : 0;
	const line = !crowd
		? ' '
		: others <= 0
			? 'You’re the first to call it. Bold.'
			: crowd.sameAsYou === 0
				? `Nobody else went ${pick.home}–${pick.away}. Get it right and it’s all yours.`
				: `${crowd.sameAsYou} of ${others} others went ${pick.home}–${pick.away} like you.`;
	return (
		<Slab>
			<View className="gap-3 px-4 py-3.5">
				<Text className="font-body-semibold text-mint text-[11px] tracking-[1.2px] uppercase">
					The crowd{crowd ? ` · ${crowd.total.toLocaleString()} ${crowd.total === 1 ? 'pick' : 'picks'}` : ''}
				</Text>
				<View className="h-2.5 flex-row gap-[3px] overflow-hidden rounded-full">
					<Segment share={crowd?.homeWin ?? 0} delay={200} color={brand.mint} glow />
					<Segment share={crowd?.draw ?? 0} delay={320} color="rgba(255,255,255,0.45)" />
					<Segment share={crowd?.awayWin ?? 0} delay={440} color="rgba(255,255,255,0.22)" />
				</View>
				<View className="flex-row justify-between">
					<Share value={crowd?.homeWin} label={fixture.home.name} mint />
					<Share value={crowd?.draw} label="Draw" />
					<Share value={crowd?.awayWin} label={fixture.away.name} />
				</View>
				<Animated.View key={line} entering={riseIn(700, 6)}>
					<Text className="text-[14px] leading-5 text-white/85">{line}</Text>
				</Animated.View>
			</View>
		</Slab>
	);
}

/** One part of the crowd bar, growing from nothing to its share. */
function Segment({ share, delay, color, glow = false }: { share: number; delay: number; color: string; glow?: boolean }) {
	const reduceMotion = useReducedMotion();
	const width = useSharedValue(0);
	useEffect(() => {
		width.set(reduceMotion ? share : withDelay(delay, withTiming(share, { duration: 700, easing: EASE })));
	}, [share, delay, reduceMotion, width]);
	const style = useAnimatedStyle(() => ({ width: `${width.get()}%` }));
	return (
		<Animated.View
			style={[style, { backgroundColor: color }, glow ? { shadowColor: brand.mint, shadowOpacity: 0.8, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } } : null]}
		/>
	);
}

function Share({ value, label, mint = false }: { value: number | undefined; label: string; mint?: boolean }) {
	return (
		<Text className="text-[13px] text-white/75" numberOfLines={1}>
			<Text className="font-body-semibold text-[13px]" style={{ color: mint ? brand.mint : '#FFFFFF', fontVariant: ['tabular-nums'] }}>
				{value === undefined ? '–' : `${value}%`}
			</Text>{' '}
			{label}
		</Text>
	);
}
