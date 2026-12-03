/**
 * Welcome, play first: the game itself before any sign-up. The logo in the top bar, the headline,
 * and the next real match on the app's own match card: set a score, 'Lock in my pick', and the
 * crowd rises in beneath it (how everyone called it, counting your pick). Continue goes on to who
 * you're playing with, then the account, which keeps the pick (lib/first-run.ts saves it the moment
 * the account exists). The pick is held in the app store, so it survives the app closing.
 *
 * With no match open (between seasons) or no connection, it falls back to the plain welcome:
 * floating crests, the headline and 'Get started'. Same green scene in light and dark mode.
 */
import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { LinearTransition, useReducedMotion } from 'react-native-reanimated';

import { AnimatedHeadline } from '@/components/animated-headline';
import { MatchCard, MATCH_CARD_HEIGHT } from '@/components/match/match-card';
import { NativeButton } from '@/components/native-button';
import { CrestDrift } from '@/components/onboarding/crest-drift';
import { CrowdSlab, PointsPreview } from '@/components/onboarding/steps/pick-step';
import { SafeAreaView } from '@/components/safe-area-view';
import { Backdrop } from '@/components/shaders/backdrop';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { LOGO_SIZE, STEP_COPY, WELCOME_COPY } from '@/constants/onboarding';
import { authClient } from '@/lib/auth-client';
import { toMatchFixture, type Prediction } from '@/lib/fixtures';
import { haptics } from '@/lib/haptics';
import { EASE, heroIn, MOTION, riseIn } from '@/lib/motion';
import { useFirstPick, useGuestCrowd } from '@/lib/queries';
import { useAppStore } from '@/stores/app';

const toLeague = () => router.push({ pathname: '/[step]', params: { step: 'league' } });
const toSignIn = () => router.push({ pathname: '/sign-in', params: { mode: 'returning' } });

export default function Welcome() {
	const session = authClient.useSession();
	const firstPick = useAppStore((s) => s.answers.firstPick);
	// Signed in but setup unfinished (just signed up, or the app closed mid-way): carry on from
	// reminders if the first pick was made here, otherwise make it now.
	if (session.data) return <Redirect href={{ pathname: '/[step]', params: { step: firstPick ? 'reminders' : 'pick' } }} />;
	return <FirstPick />;
}

function FirstPick() {
	const reduceMotion = useReducedMotion();
	const query = useFirstPick();
	const fixture = useMemo(() => (query.data?.fixture ? toMatchFixture(query.data.fixture) : null), [query.data]);
	const held = useAppStore((s) => s.answers.firstPick);
	const setAnswer = useAppStore((s) => s.setAnswer);
	// Back from a later step (or the app reopened): the pick is already locked in.
	const heldHere = held && fixture && held.fixtureId === fixture.id ? { home: held.home, away: held.away } : null;
	const [score, setScore] = useState<Prediction | null>(null);
	const pick = heldHere ?? score;
	const locked = !!heldHere;
	const crowd = useGuestCrowd(locked && fixture ? fixture.id : null, heldHere);

	if (!query.isLoading && !fixture) return <PlainWelcome />;

	const lockIn = () => {
		if (!fixture || !pick) return;
		haptics.success();
		setAnswer('firstPick', { fixtureId: fixture.id, home: pick.home, away: pick.away });
	};

	const copy = locked ? STEP_COPY.locked : { lines: WELCOME_COPY.lines, helper: WELCOME_COPY.helper };
	const key = copy.lines.join('|');
	const helperDelay = MOTION.firstLineDelay + copy.lines.length * MOTION.lineStagger + 40;

	return (
		<View className="flex-1 bg-black">
			<StatusBar style="light" />
			<Backdrop />
			<SafeAreaView className="flex-1" edges={['top', 'bottom']}>
				<View className="h-14 items-center justify-center">
					<Animated.View entering={heroIn(60, 1.03)}>
						<Image source={require('@/assets/brand/masterleague.svg')} style={LOGO_SIZE} contentFit="contain" accessibilityLabel="Master League" />
					</Animated.View>
				</View>

				<View className="items-center gap-3 px-8 pt-4 pb-6">
					<AnimatedHeadline
						key={key}
						lines={copy.lines}
						align="center"
						delay={180}
						accentClassName="text-mint"
						className="font-display-regular text-[30px] leading-[35px] tracking-[-0.2px] text-white uppercase"
					/>
					<Animated.View key={`${key}-helper`} entering={riseIn(helperDelay, 8)}>
						<Text className="text-center text-[16px] leading-6 text-white/70">{copy.helper}</Text>
					</Animated.View>
				</View>

				<Animated.View entering={heroIn(120)} className="flex-1 gap-4 px-5">
					{query.isLoading || !fixture ? (
						<Skeleton className="rounded-[22px]" style={{ height: MATCH_CARD_HEIGHT }} />
					) : (
						<>
							<Animated.View layout={reduceMotion ? undefined : LinearTransition.duration(420).easing(EASE)}>
								<MatchCard fixture={fixture} prediction={pick} pending={!locked} onPredictionChange={locked ? undefined : setScore} />
							</Animated.View>
							{locked && heldHere ? (
								<Animated.View entering={reduceMotion ? undefined : riseIn(120, 18)}>
									<CrowdSlab fixture={fixture} pick={heldHere} crowd={crowd.data} queued={crowd.isError} />
								</Animated.View>
							) : (
								<PointsPreview fixture={fixture} score={pick} />
							)}
						</>
					)}
				</Animated.View>

				<Animated.View entering={riseIn(540, 8)} className="gap-4 px-6 pt-4 pb-2">
					<NativeButton
						scheme="dark"
						label={locked ? 'Continue' : WELCOME_COPY.lock}
						disabled={!locked && !pick}
						onPress={locked ? toLeague : lockIn}
					/>
					<NativeButton scheme="dark" variant="link" label={WELCOME_COPY.signIn} onPress={toSignIn} />
				</Animated.View>
			</SafeAreaView>
		</View>
	);
}

/** No match to call (between seasons, or offline before anything loaded): the welcome as it was. */
function PlainWelcome() {
	return (
		<View className="flex-1 bg-black">
			<StatusBar style="light" />
			<Backdrop />
			<CrestDrift />

			<SafeAreaView className="flex-1 px-7" edges={['top', 'bottom']}>
				<View className="h-14 items-center justify-center">
					<Animated.View entering={heroIn(60, 1.03)}>
						<Image source={require('@/assets/brand/masterleague.svg')} style={LOGO_SIZE} contentFit="contain" accessibilityLabel="Master League" />
					</Animated.View>
				</View>
				<View className="flex-1" />

				<View className="gap-4 pb-11">
					<AnimatedHeadline
						lines={WELCOME_COPY.lines}
						delay={180}
						accentClassName="text-mint"
						className="font-display-regular text-[32px] leading-[37px] tracking-[-0.2px] text-white uppercase"
					/>
					<Animated.View entering={riseIn(440, 8)}>
						<Text className="text-[16px] leading-6 text-white/70">{WELCOME_COPY.body}</Text>
					</Animated.View>
				</View>

				<Animated.View entering={riseIn(540, 8)} className="gap-4 pb-4">
					<NativeButton scheme="dark" label={WELCOME_COPY.cta} onPress={toLeague} />
					<NativeButton scheme="dark" variant="link" label={WELCOME_COPY.signIn} onPress={toSignIn} />
				</Animated.View>
			</SafeAreaView>
		</View>
	);
}
