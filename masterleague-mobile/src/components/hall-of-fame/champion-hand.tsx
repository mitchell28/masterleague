/**
 * The top of the Hall of Fame: the reigning champion's gold card in the middle, the two seasons
 * before it fanned out behind, and gold light rays turning slowly behind them all.
 *
 * The first time the page is opened it plays an opening: the rays bloom, the gold card rises into
 * the light (a haptic as it lands), a sweep of light crosses it, then the two cards behind deal
 * out to either side. Every visit after that, and under Reduce Motion, it simply fades in.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
	Easing,
	interpolate,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withTiming,
	type SharedValue,
} from 'react-native-reanimated';

import { MlCard } from '@/components/hall-of-fame/ml-card';
import { Rays } from '@/components/hall-of-fame/rays';
import type { AppChampionSeason } from '@/lib/api-types';
import { haptics } from '@/lib/haptics';
import { EASE, heroIn } from '@/lib/motion';

/** The opening's beats, in milliseconds from the start. */
const BEAT = { rays: 0, rise: 150, landed: 1050, shine: 1000, deal: 900 } as const;
/** How far the two cards behind are tilted once dealt. */
const TILT = 9;

export function ordinal(n: number) {
	const end = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
	return `${n}${end}`;
}

export const titleCase = (name: string) => name.charAt(0) + name.slice(1).toLowerCase();

type Props = {
	seasons: AppChampionSeason[];
	/** Play the opening (the first visit). */
	intro: boolean;
	rayColor: string;
};

export function ChampionHand({ seasons, intro, rayColor }: Props) {
	const { width: screen } = useWindowDimensions();
	const reduceMotion = useReducedMotion();
	const play = intro && !reduceMotion;

	const w = Math.min(screen * 0.56, 236);
	const h = (w / 14) * 19.5;
	const back = w * 0.8;
	const backH = (back / 14) * 19.5;
	const raySize = screen * 1.5;
	const top = 12;

	// 0 → 1 for each part of the opening; already at 1 when there's no opening.
	const rays = useSharedValue(play ? 0 : 1);
	const lift = useSharedValue(play ? 0 : 1);
	const deal = useSharedValue(play ? 0 : 1);
	const shine = useSharedValue(play ? 0 : 1);

	useEffect(() => {
		if (!play) return;
		rays.set(withDelay(BEAT.rays, withTiming(1, { duration: 1100, easing: EASE })));
		lift.set(withDelay(BEAT.rise, withTiming(1, { duration: 900, easing: EASE })));
		deal.set(withDelay(BEAT.deal, withTiming(1, { duration: 700, easing: EASE })));
		shine.set(withDelay(BEAT.shine, withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) })));
		const landed = setTimeout(haptics.success, BEAT.landed);
		return () => clearTimeout(landed);
	}, [play, rays, lift, deal, shine]);

	const raysStyle = useAnimatedStyle(() => ({
		opacity: rays.get(),
		transform: [{ scale: interpolate(rays.get(), [0, 1], [0.55, 1]) }],
	}));
	const championStyle = useAnimatedStyle(() => ({
		opacity: interpolate(lift.get(), [0, 0.6], [0, 1], 'clamp'),
		transform: [{ translateY: interpolate(lift.get(), [0, 1], [90, 0]) }, { scale: interpolate(lift.get(), [0, 1], [0.84, 1]) }],
	}));
	const shineStyle = useAnimatedStyle(() => ({
		opacity: interpolate(shine.get(), [0, 0.08, 0.92, 1], [0, 1, 1, 0]),
		transform: [{ translateX: interpolate(shine.get(), [0, 1], [-w * 0.9, w * 1.2]) }, { rotate: '18deg' }],
	}));

	const [reigning, ...rest] = seasons;
	const behind = rest.slice(0, 2);
	const note = 'Reigning champion';

	return (
		<View style={{ height: h + 64, marginTop: 20 }} accessibilityLabel="Latest champions">
			<Animated.View
				pointerEvents="none"
				style={[{ position: 'absolute', left: screen / 2 - raySize / 2, top: top + h / 2 - raySize / 2 }, raysStyle]}
			>
				<Rays size={raySize} color={rayColor} />
			</Animated.View>

			{behind.map((s, i) => (
				<Dealt
					key={s.year}
					deal={deal}
					side={i === 0 ? -1 : 1}
					spread={w * 0.46}
					style={{ position: 'absolute', top: top + 30, left: screen / 2 - back / 2 }}
					entering={play ? undefined : heroIn(120 + i * 60, 1.03)}
				>
					<MlCard
						width={back}
						label={s.season}
						badge={s.nth}
						name={s.name}
						note={`${ordinal(s.nth)} title`}
						footLeft="Champion"
						footRight={s.season}
						accessibilityLabel={`${titleCase(s.name)}, champion ${s.season}, ${ordinal(s.nth)} title`}
					/>
				</Dealt>
			))}

			<Animated.View
				entering={play ? undefined : heroIn(40, 1.04)}
				style={[{ position: 'absolute', top, left: screen / 2 - w / 2 }, championStyle]}
			>
				<MlCard
					width={w}
					label={reigning.season}
					badge="crown"
					name={reigning.name}
					note={note}
					footLeft="Champion"
					footRight={reigning.season}
					reigning
					accessibilityLabel={`${titleCase(reigning.name)}, champion ${reigning.season}, ${note}`}
					overlay={
						<Animated.View
							style={[{ position: 'absolute', top: -h * 0.3, left: 0, width: w * 0.42, height: h * 1.6 }, shineStyle]}
						>
							<LinearGradient
								colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
								start={{ x: 0, y: 0.5 }}
								end={{ x: 1, y: 0.5 }}
								style={StyleSheet.absoluteFill}
							/>
						</Animated.View>
					}
				/>
			</Animated.View>

			{/* Keeps the fan's height honest when the back cards reach lower than the gold one */}
			<View style={{ height: Math.max(h, backH + 30) }} />
		</View>
	);
}

/** One of the two cards behind: dealt from under the gold card out to its side, tilting as it goes. */
function Dealt({
	deal,
	side,
	spread,
	style,
	entering,
	children,
}: {
	deal: SharedValue<number>;
	side: -1 | 1;
	spread: number;
	style: object;
	entering?: ReturnType<typeof heroIn>;
	children: React.ReactNode;
}) {
	const dealt = useAnimatedStyle(() => ({
		opacity: interpolate(deal.get(), [0, 0.3], [0, 1], 'clamp'),
		transform: [{ translateX: side * spread * deal.get() }, { rotate: `${side * TILT * deal.get()}deg` }],
	}));
	return (
		<Animated.View entering={entering} style={style}>
			<Animated.View style={dealt}>{children}</Animated.View>
		</Animated.View>
	);
}
