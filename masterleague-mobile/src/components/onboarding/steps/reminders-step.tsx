/**
 * Onboarding step 2: deadline reminders, primed before the system prompt. A live lock screen (date
 * and time) and the reminder you'd actually get dropping in from the top: your own pick and the
 * real time left before it locks. The button says what happens, never "Allow" (App Store guideline
 * 5.1.1(iv)); "Not now" skips the system prompt entirely. Then the paywall if you're starting a
 * league, otherwise the 'You're in' finale.
 */
import { format } from 'date-fns';
import { Image } from 'expo-image';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import Animated, { type EntryExitAnimationFunction, useReducedMotion, withDelay, withTiming } from 'react-native-reanimated';

import { GlassBox, short, useNow } from '@/components/home/hero-kit';
import { OnboardingShell } from '@/components/onboarding/onboarding-shell';
import { Text } from '@/components/ui/text';
import { FEATURES } from '@/constants/features';
import { STEP_COPY } from '@/constants/onboarding';
import { haptics } from '@/lib/haptics';
import { EASE } from '@/lib/motion';
import { useGameweekView } from '@/lib/use-gameweek-view';
import { useAppStore } from '@/stores/app';

/** The notification slides down from above the card stack and settles, like a real one. */
const dropIn: EntryExitAnimationFunction = () => {
	'worklet';
	return {
		initialValues: { opacity: 0, transform: [{ translateY: -28 }, { scale: 0.96 }] },
		animations: {
			opacity: withDelay(600, withTiming(1, { duration: 320 })),
			transform: [
				{ translateY: withDelay(600, withTiming(0, { duration: 520, easing: EASE })) },
				{ scale: withDelay(600, withTiming(1, { duration: 520, easing: EASE })) },
			],
		},
	};
};

export function RemindersStep() {
	const setAnswer = useAppStore((s) => s.setAnswer);
	const reduceMotion = useReducedMotion();
	const now = useNow(1000);
	const gw = useGameweekView();

	// The match you just called (the soonest open one you've picked), for a reminder that's yours.
	const mine = useMemo(
		() => [...gw.open].filter((f) => gw.pick(f.id)).sort((a, b) => a.closesAt.getTime() - b.closesAt.getTime())[0] ?? null,
		// gw.pick changes identity each render; the picks themselves live in gw.query.data.
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[gw.open, gw.query.data]
	);
	const left = gw.open.length - gw.predicted;
	const pick = mine ? gw.pick(mine.id) : null;
	const title = mine
		? `${mine.home.name} v ${mine.away.name} locks in ${short(mine.closesAt, now)}`
		: gw.nextLock
			? `${gw.week ? `Gameweek ${gw.week}` : 'This gameweek'} locks in ${short(gw.nextLock, now)}`
			: 'Gameweek locks soon';
	const body =
		(pick ? `Your pick is ${pick.home}–${pick.away}. ` : '') +
		(left > 0 ? `${left} ${pick ? 'other ' : ''}${left === 1 ? 'match still needs' : 'matches still need'} a score.` : 'Every match is called.');

	// Only someone starting a league sees the paywall; everyone else goes straight to 'You're in'.
	const leagueChoice = useAppStore((s) => s.answers.leagueChoice);
	const toNext = () => router.push(FEATURES.leaguePro && leagueChoice === 'start' ? '/paywall' : '/ready');

	return (
		<OnboardingShell
			{...STEP_COPY.reminders}
			primaryLabel="Turn on reminders"
			onPrimary={async () => {
				try {
					const { status } = await Notifications.requestPermissionsAsync();
					setAnswer('notifications', status === 'granted' ? 'granted' : 'denied');
					if (status === 'granted') haptics.success();
				} catch {
					setAnswer('notifications', 'denied');
				}
				toNext();
			}}
			secondaryLabel="Not now"
			onSecondary={() => {
				setAnswer('notifications', 'skipped');
				toNext();
			}}
		>
			<View className="items-center">
				<Text className="font-body-semibold text-[15px] text-white/75">{format(now, 'EEEE d MMMM')}</Text>
				<Text style={{ fontFamily: 'System', fontWeight: '200', fontSize: 84, lineHeight: 92, color: '#FFFFFF', fontVariant: ['tabular-nums'] }}>
					{format(now, 'h:mm')}
				</Text>
			</View>
			<Animated.View entering={reduceMotion ? undefined : dropIn} className="mt-3" accessible accessibilityLabel={`Example reminder: ${title}. ${body}`}>
				<GlassBox radius={22} className="flex-row items-start gap-3 px-3.5 py-3">
					<View className="size-10 items-center justify-center rounded-[11px] border" style={{ backgroundColor: '#0A2019', borderColor: 'rgba(49,255,154,0.5)' }}>
						<Image source={require('@/assets/brand/masterleague.svg')} style={{ width: 32, height: 16 }} contentFit="contain" />
					</View>
					<View className="flex-1 gap-0.5">
						<View className="flex-row items-start justify-between gap-2">
							<Text className="font-body-semibold flex-1 text-[14px] text-white" numberOfLines={2}>
								{title}
							</Text>
							<Text className="text-[12px] text-white/60">now</Text>
						</View>
						<Text className="text-[14px] leading-5 text-white/80">{body}</Text>
					</View>
				</GlassBox>
			</Animated.View>
		</OnboardingShell>
	);
}
