/**
 * Ambient background for the main tabs: the welcome backdrop's family, turned down for screens
 * people actually read. A tinted haze at the top with slow drifting mist, a faint angled light
 * from the upper left and fine grain, settling into the plain ground colour below. Replaces the
 * flat linear gradient (which banded). Light mode: a near-white ground with two soft glows
 * (mint upper left, cool sky upper right), never a coloured wash.
 *
 * Cheap on purpose: one small Skia runtime shader, time only advances while the tab is focused
 * (native tabs keep every screen mounted), and it freezes under Reduce Motion.
 */
import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { brand } from '@/lib/theme';

const source = Skia.RuntimeEffect.Make(`
uniform float2 iResolution;
uniform float iTime;
uniform float uLight;

float hash(float2 p) {
	float3 p3 = fract(float3(p.x, p.y, p.x) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}
float noise(float2 p) {
	float2 i = floor(p);
	float2 f = fract(p);
	float2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + float2(1.0, 0.0)), u.x), mix(hash(i + float2(0.0, 1.0)), hash(i + float2(1.0, 1.0)), u.x), u.y);
}
float fbm(float2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
	return v;
}

half4 main(float2 fragCoord) {
	float2 uv = fragCoord / iResolution;
	float aspect = iResolution.x / iResolution.y;
	float2 p = float2(uv.x * aspect, uv.y);
	float t = iTime;

	float mist = fbm(p * float2(1.6, 1.3) + float2(t * 0.02, -t * 0.014));
	float grain = hash(floor(fragCoord * 3.0) + floor(t * 12.0) * float2(17.0, 31.0)) - 0.5;
	float3 col;

	if (uLight > 0.5) {
		// Light: near-white ground with two soft glows (mint upper left, a cooler sky upper right)
		// rather than a wash, so cards and type sit on something clean.
		float3 ground = float3(0.957, 0.961, 0.969);
		float3 mint = float3(0.79, 0.95, 0.87);
		float3 sky = float3(0.86, 0.91, 0.99);
		float2 c1 = float2((0.12 + 0.05 * sin(t * 0.16)) * aspect, -0.02 + 0.03 * cos(t * 0.13));
		float2 c2 = float2((0.98 + 0.04 * cos(t * 0.14)) * aspect, 0.10 + 0.03 * sin(t * 0.18));
		// Radii are in aspect space, where the screen is only ~0.46 wide: keep the glows small.
		float w1 = exp(-pow(distance(p, c1) / 0.34, 2.0)) * (0.8 + 0.35 * mist);
		float w2 = exp(-pow(distance(p, c2) / 0.26, 2.0)) * (0.75 + 0.3 * mist);
		col = mix(ground, mint, clamp(w1 * 0.7, 0.0, 1.0));
		col = mix(col, sky, clamp(w2 * 0.45, 0.0, 1.0));
		col += grain * 0.012 * (w1 + w2);
	} else {
		// Dark: deep green haze into ink, with a faint angled light from the upper left.
		float3 ground = float3(0.027, 0.035, 0.043);
		float3 haze = float3(0.07, 0.22, 0.17);
		float fall = 1.0 - smoothstep(0.0, 0.58 + 0.04 * mist, uv.y);
		col = mix(ground, haze, fall * (0.72 + 0.38 * mist));

		float2 dir = normalize(float2(0.45, 1.0));
		float2 rel = p - float2(0.05 * aspect + 0.03 * sin(t * 0.17), -0.15);
		float along = dot(rel, dir);
		float across = dot(rel, float2(dir.y, -dir.x));
		float beam = exp(-pow(across / (0.22 + 0.45 * along), 2.0) * 2.0) * (1.0 - smoothstep(0.1, 0.75, along));
		beam *= 0.6 + 0.6 * mist;
		col = mix(col, float3(0.45, 1.0, 0.78), beam * 0.10);
		col += grain * 0.028 * (0.4 + 0.6 * fall);
	}

	return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}
`);

if (__DEV__ && !source) console.warn('AppBackdrop shader failed to compile; falling back to a flat colour.');

export function AppBackdrop() {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const focused = useIsFocused();
	const reduceMotion = useReducedMotion();
	const [size, setSize] = useState({ width: 1, height: 1 });
	// Seconds of ambient time. Starts mid-drift so the first frame isn't the noise origin.
	const time = useSharedValue(8);

	const ticker = useFrameCallback((frame) => {
		'worklet';
		time.set(time.get() + (frame.timeSincePreviousFrame ?? 16) / 1000);
	}, false);

	useEffect(() => {
		ticker.setActive(focused && !reduceMotion);
	}, [focused, reduceMotion, ticker]);

	const uniforms = useDerivedValue(() => ({
		iResolution: [size.width, size.height],
		iTime: time.get(),
		uLight: light ? 1 : 0,
	}));

	return (
		<View
			pointerEvents="none"
			style={[StyleSheet.absoluteFill, { backgroundColor: light ? brand.light : brand.ink }]}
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
