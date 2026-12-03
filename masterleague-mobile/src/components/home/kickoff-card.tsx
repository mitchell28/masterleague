/**
 * Home's hero while matches are open: the Kick-off card. A glossy dark-green slab with a
 * faint half pitch, the onboarding football glowing on the left (the glow breathes and brightens as
 * the gameweek fills; the ball rolls each time a pick is made), the countdown to the next deadline
 * with the lock time in a mint pill on the right, one glowing segment per match along the bottom,
 * and a 'Good to know' card underneath.
 */
import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import { format } from 'date-fns';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { ScopedTheme } from 'uniwind';

import { GLASS_RIM } from '@/components/glass';
import { Eyebrow, GlassBox, parts, useNow } from '@/components/home/hero-kit';
import { Rolling } from '@/components/home/rolling-digits';
import { Football } from '@/components/onboarding/football';
import { Text } from '@/components/ui/text';
import type { MatchFixture, Prediction } from '@/lib/fixtures';
import { haptics } from '@/lib/haptics';
import { brand } from '@/lib/theme';

export type KickoffProps = {
	week: number | null;
	open: MatchFixture[];
	predicted: number;
	nextLock: Date | null;
	pick: (id: string) => Prediction | null;
};

const pad = (n: number) => String(n).padStart(2, '0');

/** One useful fact for this gameweek: a 2X/3X match if there is one, otherwise how scoring works. */
export function GoodToKnow({ open }: { open: MatchFixture[] }) {
	const doubled = open.find((f) => f.pointsMultiplier > 1);
	return (
		<GlassBox radius={20} className="gap-1 px-4 py-3.5">
			<Text className="font-body-semibold text-muted-foreground text-[12px] tracking-[0.8px] uppercase">Good to know</Text>
			<Text className="text-foreground text-[15px] leading-[21px]">
				{doubled
					? `${doubled.home.name} v ${doubled.away.name} is worth ${doubled.pointsMultiplier}X points this week.`
					: 'An exact score is worth 3 points; the right result, 1.'}
			</Text>
		</GlassBox>
	);
}

/** The onboarding football with a breathing mint glow behind it; it rolls each time a pick is made. */
export function GlowingBall({ size, picks, progress }: { size: number; picks: number; progress: number }) {
	const reduceMotion = useReducedMotion();
	const breath = useSharedValue(0);
	useEffect(() => {
		breath.set(reduceMotion ? 0.5 : withRepeat(withTiming(1, { duration: 2600 }), -1, true));
	}, [breath, reduceMotion]);
	const box = size * 1.9;
	// The glow draws in a canvas three times the ball's size, centred on it, so the blur fades out
	// fully instead of being cut off square at the canvas edge.
	const canvas = size * 3.2;
	const c = canvas / 2;
	const glow = useDerivedValue(() => (0.22 + 0.33 * progress) * (0.75 + 0.25 * breath.get()));
	const halo = useDerivedValue(() => size * (0.58 + 0.06 * breath.get()));
	return (
		<View style={{ width: box, height: box }} className="items-center justify-center">
			<Canvas
				style={{ position: 'absolute', width: canvas, height: canvas, left: (box - canvas) / 2, top: (box - canvas) / 2 }}
				pointerEvents="none"
			>
				<Circle cx={c} cy={c} r={halo} color={brand.mint} opacity={glow}>
					<BlurMask blur={size * 0.28} style="normal" />
				</Circle>
			</Canvas>
			<Football step={picks} size={size} reduceMotion={reduceMotion} />
		</View>
	);
}

/** One glowing segment per open match, mint once predicted. */
export function MatchSegments({ open, pick }: { open: MatchFixture[]; pick: (id: string) => Prediction | null }) {
	return (
		<View className="flex-row gap-1.5">
			{open.map((f) => {
				const done = !!pick(f.id);
				return (
					<View
						key={f.id}
						className="h-2 flex-1 rounded-full"
						style={
							done
								? { backgroundColor: brand.mint, shadowColor: brand.mint, shadowOpacity: 0.9, shadowRadius: 7, shadowOffset: { width: 0, height: 0 } }
								: { backgroundColor: 'rgba(255,255,255,0.14)' }
						}
					/>
				);
			})}
		</View>
	);
}

