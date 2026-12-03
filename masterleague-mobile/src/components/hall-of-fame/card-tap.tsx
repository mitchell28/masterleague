/**
 * What happens when you tap the reigning champion's gold card in the Hall of Fame: it turns over
 * on a spring to its back (their titles, rank and seasons; holo-card.tsx's CardBack), and as the
 * back comes round, confetti bursts out from behind it. Tap again and it turns back to the front.
 * Under Reduce Motion the faces cross-fade and there's no confetti.
 *
 * Also the soft band of light (Beam) the Hall of Fame sweeps across the card.
 */
import { Canvas, createPicture, Picture, Skia } from '@shopify/react-native-skia';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
	Easing,
	useAnimatedStyle,
	useDerivedValue,
	useReducedMotion,
	useSharedValue,
	withSpring,
	withTiming,
} from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';

/** A soft diagonal band of white light across a card (a sweep, or a reflection). */
export function Beam({ style, width, height, strength }: { style: object; width: number; height: number; strength: number }) {
	return (
		<Animated.View
			pointerEvents="none"
			style={[{ position: 'absolute', top: -height * 0.3, left: 0, width, height: height * 1.6 }, style]}
		>
			<LinearGradient
				colors={['rgba(255,255,255,0)', `rgba(255,255,255,${strength})`, 'rgba(255,255,255,0)']}
				start={{ x: 0, y: 0.5 }}
				end={{ x: 1, y: 0.5 }}
				style={StyleSheet.absoluteFill}
			/>
		</Animated.View>
	);
}

// ---- Confetti ------------------------------------------------------------------------------

const CONFETTI = ['#F5C451', '#FFE9A8', '#31FF9A', '#FFFFFF', '#C38A24', '#B6FFDC'] as const;
const BURST_MS = 1300;

type Bit = {
	angle: number;
	speed: number;
	fall: number;
	size: number;
	spin: number;
	color: string;
	round: boolean;
	delay: number;
};

/** A fixed scatter of confetti: mostly flung up and outwards, a few sideways and down. */
function makeConfetti(count: number, reach: number): Bit[] {
	let seed = 7;
	const rand = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	return Array.from({ length: count }, () => {
		const up = rand() < 0.75;
		return {
			angle: up ? -Math.PI * (0.08 + rand() * 0.84) : rand() * Math.PI * 2,
			speed: reach * (0.55 + rand() * 0.6),
			fall: reach * (0.45 + rand() * 0.5),
			size: 4 + rand() * 6,
			spin: (rand() - 0.5) * 900,
			color: CONFETTI[Math.floor(rand() * CONFETTI.length)],
			round: rand() < 0.3,
			delay: rand() * 0.12,
		};
	});
}

/**
 * Confetti bursting out from a card of this size: `layer` is a canvas to lay over the card (it
 * reaches well past it on every side), `play` throws one burst.
 */
function useConfetti(width: number, height: number) {
	const burst = useSharedValue(0);
	const pad = width * 1.05;
	const size = { width: width + 2 * pad, height: height + 2 * pad };
	const bits = useMemo(() => makeConfetti(52, width * 1.25), [width]);
	const cx = size.width / 2;
	const cy = size.height / 2;

	const picture = useDerivedValue(() =>
		createPicture(
			(c) => {
				const t = burst.get();
				if (t <= 0 || t >= 1) return;
				const paint = Skia.Paint();
				for (const b of bits) {
					const local = Math.max(0, Math.min(1, (t - b.delay) / (1 - b.delay)));
					if (local <= 0) continue;
					const out = 1 - Math.pow(1 - local, 3);
					paint.setColor(Skia.Color(b.color));
					paint.setAlphaf(1 - Math.max(0, (local - 0.55) / 0.45));
					c.save();
					c.translate(cx + Math.cos(b.angle) * b.speed * out, cy + Math.sin(b.angle) * b.speed * out + b.fall * local * local);
					c.rotate(b.spin * local, 0, 0);
					if (b.round) c.drawCircle(0, 0, b.size * 0.4, paint);
					else c.drawRect(Skia.XYWHRect(-b.size / 2, -b.size * 0.22, b.size, b.size * 0.44), paint);
					c.restore();
				}
			},
			{ width: size.width, height: size.height }
		)
	);

	const play = () => {
		burst.set(0);
		burst.set(withTiming(1, { duration: BURST_MS, easing: Easing.linear }));
	};
	const layer = (
		<Canvas pointerEvents="none" style={{ position: 'absolute', left: -pad, top: -pad, ...size }}>
			<Picture picture={picture} />
		</Canvas>
	);
	return { play, layer };
}

