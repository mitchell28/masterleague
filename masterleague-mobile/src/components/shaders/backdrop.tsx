/**
 * Welcome backdrop as one small Skia runtime shader (Metal on iOS, works in Expo Go), after the
 * user's banking reference in Master League green:
 *  - a soft beam of misty light coming in at an angle from the upper left, with crisp but faint
 *    god-ray shafts inside it that fade along their length and catch the mist, drifting slowly
 *  - a luminous green band behind the headline (where the reference has violet)
 *  - deep green into black at the bottom, visible film grain and a crisp grid low down
 * Motion is slow and subtle; it freezes under Reduce Motion.
 */
import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';

const source = Skia.RuntimeEffect.Make(`
uniform float2 iResolution;
uniform float iTime;

// Precision-safe hash (no large sin arguments), so grain stays random across the whole screen.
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
	for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
	return v;
}
float3 screen(float3 a, float3 b) { return 1.0 - (1.0 - a) * (1.0 - b); }

half4 main(float2 fragCoord) {
	float2 uv = fragCoord / iResolution; // y = 0 at the top
	float aspect = iResolution.x / iResolution.y;
	float time = iTime;
	float2 p = float2(uv.x * aspect, uv.y);

	// Base: deep green at the top, darker through the middle, black at the bottom.
	float3 top = float3(0.12, 0.36, 0.29);
	float3 mid = float3(0.035, 0.13, 0.105);
	float3 low = float3(0.002, 0.008, 0.008);
	float3 col = mix(top, mid, smoothstep(0.0, 0.6, uv.y));
	col = mix(col, low, smoothstep(0.66, 1.0, uv.y));

	// Mist: slow low-frequency noise that the light catches.
	float mist = fbm(p * float2(1.4, 1.2) + float2(time * 0.018, -time * 0.012));

	// Light comes in at an angle from the upper left (like a high window), heading down-right.
	float2 dir = normalize(float2(0.42, 1.0));
	float2 perp = float2(dir.y, -dir.x);
	float2 origin = float2(0.12 * aspect + 0.03 * sin(time * 0.19), -0.12);
	float2 rel = p - origin;
	float along = dot(rel, dir);
	float across = dot(rel, perp);

	// Soft angled beam.
	float width = 0.24 + 0.5 * along;
	float beam = exp(-pow(across / width, 2.0) * 2.0) * smoothstep(-0.05, 0.12, along) * (1.0 - smoothstep(0.25, 0.95, along));
	beam *= (0.82 + 0.18 * sin(time * 0.33)) * (0.6 + 0.8 * mist);
	col = screen(col, float3(0.62, 1.0, 0.86) * beam * 0.6);

	// Angled shafts within it: crisp edges, but faint, faded along their length and lit by the mist.
	float fanned = across / (0.55 + along * 0.55);
	float s1 = smoothstep(0.45, 0.65, noise(float2(fanned * 11.0 + time * 0.03, 0.5)));
	float s2 = smoothstep(0.52, 0.68, noise(float2(fanned * 23.0 - time * 0.022, 4.1)));
	float s3 = smoothstep(0.58, 0.70, noise(float2(fanned * 41.0 + time * 0.015, 9.7)));
	float shafts = s1 * 0.55 + s2 * 0.35 + s3 * 0.2;
	shafts *= smoothstep(0.0, 0.18, along) * (1.0 - smoothstep(0.3, 1.0, along));
	shafts *= exp(-pow(across / (width * 1.6), 2.0));
	shafts *= 0.35 + 0.9 * mist;
	col += float3(0.55, 0.95, 0.80) * shafts * 0.045;

	// Luminous band behind the headline, drifting slightly.
	float bandY = 0.70 + 0.012 * sin(time * 0.27);
	float band = exp(-pow((uv.y - bandY) / 0.095, 2.0)) * (0.75 + 0.25 * sin(uv.x * 3.0 + time * 0.25));
	col = screen(col, float3(0.04, 0.92, 0.56) * band * 0.65);

	// Crisp one-pixel grid, clearer lower down.
	float2 cell = abs(fract(fragCoord / 18.0 - 0.5) - 0.5) * 18.0;
	float line = 1.0 - smoothstep(0.2, 0.55, min(cell.x, cell.y));
	col += line * 0.06 * smoothstep(0.28, 0.7, uv.y);

	// Darker green-black around all the edges so the centre content stands out.
	float2 v = (uv - float2(0.5, 0.42)) * float2(1.25, 0.95);
	col *= 1.0 - 0.55 * smoothstep(0.32, 0.95, length(v) * 1.35);

	// Film grain: per physical pixel, refreshed at a gentle 12 fps, slightly stronger in the light.
	float frame = floor(time * 12.0);
	float grain = hash(floor(fragCoord * 3.0) + frame * float2(17.0, 31.0)) - 0.5;
	col += grain * (0.065 + 0.02 * beam);

	return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}
`);

/**
 * `live` pauses the drift without changing the picture: the main tabs stay mounted behind each
 * other, so each one only animates while it's the visible screen.
 */
export function Backdrop({ live = true }: { live?: boolean }) {
	const reduceMotion = useReducedMotion();
	const [size, setSize] = useState({ width: 1, height: 1 });
	// Seconds of drift. Starts mid-drift so the first frame isn't the noise origin.
	const time = useSharedValue(6);
	const ticker = useFrameCallback((frame) => {
		'worklet';
		time.set(time.get() + (frame.timeSincePreviousFrame ?? 16) / 1000);
	}, false);
	useEffect(() => {
		ticker.setActive(live && !reduceMotion);
	}, [live, reduceMotion, ticker]);
	const uniforms = useDerivedValue(() => ({
		iResolution: [size.width, size.height],
		iTime: time.get(),
	}));

	return (
		<View
			style={[StyleSheet.absoluteFill, { backgroundColor: '#0A2019' }]}
			pointerEvents="none"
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
