/**
 * Onboarding step 1: call your first real score. The next match that's still open, on the app's
 * own match card. Setting the score shows what it would earn ("If it ends 2–1, you get +9"); 'Lock
 * in my pick' flips the card's tab to ✓ Predicted, rolls the football and replays the headline as
 * 'Locked in' on the tap itself, while the save runs behind it. On the same screen the card eases
 * up and the crowd rises in beneath it: how everyone called the match, the bar filling left to
 * right, and how many went your way. The crowd counts your pick, so it loads once the save lands.
 * The score can still be changed after that: a change goes to the outbox and the autosaver (the same
 * one Home uses, mounted here because onboarding and the tabs are never up together) sends it, then
 * the crowd is asked again.
 *
 * If the save can't reach the server, the pick stays locked and goes into the outbox
 * (stores/predictions.ts) for the autosaver to send later. If the match has just closed, or the
 * server refuses it, the lock is undone and the player is told.
 */
import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { ApiError } from '@/lib/api';
import type { AppCrowd } from '@/lib/api-types';
import type { MatchFixture, Prediction } from '@/lib/fixtures';
import { haptics } from '@/lib/haptics';
import { EASE, riseIn } from '@/lib/motion';
import { usePredictionAutosave } from '@/lib/autosave';
import { keys, useCrowd, useSavePredictions, writePicksToCache } from '@/lib/queries';
import { brand } from '@/lib/theme';
import { useGameweekView } from '@/lib/use-gameweek-view';
import { useOnboardingFx } from '@/stores/onboarding';
import { usePredictions } from '@/stores/predictions';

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
	// Where the locked pick is: on the server (the crowd can load), or waiting in the outbox.
	const [landed, setLanded] = useState<'saved' | 'queued' | null>(null);
	const crowd = useCrowd(landed === 'saved' ? lockedId : null);
	const locked = !!fixture && lockedId === fixture.id;
	// The button turns into Continue only from the next render; a second tap landing before that
	// would save twice (and roll the football twice). Lock in once at a time.
	const saving = useRef(false);
	const queryClient = useQueryClient();

	usePredictionAutosave();
	// A change after locking in is waiting in the outbox; once it's gone the server has it, so the
	// crowd (which counts your pick) is fetched again.
	const unsent = usePredictions((s) => (lockedId ? s.drafts[lockedId] : undefined));
	const hadUnsent = useRef(false);
	useEffect(() => {
		if (unsent) hadUnsent.current = true;
		else if (hadUnsent.current && lockedId) {
			hadUnsent.current = false;
			void queryClient.invalidateQueries({ queryKey: keys.crowd(lockedId) });
		}
	}, [unsent, lockedId, queryClient]);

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
		if (!score || saving.current) return;
		saving.current = true;
		const id = fixture.id;
		const pick = { ...score };
		// Answer the tap now; the save catches up behind it.
		haptics.success();
		roll();
		setLockedId(id);
		setLanded(null);
		await queryClient.cancelQueries({ queryKey: ['gameweek'] });
		const undo = writePicksToCache(queryClient, { [id]: pick });
		const queue = () => {
			usePredictions.getState().set(id, pick);
			setLanded('queued');
		};
		try {
			if (!onlineManager.isOnline()) return queue();
			await save.mutateAsync({ predictions: [{ fixtureId: id, ...pick }] });
			setLanded('saved');
		} catch (error) {
			// No signal: keep the lock; the autosaver sends it when the connection is back.
			if (error instanceof ApiError && error.status === 0) return queue();
			undo();
			setLockedId(null);
			haptics.warning();
			if (error instanceof ApiError && (error.status === 409 || error.status === 404) && error.fixtureIds.includes(id)) {
				// The refetch after the save drops it from the open matches; start the next one fresh.
				setScore(null);
				toast.error('That match just closed', { description: 'Picks lock before kick-off. Try the next one.' });
				return;
			}
			toast.error('Your pick didn’t save', { description: error instanceof Error ? error.message : 'Please try again.' });
		} finally {
			saving.current = false;
		}
	};

	const copy = locked ? STEP_COPY.locked : STEP_COPY.pick;
	return (
		<OnboardingShell
			{...copy}
			primaryLabel={locked ? 'Continue' : 'Lock in my pick'}
			primaryDisabled={!locked && !score}
			onPrimary={locked ? toReminders : () => void lockIn()}
		>
			<View className="gap-4">
				<Animated.View layout={reduceMotion ? undefined : LinearTransition.duration(420).easing(EASE)}>
					<MatchCard
						fixture={fixture}
						prediction={score}
						pending={!locked}
						onPredictionChange={
							locked
								? (next) => {
										setScore(next);
										usePredictions.getState().set(fixture.id, next);
									}
								: setScore
						}
					/>
				</Animated.View>
				{locked ? (
					<Animated.View entering={reduceMotion ? undefined : riseIn(120, 18)}>
						<CrowdSlab fixture={fixture} pick={score!} crowd={crowd.data} queued={landed === 'queued'} />
					</Animated.View>
				) : (
					<PointsPreview fixture={fixture} score={score} />
				)}
			</View>
		</OnboardingShell>
	);
}

/** "If it ends 2–1, you get +9": the exact-score points for this match, before you lock in. */
export function PointsPreview({ fixture, score }: { fixture: MatchFixture; score: Prediction | null }) {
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
export function CrowdSlab({ fixture, pick, crowd, queued }: { fixture: MatchFixture; pick: Prediction; crowd: AppCrowd | undefined; queued: boolean }) {
	const others = crowd ? crowd.total - 1 : 0;
	const line = !crowd
		? queued
			? 'Your pick is saved on your phone. The crowd shows up once you’re back online.'
			: ' '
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
