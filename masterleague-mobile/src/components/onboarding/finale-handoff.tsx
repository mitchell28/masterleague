/**
 * Covers the swap from onboarding's finale to Home. Home's Skia views (its backdrop, the kick-off
 * ball) take a few frames to draw their first picture, so on its own Home opens on the backdrop's
 * flat dark base for a moment. Instead:
 *  - while the finale's ball rolls away (`leaving`), a copy of the onboarding backdrop mounts here
 *    at almost no opacity, so its shader is already drawing when it's needed. It shares the
 *    backdrops' clock, so it's the same picture as the finale's.
 *  - when onboarding completes, it turns opaque in the same render that mounts Home, holds while
 *    Home draws, then dissolves to reveal it.
 * Only the finale warms it up; other ways into Home (signing back in) go straight there.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';

import { Backdrop } from '@/components/shaders/backdrop';
import { useOnboardingFx } from '@/stores/onboarding';

/** How long the cover holds over Home while its Skia views draw their first frame. */
const HOLD_MS = 380;
const DISSOLVE_MS = 420;

type Phase = 'off' | 'warm' | 'cover';

export function FinaleHandoff({ inApp }: { inApp: boolean }) {
	const leaving = useOnboardingFx((s) => s.leaving);
	const [phase, setPhase] = useState<Phase>('off');
	if (phase === 'off' && leaving && !inApp) setPhase('warm');
	if (phase === 'warm' && inApp) setPhase('cover');
	if (phase === 'warm' && !leaving && !inApp) setPhase('off');

	useEffect(() => {
		if (phase !== 'cover') return;
		const timer = setTimeout(() => setPhase('off'), HOLD_MS);
		return () => clearTimeout(timer);
	}, [phase]);

	if (phase === 'off') return null;
	return (
		// The dissolve lives on the outer view and the warm-up opacity on the inner one: a layout
		// animation would overwrite an opacity set on its own view.
		<Animated.View pointerEvents="none" exiting={FadeOut.duration(DISSOLVE_MS)} style={StyleSheet.absoluteFill}>
			{/* Not zero while warming: a fully transparent view may be skipped, and the point is to draw. */}
			<View style={[StyleSheet.absoluteFill, { opacity: phase === 'cover' ? 1 : 0.01 }]}>
				<Backdrop />
			</View>
		</Animated.View>
	);
}
