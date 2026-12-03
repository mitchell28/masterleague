/**
 * Home's hero while matches are open: the Kick-off card. A glass slab with a
 * faint half pitch, the onboarding football glowing on the left (the glow breathes and brightens as
 * the gameweek fills; the ball rolls each time a pick is made), the countdown to the next deadline
 * on the right with the lock time under it, one glowing segment per match, and a 'good to know'
 * strip along the foot of the same card (a 2X/3X match if there is one, otherwise how scoring works).
 */
import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import { format } from 'date-fns';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ChevronRight, Lightbulb } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { ScopedTheme, useUniwind } from 'uniwind';

import { Glass, GLASS_RIM } from '@/components/glass';
import { Eyebrow, parts, useNow } from '@/components/home/hero-kit';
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

const MULTIPLIER_BADGE = {
	2: { colors: ['#B76BFF', '#8B3DF0'] as const, ink: '#FFFFFF', word: 'double' },
	3: { colors: ['#FFD84D', '#F59E0B'] as const, ink: '#1A1200', word: 'triple' },
} as const;

/**
 * One useful fact for this gameweek, as the card's footer: a 2X/3X match if there is one (with a
 * purple or gold badge, like the match card's points tab), otherwise how scoring works.
 */
function TipStrip({ open }: { open: MatchFixture[] }) {
	const doubled = open.find((f) => f.pointsMultiplier > 1);
	const badge = doubled ? MULTIPLIER_BADGE[doubled.pointsMultiplier as 2 | 3] : null;
	return (
		<View className="flex-row items-center gap-3 px-5 py-3.5" style={{ backgroundColor: 'rgba(0,0,0,0.16)', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.12)' }}>
			{doubled && badge ? (
				<LinearGradient colors={badge.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.badge}>
					<Text className="font-body-bold text-[13px]" style={{ color: badge.ink }}>
						{doubled.pointsMultiplier}×
					</Text>
				</LinearGradient>
			) : (
				<View style={[styles.badge, { backgroundColor: 'rgba(49,255,154,0.16)' }]}>
					<Lightbulb size={15} color={brand.mint} strokeWidth={2.25} />
				</View>
			)}
			<Text className="flex-1 text-[14px] leading-[19px] text-white/70">
				{doubled && badge ? (
					<>
						<Text className="font-body-semibold text-[14px] text-white">
							{doubled.home.name} v {doubled.away.name}
						</Text>{' '}
						is worth {badge.word} points this week.
					</>
				) : (
					<>
						<Text className="font-body-semibold text-[14px] text-white">Exact score 3 points,</Text> the right result 1.
					</>
				)}
			</Text>
		</View>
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
 * The glass slab Home's hero cards sit in, the same material as the app's other cards with a soft
 * mint floodlight from the top, optionally with a faint half pitch drawn behind the main content (not
 * the footer, which sits below it on plain glass). What's inside is
 * drawn in the dark theme, so in light mode the glass is dark and tinted pitch green to keep the
 * white type readable.
 */
export function Slab({ children, footer, pitch = false }: { children: React.ReactNode; footer?: React.ReactNode; pitch?: boolean }) {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const line = 'rgba(255,255,255,0.07)';
	return (
		<ScopedTheme theme="dark">
			<View style={{ borderRadius: 28, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS_RIM.dark }}>
				<Glass radius={28} scheme="dark" />
				{light ? <LinearGradient colors={['#2A5C46E6', '#1C3E30F2']} style={StyleSheet.absoluteFill} /> : null}
				{/* Floodlight: a soft mint wash from the top. */}
				<LinearGradient colors={['#31FF9A1F', '#31FF9A00']} locations={[0, 0.6]} style={StyleSheet.absoluteFill} />
				<LinearGradient
					colors={['#FFFFFF00', '#FFFFFF55', '#FFFFFF00']}
					start={{ x: 0, y: 0 }}
					end={{ x: 1, y: 0 }}
					style={{ position: 'absolute', top: 0, left: 30, right: 30, height: 1 }}
				/>
				{pitch ? (
					<View>
						<View style={{ position: 'absolute', left: 14, top: 14, bottom: 14, width: 1.5, backgroundColor: line }} />
						<View style={{ position: 'absolute', left: 14 - 70, top: '50%', width: 140, height: 140, marginTop: -70, borderRadius: 70, borderWidth: 1.5, borderColor: line }} />
						{children}
					</View>
				) : (
					children
				)}
				{footer}
			</View>
		</ScopedTheme>
	);
}

export function KickoffCardHero({ week, open, predicted, nextLock, pick }: KickoffProps) {
	const now = useNow(1000);
	const { d, h, m, s } = parts(nextLock, now);
	const left = open.length - predicted;
	return (
		<View className="pt-2">
			<Slab pitch footer={<TipStrip open={open} />}>
				<View className="gap-5 px-5 pt-5 pb-4">
					<View className="flex-row items-center">
						<View style={{ marginLeft: -26, marginVertical: -22 }}>
							<GlowingBall size={78} picks={predicted} progress={open.length ? predicted / open.length : 0} />
						</View>
						<View className="flex-1 items-end gap-1">
							<Eyebrow mint>{week ? `Gameweek ${week} locks in` : 'Locks in'}</Eyebrow>
							<Rolling text={d > 0 ? `${d}d ${pad(h)}h` : `${pad(h)}:${pad(m)}:${pad(s)}`} size={44} weight="700" family="System" charWidth={0.6} />
							{nextLock ? (
								<Text className="text-[13px] text-white/60">
									Closes <Text className="font-body-semibold text-[13px] text-white">{format(nextLock, 'EEE h:mm a')}</Text>
								</Text>
							) : null}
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
		</View>
	);
}

const styles = StyleSheet.create({
	badge: { width: 34, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