/**
 * The glossy dark-green slab Home's cards sit in, optionally with a faint half pitch drawn on it.
 * It stays dark green in light mode too (a floodlit pitch on a bright page), so what's inside is
 * drawn in the dark theme.
 */
export function Slab({ children, pitch = false }: { children: React.ReactNode; pitch?: boolean }) {
	const line = 'rgba(255,255,255,0.07)';
	return (
		<ScopedTheme theme="dark">
			<View style={{ borderRadius: 28, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS_RIM.dark }}>
				<LinearGradient colors={['#1C3E30', '#0E2019', '#07130E']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
				{/* Floodlight: a soft mint wash from the top centre. */}
				<LinearGradient colors={['#31FF9A26', '#31FF9A00']} locations={[0, 0.7]} style={StyleSheet.absoluteFill} />
				{pitch ? (
					<>
						<View style={{ position: 'absolute', left: 14, top: 14, bottom: 14, width: 1.5, backgroundColor: line }} />
						<View style={{ position: 'absolute', left: 14 - 70, top: '50%', width: 140, height: 140, marginTop: -70, borderRadius: 70, borderWidth: 1.5, borderColor: line }} />
					</>
				) : null}
				<LinearGradient
					colors={['#FFFFFF00', '#FFFFFF55', '#FFFFFF00']}
					start={{ x: 0, y: 0 }}
					end={{ x: 1, y: 0 }}
					style={{ position: 'absolute', top: 0, left: 30, right: 30, height: 1 }}
				/>
				{children}
			</View>
		</ScopedTheme>
	);
}

export function LockPill({ at }: { at: Date | null }) {
	if (!at) return null;
	return (
		<View className="rounded-full px-3 py-1.5" style={{ backgroundColor: brand.mint }}>
			<Text className="font-body-semibold text-[13px]" style={{ color: brand.mintInk }}>
				{format(at, 'EEE h:mm a')}
			</Text>
		</View>
	);
}

export function KickoffCardHero({ week, open, predicted, nextLock, pick, showTip = true }: KickoffProps & { showTip?: boolean }) {
	const now = useNow(1000);
	const { d, h, m, s } = parts(nextLock, now);
	const left = open.length - predicted;
	return (
		<View className="gap-3 pt-2">
			<Slab pitch>
				<View className="gap-4 px-5 pt-4 pb-5">
					<View className="flex-row items-center">
						<View style={{ marginLeft: -26, marginVertical: -22 }}>
							<GlowingBall size={78} picks={predicted} progress={open.length ? predicted / open.length : 0} />
						</View>
						<View className="flex-1 items-end gap-2">
							<Eyebrow mint>{week ? `Gameweek ${week}` : 'This week'}</Eyebrow>
							<Text className="font-body-semibold text-[12px] tracking-[1px] text-white/60 uppercase">Locks in</Text>
							<Rolling text={d > 0 ? `${d}d ${pad(h)}h` : `${pad(h)}:${pad(m)}:${pad(s)}`} size={40} weight="700" family="System" charWidth={0.6} />
							<LockPill at={nextLock} />
						</View>
					</View>
					<View className="gap-2">
						<MatchSegments open={open} pick={pick} />
						<View className="flex-row justify-between">
							<Text className="font-body-semibold text-[13px] text-white" style={{ fontVariant: ['tabular-nums'] }}>
								{predicted} of {open.length} predicted
							</Text>
							{left === 0 ? (
								<Text className="text-[13px] text-white/60">You’re set</Text>
							) : (
								<Pressable
									accessibilityRole="link"
									hitSlop={10}
									onPress={() => {
										haptics.tap();
										router.push('/predict');
									}}
									className="flex-row items-center gap-0.5 active:opacity-60"
								>
									<Text className="font-body-semibold text-mint text-[13px]">Predict {left} more</Text>
									<ChevronRight size={14} color={brand.mint} strokeWidth={2.5} />
								</Pressable>
							)}
						</View>
					</View>
				</View>
			</Slab>
			{showTip ? <GoodToKnow open={open} /> : null}
		</View>
	);
}
