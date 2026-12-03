/**
 * The onboarding finale, after the paywall: a short celebration, not another screen to read. The
 * football falls in from above the screen (left of centre) with one small bounce, rolls across to
 * the middle, and as it stops mint rings and sparks burst out of it (with a success haptic). Then
 * "You're in" rises beneath. After a beat the ball rolls away off the right edge while the words
 * fade and lift, and Home takes over (tapping anywhere starts that straight away). Finishing
 * onboarding flips the root layout's guard to the tabs.
 * The burst is sized to stay inside its own stage, clear of the headline below.
 */
import { BlurMask, Canvas, Circle, Group } from '@shopify/react-native-skia';
import { format } from 'date-fns';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, {
	Easing,
	useAnimatedStyle,
	useDerivedValue,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withSequence,
	withTiming,
	type SharedValue,
} from 'react-native-reanimated';

import { AnimatedHeadline } from '@/components/animated-headline';
import { GlowingBall } from '@/components/home/kickoff-card';
import { SafeAreaView } from '@/components/safe-area-view';
import { Backdrop } from '@/components/shaders/backdrop';
import { Text } from '@/components/ui/text';
import { LOGO_SIZE, STEP_COPY } from '@/constants/onboarding';
import { haptics } from '@/lib/haptics';
import { EASE, riseIn } from '@/lib/motion';
import { brand } from '@/lib/theme';
import { useGameweekView } from '@/lib/use-gameweek-view';
import { useAppStore } from '@/stores/app';
import { useOnboardingFx } from '@/stores/onboarding';

/** The ball's fall, from above the screen to the floor. */
const FALL_MS = 620;
/** One small bounce after it lands (up and back down). */
const BOUNCE_MS = 360;
/** The roll from left of centre to the middle. */
const ROLL_MS = 900;
/** When the ball stops in the middle and the burst goes off. */
const BURST_MS = FALL_MS + BOUNCE_MS + ROLL_MS - 150;
/** How long the finished scene holds before leaving. */
const HOLD_MS = BURST_MS + 2600;
/** The exit: the ball rolls off screen while everything else fades. */
const EXIT_MS = 820;

const BALL = 104;
/** Where the ball lands, left of centre, before rolling in. Roughly one turn of roll at this size. */
const START_X = -120;
/** The burst stays inside this square stage, so it never reaches the headline. */
const STAGE = 250;
const RING = 116;
const SPARKS = 12;

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

export default function Ready() {
	const gw = useGameweekView();
	const completeOnboarding = useAppStore((s) => s.completeOnboarding);
	const setLeaving = useOnboardingFx((s) => s.setLeaving);
	const reduceMotion = useReducedMotion();
	const { width, height } = useWindowDimensions();
	const fallY = useSharedValue(reduceMotion ? 0 : -height * 0.6);
	const slide = useSharedValue(reduceMotion ? 1 : 0);
	const glide = useSharedValue(0);
	const away = useSharedValue(0);
	const leaving = useRef(false);
	// How far the ball has rolled, in the football's own steps (forward rolls it right).
	const [roll, setRoll] = useState(0);
	const [burst, setBurst] = useState(false);

	const leave = useCallback(() => {
		if (leaving.current) return;
		leaving.current = true;
		setLeaving(true); // The layout's progress bar fades out with everything else.
		if (reduceMotion) {
			completeOnboarding();
			return;
		}
		// Keep rolling as it goes, so it reads as rolling away rather than sliding.
		setRoll((r) => r + 5);
		away.set(withTiming(1, { duration: EXIT_MS, easing: Easing.in(Easing.cubic) }));
		glide.set(withTiming(1, { duration: EXIT_MS * 0.7, easing: EASE }));
		setTimeout(completeOnboarding, EXIT_MS - 40);
	}, [completeOnboarding, setLeaving, glide, away, reduceMotion]);
	// A later run through onboarding (after signing out) starts with the bar showing again.
	useEffect(() => () => setLeaving(false), [setLeaving]);

	useEffect(() => {
		const timers: ReturnType<typeof setTimeout>[] = [];
		if (!reduceMotion) {
			// Fall (gravity: slow to fast), then one small bounce.
			fallY.set(
				withSequence(
					withTiming(0, { duration: FALL_MS, easing: Easing.in(Easing.quad) }),
					withTiming(-22, { duration: BOUNCE_MS / 2, easing: Easing.out(Easing.quad) }),
					withTiming(0, { duration: BOUNCE_MS / 2, easing: Easing.in(Easing.quad) })
				)
			);
			timers.push(setTimeout(() => haptics.tap(), FALL_MS));
			// Then roll across to the middle; the football turns as it moves.
			timers.push(
				setTimeout(() => {
					slide.set(withTiming(1, { duration: ROLL_MS, easing: EASE }));
					setRoll(1.2);
				}, FALL_MS + BOUNCE_MS)
			);
		}
		timers.push(
			setTimeout(() => {
				haptics.success();
				setBurst(true);
			}, reduceMotion ? 0 : BURST_MS)
		);
		timers.push(setTimeout(leave, reduceMotion ? 2400 : HOLD_MS));
		return () => timers.forEach(clearTimeout);
	}, [leave, reduceMotion, fallY, slide]);

	const fade = useAnimatedStyle(() => ({
		opacity: 1 - glide.get(),
		transform: [{ translateY: -24 * glide.get() }],
	}));
	const ballStyle = useAnimatedStyle(() => ({
		transform: [
			{ translateX: START_X * (1 - slide.get()) + (width / 2 + BALL * 1.2) * away.get() },
			// Off the right edge at the end, dipping a touch as if rolling down a slope.
			{ translateY: fallY.get() + 18 * away.get() },
		],
	}));

	const left = gw.open.length - gw.predicted;
	const helper =
		left <= 0
			? 'Every match is called. Good luck.'
			: `${left <= 10 ? NUMBERS[left] : left} more to call${gw.nextLock ? ` before ${format(gw.nextLock, 'EEEE')}` : ''}.`;

	return (
		<Pressable className="flex-1 bg-black" onPress={leave} accessibilityRole="button" accessibilityLabel="You're in. Go to Home.">
			<Backdrop />
			<SafeAreaView className="flex-1" edges={['top', 'bottom']}>
				<View className="flex-1">
					<Animated.View style={fade} className="h-14 items-center justify-center">
						{/* The onboarding progress bar, now full, sits here (drawn by the layout). */}
						<View style={LOGO_SIZE} />
					</Animated.View>

					<View className="flex-1 items-center justify-center pb-16">
						<View className="items-center justify-center" style={{ width: STAGE, height: STAGE }}>
							{burst && !reduceMotion ? (
								<Animated.View style={[fade, { position: 'absolute', alignItems: 'center', justifyContent: 'center', inset: 0 }]} pointerEvents="none">
									<Rings />
									{Array.from({ length: SPARKS }, (_, i) => (
										<Spark key={i} angle={(i / SPARKS) * Math.PI * 2 + (i % 2 ? 0.12 : 0)} far={i % 2 ? 50 : 62} delay={(i % 3) * 30} />
									))}
								</Animated.View>
							) : null}
							<Animated.View style={ballStyle}>
								<GlowingBall size={BALL} picks={roll} progress={1} />
							</Animated.View>
						</View>

						{burst ? (
							<Animated.View style={fade} className="mt-6 items-center gap-3 px-8">
								<AnimatedHeadline
									lines={STEP_COPY.ready.lines}
									align="center"
									delay={80}
									accentClassName="text-mint"
									className="font-display-regular text-[40px] leading-[44px] tracking-[-0.2px] text-white uppercase"
								/>
								<Animated.View entering={riseIn(340, 8)}>
									<Text className="text-center text-[16px] leading-6 text-white/70">{helper}</Text>
								</Animated.View>
							</Animated.View>
						) : (
							// Holds the headline's space so the ball doesn't shift when the words arrive.
							<View className="mt-6" style={{ height: 44 + 12 + 24 }} />
						)}
					</View>
				</View>
			</SafeAreaView>
		</Pressable>
	);
}

