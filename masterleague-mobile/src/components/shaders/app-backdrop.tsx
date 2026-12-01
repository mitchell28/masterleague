/**
 * Ambient background for the main tabs: the welcome backdrop's family, turned down for screens
 * people actually read. A tinted haze at the top with slow drifting mist, a faint angled light
 * from the upper left and fine grain, settling into the plain ground colour below. Replaces the
 * flat linear gradient (which banded). Light mode: a pale mint haze into iOS grouped grey.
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

	// Dark: deep green haze into ink. Light: pale mint into grouped grey.
	float3 ground = mix(float3(0.027, 0.035, 0.043), float3(0.949, 0.949, 0.969), uLight);
	float3 haze = mix(float3(0.07, 0.22, 0.17), float3(0.80, 0.95, 0.88), uLight);
	float3 lift = mix(float3(0.45, 1.0, 0.78), float3(1.0, 1.0, 1.0), uLight);

	float mist = fbm(p * float2(1.6, 1.3) + float2(t * 0.02, -t * 0.014));

	// Haze lives in the top ~half and drifts gently with the mist.
	float fall = 1.0 - smoothstep(0.0, 0.58 + 0.04 * mist, uv.y);
	float3 col = mix(ground, haze, fall * (0.72 + 0.38 * mist));

	// Faint angled light from the upper left, like the welcome screen.
	float2 dir = normalize(float2(0.45, 1.0));
	float2 rel = p - float2(0.05 * aspect + 0.03 * sin(t * 0.17), -0.15);
	float along = dot(rel, dir);
	float across = dot(rel, float2(dir.y, -dir.x));
	float beam = exp(-pow(across / (0.22 + 0.45 * along), 2.0) * 2.0) * (1.0 - smoothstep(0.1, 0.75, along));
	beam *= 0.6 + 0.6 * mist;
	col = mix(col, lift, beam * mix(0.10, 0.22, uLight));

	// Fine grain (subtle), refreshed at a gentle 12 fps.
	float grain = hash(floor(fragCoord * 3.0) + floor(t * 12.0) * float2(17.0, 31.0)) - 0.5;
	col += grain * mix(0.028, 0.018, uLight) * (0.4 + 0.6 * fall);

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
