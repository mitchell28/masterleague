/**
 * Background for the club picker: a mixed (mesh) gradient built from the picked club's colour, a
 * lighter tint, a deeper shade and a moody near-black blend, as soft blobs that drift slowly, with a
 * touch of film grain. One small Skia runtime shader (Metal on iOS, works in Expo Go). When the club
 * changes, the colour eases across (no remount), so swiping feels like the room changes kit.
 * Never drops to pure black at the bottom. Motion freezes under Reduce Motion.
 */
import { Canvas, Fill, Shader, Skia, useClock } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { EASE } from '@/lib/motion';

const source = Skia.RuntimeEffect.Make(`
uniform float2 iResolution;
uniform float iTime;
uniform float3 uColor;

float hash(float2 p) {
	float3 p3 = fract(float3(p.x, p.y, p.x) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

half4 main(float2 fragCoord) {
	float2 uv = fragCoord / iResolution;
	float aspect = iResolution.x / iResolution.y;
	float2 p = float2(uv.x * aspect, uv.y);
	float t = iTime * 0.12;

	float3 club = uColor;
	// Cap brightness so white text keeps its contrast even on yellow or sky-blue clubs.
	float lum = dot(club, float3(0.2126, 0.7152, 0.0722));
	if (lum > 0.28) club *= 0.28 / lum;
	float3 light = mix(club, float3(1.0), 0.22);
	float3 deep = club * 0.45;
	float3 moody = mix(club, float3(0.03, 0.045, 0.05), 0.7);
	float3 base = mix(club * 0.18, float3(0.025, 0.03, 0.035), 0.5);

	// Drifting blob centres (in aspect-corrected space).
	float2 c1 = float2((0.22 + 0.08 * sin(t * 1.1)) * aspect, 0.10 + 0.05 * cos(t * 0.9));
	float2 c2 = float2((0.85 + 0.06 * cos(t * 0.8)) * aspect, 0.30 + 0.06 * sin(t * 1.2));
	float2 c3 = float2((0.40 + 0.10 * sin(t * 0.7 + 1.7)) * aspect, 0.62 + 0.05 * cos(t * 1.05));
	float2 c4 = float2((0.75 + 0.07 * cos(t * 0.95 + 0.4)) * aspect, 0.92 + 0.04 * sin(t * 0.8));

	float w1 = exp(-pow(distance(p, c1) / 0.42, 2.0));
	float w2 = exp(-pow(distance(p, c2) / 0.36, 2.0));
	float w3 = exp(-pow(distance(p, c3) / 0.40, 2.0));
	float w4 = exp(-pow(distance(p, c4) / 0.38, 2.0));
	float w0 = 0.18;

	float3 col = (light * w1 + club * w2 + deep * w3 + moody * w4 + base * w0) / (w1 + w2 + w3 + w4 + w0);

	// Gentle fall-off toward the bottom so the footer button reads, but never pure black.
	col *= 1.0 - 0.35 * smoothstep(0.55, 1.0, uv.y);

	// A touch of film grain.
	float grain = hash(floor(fragCoord * 3.0) + floor(iTime * 12.0) * float2(17.0, 31.0)) - 0.5;
	col += grain * 0.035;

	return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}
`);

const hexToRgb = (hex: string): [number, number, number] => {
	const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
	return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export function ClubTint({ colour }: { colour: string | null; id?: string | null }) {
	const reduceMotion = useReducedMotion();
	const clock = useClock();
	const [size, setSize] = useState({ width: 1, height: 1 });
	const [r0, g0, b0] = hexToRgb(colour ?? '#101828');
	const r = useSharedValue(r0);
	const g = useSharedValue(g0);
	const b = useSharedValue(b0);

	useEffect(() => {
		const [nr, ng, nb] = hexToRgb(colour ?? '#101828');
		const ease = { duration: 450, easing: EASE };
		r.set(withTiming(nr, ease));
		g.set(withTiming(ng, ease));
		b.set(withTiming(nb, ease));
	}, [colour, r, g, b]);

	const uniforms = useDerivedValue(() => ({
		iResolution: [size.width, size.height],
		iTime: reduceMotion ? 4 : clock.value / 1000,
		uColor: [r.value, g.value, b.value],
	}));

	return (
		<View
			pointerEvents="none"
			style={StyleSheet.absoluteFill}
			onLayout={(e: LayoutChangeEvent) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
		>
			{source ? (
				<Canvas style={StyleSheet.absoluteFill}>
					<Fill>
						<Shader source={source} uniforms={uniforms} />
					</Fill>
				</Canvas>
			) : null}
		</View>
	);
}
