import {
	Easing,
	FadeIn,
	FadeOut,
	withDelay,
	withTiming,
	type EntryExitAnimationFunction,
} from 'react-native-reanimated';

/**
 * Motion is calm and eased: short fades and small rises, no springs or overshoot (user feedback:
 * bouncy, reactive motion felt overdone). Sequencing comes from the user's Dribbble onboarding
 * reference: the main visual first, then the eyebrow, then the headline line by line, then the helper.
 */
export const EASE = Easing.bezier(0.22, 1, 0.36, 1); // ease-out-quint: quick start, gentle stop

export const MOTION = {
	heroDelay: 40,
	eyebrowDelay: 140,
	firstLineDelay: 200,
	lineStagger: 80,
	lineRise: 12,
	duration: 420,
} as const;

/** Fade and rise a few pixels. Used for headline lines and text blocks. */
export const riseIn =
	(delay = 0, rise: number = MOTION.lineRise): EntryExitAnimationFunction =>
	() => {
		'worklet';
		return {
			initialValues: { opacity: 0, transform: [{ translateY: rise }] },
			animations: {
				opacity: withDelay(delay, withTiming(1, { duration: MOTION.duration, easing: EASE })),
				transform: [{ translateY: withDelay(delay, withTiming(0, { duration: MOTION.duration, easing: EASE })) }],
			},
		};
	};

/** Main visual: fades in while easing down from a touch larger. */
export const heroIn =
	(delay: number = MOTION.heroDelay, from = 1.03): EntryExitAnimationFunction =>
	() => {
		'worklet';
		return {
			initialValues: { opacity: 0, transform: [{ scale: from }] },
			animations: {
				opacity: withDelay(delay, withTiming(1, { duration: 360, easing: EASE })),
				transform: [{ scale: withDelay(delay, withTiming(1, { duration: 520, easing: EASE })) }],
			},
		};
	};

/** Plain short fades for swaps (reactions, names, labels). */
export const quickFadeIn = FadeIn.duration(180);
export const quickFadeOut = FadeOut.duration(120);

/** Eased timing for interactive values (sliders snapping, progress bars). */
export const settle = (value: number, duration = 260) => withTiming(value, { duration, easing: EASE });
