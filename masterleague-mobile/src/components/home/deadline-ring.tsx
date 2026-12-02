/**
 * Opal's hero ring ("1h 23m, less than usual"): one big figure inside a lit arc. Here the time until
 * the gameweek locks sits in the middle and the arc fills as you predict fixtures.
 *
 * Drawn in Skia: a faint track with 60 minute ticks (a stopwatch face), a mint sweep-gradient arc
 * with a soft glow, and a bright head dot leading it, the same language as the onboarding progress
 * bar. The arc draws in with the app's calm ease. At zero only the ticks and track show (no stub).
 */
import { BlurMask, Canvas, Circle, Group, Path, Skia, SweepGradient, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { Text } from '@/components/ui/text';
import { EASE } from '@/lib/motion';
import { brand } from '@/lib/theme';

type Props = { size?: number; progress: number; value: string; label: string; caption: string };

const STROKE = 12;

export function DeadlineRing({ size = 250, progress, value, label, caption }: Props) {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const reduceMotion = useReducedMotion();
	const c = size / 2;
	const r = c - STROKE / 2 - 6; // room for the glow
	const p = useSharedValue(0);

	useEffect(() => {
		const target = Math.max(0, Math.min(1, progress));
		p.set(reduceMotion ? target : withTiming(target, { duration: 1100, easing: EASE }));
	}, [p, progress, reduceMotion]);

	const arc = useMemo(() => {
		return Skia.PathBuilder.Make().addCircle(c, c, r).detach();
	}, [c, r]);

	const ticks = useMemo(() => {
		const path = Skia.PathBuilder.Make();
		const outer = r - STROKE / 2 - 8;
		for (let i = 0; i < 60; i++) {
			const a = (i / 60) * Math.PI * 2;
			const len = i % 5 === 0 ? 7 : 3.5;
			path.moveTo(c + Math.cos(a) * outer, c + Math.sin(a) * outer);
			path.lineTo(c + Math.cos(a) * (outer - len), c + Math.sin(a) * (outer - len));
		}
		return path.detach();
	}, [c, r]);

	const end = useDerivedValue(() => p.get());
	const headX = useDerivedValue(() => c + r * Math.cos(p.get() * Math.PI * 2));
	const headY = useDerivedValue(() => c + r * Math.sin(p.get() * Math.PI * 2));
	const headOpacity = useDerivedValue(() => (p.get() > 0.004 ? 1 : 0));

	const colors = light ? ['#008F4C', '#22C47A', '#008F4C'] : ['#12A866', brand.mint, '#12A866'];

	return (
		<View style={{ width: size, height: size }} className="items-center justify-center">
			<Canvas style={{ position: 'absolute', width: size, height: size }} pointerEvents="none">
				{/* Rotate so 0 is twelve o'clock. */}
				<Group transform={[{ rotate: -Math.PI / 2 }]} origin={vec(c, c)}>
					<Path path={ticks} style="stroke" strokeWidth={1.5} strokeCap="round" color={light ? '#0B1F1724' : '#FFFFFF24'} />
					{/* Light: a pale mint-grey track (not flat grey) so the empty ring still feels on-brand. */}
					<Path path={arc} style="stroke" strokeWidth={STROKE} color={light ? '#00A2560F' : '#FFFFFF12'} />
					<Path path={arc} style="stroke" strokeWidth={STROKE} strokeCap="round" start={0} end={end} opacity={light ? 0.3 : 0.55}>
						<SweepGradient c={vec(c, c)} colors={colors} />
						<BlurMask blur={light ? 8 : 10} style="normal" />
					</Path>
					<Path path={arc} style="stroke" strokeWidth={STROKE} strokeCap="round" start={0} end={end}>
						<SweepGradient c={vec(c, c)} colors={colors} />
					</Path>
					<Circle cx={headX} cy={headY} r={STROKE / 2 - 2} color="#FFFFFF" opacity={headOpacity}>
						{light ? <BlurMask blur={0.6} style="solid" /> : null}
					</Circle>
				</Group>
			</Canvas>
			<Text className="font-body-semibold text-muted-foreground text-[11px] tracking-[0.8px] uppercase">{label}</Text>
			<Text className="font-display-bold text-foreground text-[50px] leading-[58px] tracking-[-1px]" style={{ fontVariant: ['tabular-nums'] }}>
				{value}
			</Text>
			<Text className="font-body-medium text-highlight text-[15px]">{caption}</Text>
		</View>
	);
}