/**
 * Three mint rings that push out from the ball one after another and fade, each with a soft glow.
 * Drawn in Skia: a View with a border and a shadow but no fill makes iOS re-trace the shadow's shape
 * every frame as it scales (the "cannot calculate shadow efficiently" warning), while a blurred
 * stroke here costs nothing extra.
 */
function Rings() {
	return (
		<Canvas style={{ position: 'absolute', width: STAGE, height: STAGE }} pointerEvents="none">
			<RingStroke delay={0} />
			<RingStroke delay={220} />
			<RingStroke delay={440} />
		</Canvas>
	);
}

function RingStroke({ delay }: { delay: number }) {
	const t = useSharedValue(0);
	useEffect(() => {
		t.set(withDelay(delay, withTiming(1, { duration: 1300, easing: Easing.out(Easing.cubic) })));
	}, [delay, t]);
	const r = useDerivedValue(() => (RING / 2) * (0.7 + 1.4 * t.get()));
	const opacity = useDerivedValue(() => (t.get() === 0 ? 0 : 0.85 * (1 - t.get())));
	return (
		<Group opacity={opacity}>
			<RingCircle r={r} width={4}>
				<BlurMask blur={6} style="normal" />
			</RingCircle>
			<RingCircle r={r} width={2} />
		</Group>
	);
}

function RingCircle({ r, width, children }: { r: SharedValue<number>; width: number; children?: React.ReactNode }) {
	return (
		<Circle cx={STAGE / 2} cy={STAGE / 2} r={r} color={brand.mint} style="stroke" strokeWidth={width}>
			{children}
		</Circle>
	);
}

/** A small glowing spark thrown out from the ball along `angle`, fading as it goes. */
function Spark({ angle, far, delay }: { angle: number; far: number; delay: number }) {
	const t = useSharedValue(0);
	useEffect(() => {
		t.set(withDelay(delay, withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) })));
	}, [delay, t]);
	const style = useAnimatedStyle(() => {
		const d = 58 + far * t.get();
		return {
			opacity: t.get() === 0 ? 0 : 1 - t.get() * t.get(),
			transform: [{ translateX: Math.cos(angle) * d }, { translateY: Math.sin(angle) * d }, { scale: 1 - 0.5 * t.get() }],
		};
	});
	return (
		<Animated.View
			pointerEvents="none"
			style={[
				{
					position: 'absolute',
					width: 6,
					height: 6,
					borderRadius: 3,
					backgroundColor: '#FFFFFF',
					shadowColor: brand.mint,
					shadowOpacity: 1,
					shadowRadius: 6,
					shadowOffset: { width: 0, height: 0 },
				},
				style,
			]}
		/>
	);
}