// ---- The flip ------------------------------------------------------------------------------

const FLIP = { duration: 700, dampingRatio: 0.8 } as const;
/** When the back has come round far enough for the confetti to burst from it. */
const CONFETTI_AT = 240;

type FlipProps = {
	width: number;
	height: number;
	front: ReactNode;
	back: ReactNode;
	/** Off while the card isn't the one in front of the hand: taps pass through, and it turns back over. */
	disabled?: boolean;
};

/**
 * Turns over to `back` and, tapped again, back to `front`. Each face shows only while it faces you
 * (switched at the edge-on moment), so nothing shows through mirrored.
 */
export function FlipCard({ width, height, front, back, disabled = false }: FlipProps) {
	const reduceMotion = useReducedMotion();
	const flip = useSharedValue(0);
	const [onBack, setOnBack] = useState(false);
	const confetti = useConfetti(width, height);

	// Sent to the back of the hand while showing its back: it turns face up again.
	const [wasDisabled, setWasDisabled] = useState(disabled);
	if (disabled !== wasDisabled) {
		setWasDisabled(disabled);
		if (disabled && onBack) setOnBack(false);
	}

	// The turn follows `onBack`, however it changed.
	useEffect(() => {
		const to = onBack ? 1 : 0;
		flip.set(reduceMotion ? withTiming(to, { duration: 220 }) : withSpring(to, FLIP));
	}, [onBack, reduceMotion, flip]);

	const toggle = () => {
		const next = !onBack;
		haptics.tap();
		setOnBack(next);
		if (next && !reduceMotion) {
			setTimeout(() => {
				confetti.play();
				haptics.success();
			}, CONFETTI_AT);
		}
	};

	const frontStyle = useAnimatedStyle(() => {
		const f = flip.get();
		return reduceMotion
			? { opacity: 1 - f }
			: { opacity: f < 0.5 ? 1 : 0, transform: [{ perspective: 900 }, { rotateY: `${f * 180}deg` }] };
	});
	const backStyle = useAnimatedStyle(() => {
		const f = flip.get();
		return reduceMotion
			? { opacity: f }
			: { opacity: f >= 0.5 ? 1 : 0, transform: [{ perspective: 900 }, { rotateY: `${f * 180 - 180}deg` }] };
	});

	return (
		<View style={{ width, height }}>
			{/* Behind the card, so the confetti bursts out from behind it */}
			{confetti.layer}
			<Pressable
				onPress={toggle}
				disabled={disabled}
				style={{ width, height }}
				accessibilityRole={disabled ? undefined : 'button'}
				accessibilityHint={disabled ? undefined : onBack ? 'Turns the card back over' : 'Turns the card over'}
			>
				<Animated.View style={[StyleSheet.absoluteFill, styles.face, frontStyle]} pointerEvents={onBack ? 'none' : 'auto'}>
					{front}
				</Animated.View>
				<Animated.View style={[StyleSheet.absoluteFill, styles.face, backStyle]} pointerEvents="none">
					{back}
				</Animated.View>
			</Pressable>
		</View>
	);
}

const styles = StyleSheet.create({
	face: { backfaceVisibility: 'hidden' },
});
