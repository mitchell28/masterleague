/**
 * Onboarding progress: one smooth capsule track whose mint fill glides between steps (forward and
 * back) with a soft glow and a bright leading dot. No notches: one clean line. Lives in the
 * onboarding layout, so it never resets between screens (Predict uses it too).
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react-native';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { CHAPTER_LABEL, type JourneyProgress } from '@/constants/onboarding';
import { EASE } from '@/lib/motion';
import { brand } from '@/lib/theme';

type Props = { index: number; total: number; reduceMotion?: boolean };

const TRACK = 6;
const DOT = 10;

export function StepProgress({ index, total, reduceMotion = false }: Props) {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const [width, setWidth] = useState(0);
	const progress = useSharedValue(index / total);

	useEffect(() => {
		const target = (index + 1) / total;
		progress.set(reduceMotion ? target : withTiming(target, { duration: 750, easing: EASE }));
	}, [index, total, reduceMotion, progress]);

	const fillStyle = useAnimatedStyle(() => ({ width: Math.max(TRACK, progress.value * width) }));
	const dotStyle = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, progress.value * width - DOT) }] }));

	return (
		<View
			onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
			style={{ height: DOT, justifyContent: 'center' }}
			accessibilityRole="progressbar"
			accessibilityLabel={`Step ${index + 1} of ${total}`}
			accessibilityValue={{ min: 0, max: total, now: index + 1 }}
		>
			<View style={{ height: TRACK, borderRadius: TRACK, backgroundColor: light ? '#0000000F' : '#FFFFFF1F', overflow: 'hidden' }}>
				<Animated.View style={[{ height: TRACK, borderRadius: TRACK, overflow: 'hidden' }, fillStyle]}>
					<LinearGradient colors={[light ? brand.mintDeep : '#1FCB7C', brand.mint]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
				</Animated.View>
			</View>
			<Animated.View
				style={[
					{
						position: 'absolute',
						left: 0,
						width: DOT,
						height: DOT,
						borderRadius: DOT,
						backgroundColor: '#FFFFFF',
						shadowColor: brand.mint,
						shadowOpacity: 0.9,
						shadowRadius: 8,
						shadowOffset: { width: 0, height: 0 },
					},
					dotStyle,
				]}
			/>
		</View>
	);
}

/**
 * Onboarding progress as named chapters (Your call, League, Account, Kick-off), so you can see what
 * each part is and the count never jumps when a page is added. Done chapters are mint ticks; the one
 * you're in is a glass pill with its number and name, tinted mint as you get through its pages; the
 * rest are dots. On moving on, the pill shrinks into a tick and the next dot grows into the pill.
 */
export function StepChapters({ progress, reduceMotion = false }: { progress: JourneyProgress; reduceMotion?: boolean }) {
	const { chapters, chapter, chapterFill } = progress;
	const label = CHAPTER_LABEL[chapters[chapter]];
	return (
		<View
			className="flex-row items-center justify-center"
			style={{ gap: 6, height: PILL }}
			accessibilityRole="progressbar"
			accessibilityLabel={`${label}, part ${chapter + 1} of ${chapters.length}`}
			accessibilityValue={{ min: 0, max: chapters.length, now: chapter + 1 }}
		>
			{chapters.map((key, i) => (
				<Chapter
					key={key}
					number={i + 1}
					label={CHAPTER_LABEL[key]}
					state={i < chapter ? 'done' : i === chapter ? 'current' : 'next'}
					fill={i === chapter ? chapterFill : 0}
					reduceMotion={reduceMotion}
				/>
			))}
		</View>
	);
}

const PILL = 30;
const TICK = 22;
const DOT_NEXT = 7;
const GROW = 460;

type ChapterState = 'done' | 'current' | 'next';

function Chapter({ number, label, state, fill, reduceMotion }: { number: number; label: string; state: ChapterState; fill: number; reduceMotion: boolean }) {
	const done = useSharedValue(state === 'done' ? 1 : 0);
	const current = useSharedValue(state === 'current' ? 1 : 0);
	const tint = useSharedValue(0);

	useEffect(() => {
		const to = (v: number, delay = 0) => (reduceMotion ? v : withDelay(delay, withTiming(v, { duration: GROW, easing: EASE })));
		done.set(to(state === 'done' ? 1 : 0));
		current.set(to(state === 'current' ? 1 : 0));
		// The mint tint sweeps in once the pill has grown.
		tint.set(to(fill, state === 'current' ? 160 : 0));
	}, [state, fill, reduceMotion, done, current, tint]);

	const doneStyle = useAnimatedStyle(() => ({ opacity: done.get() }));
	const glassStyle = useAnimatedStyle(() => ({ opacity: current.get() }));
	const dotStyle = useAnimatedStyle(() => ({ opacity: 1 - current.get() }));
	const tintStyle = useAnimatedStyle(() => ({ width: `${tint.get() * 100}%` }));

	const size = state === 'current' ? undefined : state === 'done' ? TICK : DOT_NEXT;
	const height = state === 'current' ? PILL : state === 'done' ? TICK : DOT_NEXT;

	return (
		<Animated.View
			layout={reduceMotion ? undefined : LinearTransition.duration(GROW).easing(EASE)}
			style={{ width: size, height, borderRadius: PILL, overflow: 'hidden', justifyContent: 'center' }}
		>
			{/* Upcoming: a faint dot. Done (mint) and current (glass) cross-fade their own layers in. */}
			<Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF40' }, dotStyle]} />
			<Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: brand.mint }, doneStyle]} />
			<Animated.View
				style={[
					StyleSheet.absoluteFill,
					{ borderRadius: PILL, borderWidth: 1, borderColor: '#FFFFFF4D', backgroundColor: '#FFFFFF26' },
					glassStyle,
				]}
			>
				<Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#31FF9A33' }, tintStyle]} />
			</Animated.View>

			{state === 'done' ? (
				<Animated.View key="tick" entering={reduceMotion ? undefined : FadeIn.delay(120).duration(220)} style={{ alignItems: 'center' }}>
					<Check size={12} strokeWidth={3.2} color={brand.mintInk} />
				</Animated.View>
			) : state === 'current' ? (
				<Animated.View
					key="pill"
					entering={reduceMotion ? undefined : FadeIn.delay(140).duration(260)}
					className="flex-row items-center"
					style={{ gap: 7, paddingLeft: 5, paddingRight: 12 }}
				>
					<View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
						<Text className="font-body-bold text-[11px]" style={{ color: brand.mintInk }}>
							{number}
						</Text>
					</View>
					<Text numberOfLines={1} className="font-body-semibold text-[13px] text-white">
						{label}
					</Text>
				</Animated.View>
			) : null}
		</Animated.View>
	);
}
