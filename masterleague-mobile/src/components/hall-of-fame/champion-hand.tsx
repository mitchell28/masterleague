/**
 * The top of the Hall of Fame: the reigning champion's gold card in the middle, the two seasons
 * before it fanned out behind.
 *
 * Every time the page opens it plays a quick opening, about a second end to end: the gold card
 * rises into place (a haptic as it lands), the two cards behind deal out to either side as it
 * settles, and a sweep of light crosses it. Under Reduce Motion it simply fades in.
 *
 * Tap either card behind and it swings forward on a small arc while the front card trades places
 * with it, sliding back into the spot it left (a spring, so it settles rather than stops).
 *
 * Tap the gold card while it's in front and it turns over to its back (titles, all-time rank and
 * seasons won) with a burst of confetti; tap again to turn it back (card-tap.tsx).
 *
 * Touch and hold the gold card while it's in front, then drag, and it tilts a little towards your
 * finger while a beam of reflected light slides across it; let go and it eases back flat. A quick
 * swipe that starts on the card still scrolls the page, since the tilt only takes over after a
 * short hold.
 */
import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
	Easing,
	interpolate,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withSpring,
	withTiming,
	type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Beam, FlipCard } from '@/components/hall-of-fame/card-tap';
import { CardBack, HoloCard } from '@/components/hall-of-fame/holo-card';
import type { AppChampionSeason, AppHallOfFame } from '@/lib/api-types';
import { haptics } from '@/lib/haptics';
import { EASE, heroIn } from '@/lib/motion';

/** The opening's beats: when each part starts and how long it runs, in milliseconds. */
const BEAT = {
	rise: { at: 40, for: 560 },
	deal: { at: 340, for: 520 },
	shine: { at: 480, for: 620 },
	landed: 520,
} as const;
/** How far the two cards behind are tilted once dealt. */
const TILT = 9;
/** A card behind is drawn at this scale of the front one. */
const BACK_SCALE = 0.8;
/** Trading places: a little over half a second, settling without a visible bounce. */
const SWAP = { duration: 560, dampingRatio: 0.86 } as const;
/** Where each card sits: -1 behind on the left, 0 in front, 1 behind on the right. */
type Slot = -1 | 0 | 1;
/** The gold card's tilt under a finger, in degrees at the very edge: just a touch. */
const LEAN = { x: 9, y: 12 } as const;
/** How long a finger rests on the gold card before dragging tilts it instead of scrolling. */
const HOLD_MS = 120;

const clamp1 = (v: number) => {
	'worklet';
	return Math.max(-1, Math.min(1, v));
};

export function ordinal(n: number) {
	const end = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
	return `${n}${end}`;
}

export const titleCase = (name: string) => name.charAt(0) + name.slice(1).toLowerCase();

type Props = {
	seasons: AppChampionSeason[];
	/** For the back of the gold card: everyone's titles, and the record run. */
	legends: AppHallOfFame['legends'];
	streak: AppHallOfFame['streak'];
	/** Play the opening (off under Reduce Motion). */
	intro: boolean;
};

export function ChampionHand({ seasons, legends, streak, intro }: Props) {
	const { width: screen } = useWindowDimensions();
	const reduceMotion = useReducedMotion();
	const play = intro && !reduceMotion;

	const w = Math.min(screen * 0.56, 236);
	const h = (w / 14) * 19.6;
	const backH = h * BACK_SCALE;
	const top = 12;
	// The cards behind sit 30pt lower than the front one's top edge, as they always have.
	const backDrop = 30 + backH / 2 - h / 2;

	const [reigning, ...rest] = seasons;
	const cards = [reigning, ...rest.slice(0, 2)];
	// Which slot each card is in; the reigning card starts in front.
	const [slots, setSlots] = useState<Slot[]>([0, -1, 1]);
	// Stacking: the front card on top; the one just sent back stays above the third while it moves.
	const [stack, setStack] = useState<number[]>([3, 1, 2]);
	const bringForward = (i: number) => {
		const front = slots.indexOf(0);
		if (i === front) return;
		haptics.tap();
		const next = [...slots];
		next[front] = slots[i];
		next[i] = 0;
		setSlots(next);
		setStack(cards.map((_, j) => (j === i ? 3 : j === front ? 2 : 1)));
	};

	// 0 → 1 for each part of the opening; already at 1 when there's no opening.
	const lift = useSharedValue(play ? 0 : 1);
	const deal = useSharedValue(play ? 0 : 1);
	const shine = useSharedValue(play ? 0 : 1);
	// Where the finger is on the gold card, -1 to 1 across and down, and whether one is on it.
	const across = useSharedValue(0);
	const down = useSharedValue(0);
	const held = useSharedValue(0);

	const tilt = usePanGesture({
		enabled: slots[0] === 0,
		activateAfterLongPress: HOLD_MS,
		onActivate: (e) => {
			'worklet';
			const quick = { duration: 160, easing: EASE };
			held.set(withTiming(1, quick));
			across.set(withTiming(clamp1((e.x / w) * 2 - 1), quick));
			down.set(withTiming(clamp1((e.y / h) * 2 - 1), quick));
			scheduleOnRN(haptics.tap);
		},
		onUpdate: (e) => {
			'worklet';
			across.set(clamp1((e.x / w) * 2 - 1));
			down.set(clamp1((e.y / h) * 2 - 1));
		},
		onFinalize: () => {
			'worklet';
			const back = { duration: 420, easing: EASE };
			held.set(withTiming(0, back));
			across.set(withTiming(0, back));
			down.set(withTiming(0, back));
		},
	});

	useEffect(() => {
		if (!play) return;
		lift.set(withDelay(BEAT.rise.at, withTiming(1, { duration: BEAT.rise.for, easing: EASE })));
		deal.set(withDelay(BEAT.deal.at, withTiming(1, { duration: BEAT.deal.for, easing: EASE })));
		shine.set(withDelay(BEAT.shine.at, withTiming(1, { duration: BEAT.shine.for, easing: Easing.inOut(Easing.quad) })));
		const landed = setTimeout(haptics.success, BEAT.landed);
		return () => clearTimeout(landed);
	}, [play, lift, deal, shine]);

	const championStyle = useAnimatedStyle(() => ({
		opacity: interpolate(lift.get(), [0, 0.4], [0, 1], 'clamp'),
		transform: [
			{ perspective: 700 },
			{ translateY: interpolate(lift.get(), [0, 1], [60, 0]) },
			{ scale: interpolate(lift.get(), [0, 1], [0.9, 1]) * (1 + 0.03 * held.get()) },
			// The side under the finger dips away, as if pressed.
			{ rotateX: `${down.get() * LEAN.x}deg` },
			{ rotateY: `${-across.get() * LEAN.y}deg` },
		],
	}));
	// The reflection: a soft band of light that slides the other way to the finger.
	const glareStyle = useAnimatedStyle(() => ({
		opacity: held.get() * (0.45 + 0.45 * Math.min(1, Math.abs(across.get()) + Math.abs(down.get()) * 0.5)),
		transform: [
			{ translateX: interpolate(across.get(), [-1, 1], [w * 0.75, -w * 0.35]) },
			{ translateY: interpolate(down.get(), [-1, 1], [h * 0.12, -h * 0.12]) },
			{ rotate: '18deg' },
		],
	}));
	const shineStyle = useAnimatedStyle(() => ({
		opacity: interpolate(shine.get(), [0, 0.08, 0.92, 1], [0, 1, 1, 0]),
		transform: [{ translateX: interpolate(shine.get(), [0, 1], [-w * 0.9, w * 1.2]) }, { rotate: '18deg' }],
	}));

	const note = 'Reigning champion';
	const spread = w * 0.46;
	const legend = legends.find((l) => l.name === reigning.name);

	return (
		<View style={{ height: h + 64, marginTop: 20 }} accessibilityLabel="Latest champions">
			{cards.map((s, i) => {
				const isReigning = i === 0;
				const say = isReigning
					? `${titleCase(s.name)}, champion ${s.season}, ${note}`
					: `${titleCase(s.name)}, champion ${s.season}, ${ordinal(s.nth)} title`;
				const card = isReigning ? (
					<GestureDetector gesture={tilt}>
						<Animated.View style={championStyle}>
							<FlipCard
								width={w}
								height={h}
								disabled={slots[0] !== 0}
								front={
									<HoloCard
										width={w}
										label={s.season}
										badge="crown"
										name={s.name}
										note={note}
										reigning
										tilt={{ across, down }}
										accessibilityLabel={say}
										overlay={
											<>
												<Beam style={shineStyle} width={w * 0.42} height={h} strength={0.55} />
												<Beam style={glareStyle} width={w * 0.6} height={h} strength={0.42} />
											</>
										}
									/>
								}
								back={
									<CardBack
										width={w}
										name={s.name}
										titles={legend?.wins ?? s.nth}
										rank={legend?.rank ?? 1}
										seasons={legend?.seasons ?? [s.season]}
										recordRun={streak.name === s.name ? streak.length : undefined}
										tilt={{ across, down }}
										accessibilityLabel={`${titleCase(s.name)}: ${legend?.wins ?? s.nth} ${(legend?.wins ?? s.nth) === 1 ? 'title' : 'titles'}, ${ordinal(legend?.rank ?? 1)} all-time`}
									/>
								}
							/>
						</Animated.View>
					</GestureDetector>
				) : (
					<HoloCard
						width={w}
						label={s.season}
						badge={s.nth}
						name={s.name}
						note={`${ordinal(s.nth)} title`}
						accessibilityLabel={say}
					/>
				);
				return (
					<HandCard
						key={s.year}
						slot={slots[i]}
						deal={deal}
						spread={spread}
						drop={backDrop}
						lift={h * 0.07}
						zIndex={stack[i]}
						reduceMotion={reduceMotion}
						style={{ position: 'absolute', top, left: screen / 2 - w / 2 }}
						entering={play ? undefined : heroIn(isReigning ? 40 : 120 + i * 60, isReigning ? 1.04 : 1.03)}
						onPress={() => bringForward(i)}
						hint={`Brings ${titleCase(s.name)}'s card to the front`}
					>
						{card}
					</HandCard>
				);
			})}

			{/* Keeps the fan's height honest when the back cards reach lower than the front one */}
			<View style={{ height: Math.max(h, backH + 30) }} />
		</View>
	);
}

/**
 * One card in the hand, placed by its slot: in front at full size, or behind to one side, smaller,
 * lower and tilted. A change of slot springs it across, arcing up a little on the way so the two
 * cards trading places pass rather than slide through each other. In the opening, the cards behind
 * are dealt out from under the front one (`deal`, 0 to 1).
 */
function HandCard({
	slot,
	deal,
	spread,
	drop,
	lift,
	zIndex,
	reduceMotion,
	style,
	entering,
	onPress,
	hint,
	children,
}: {
	slot: Slot;
	deal: SharedValue<number>;
	spread: number;
	/** How much lower a card behind sits, measured centre to centre. */
	drop: number;
	/** How high the arc rises mid-swap. */
	lift: number;
	zIndex: number;
	reduceMotion: boolean;
	style: object;
	entering?: ReturnType<typeof heroIn>;
	onPress: () => void;
	hint: string;
	children: React.ReactNode;
}) {
	const pos = useSharedValue<number>(slot);
	useEffect(() => {
		pos.set(reduceMotion ? slot : withSpring(slot, SWAP));
	}, [slot, reduceMotion, pos]);

	const placed = useAnimatedStyle(() => {
		const p = pos.get();
		const away = Math.min(1, Math.abs(p));
		const d = deal.get();
		// 1 halfway between two slots, 0 at either end: the height of the arc.
		const between = 4 * away * (1 - away);
		return {
			// The cards behind fade in as they're dealt; the front card looks after its own entrance.
			opacity: 1 - away * (1 - interpolate(d, [0, 0.3], [0, 1], 'clamp')),
			transform: [
				{ translateX: p * spread * d },
				{ translateY: away * drop - between * lift },
				{ rotate: `${p * TILT * d}deg` },
				{ scale: 1 - away * (1 - BACK_SCALE) + between * 0.02 },
			],
		};
	});

	return (
		<Animated.View entering={entering} style={[style, { zIndex }]}>
			<Animated.View style={placed}>
				<Pressable
					disabled={slot === 0}
					onPress={onPress}
					accessibilityRole={slot === 0 ? undefined : 'button'}
					accessibilityHint={slot === 0 ? undefined : hint}
				>
					{children}
				</Pressable>
			</Animated.View>
		</Animated.View>
	);
}
