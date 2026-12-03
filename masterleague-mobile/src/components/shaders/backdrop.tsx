/**
 * Welcome backdrop as one small Skia runtime shader (Metal on iOS, works in Expo Go), after the
 * user's banking reference in Master League green:
 *  - a soft beam of misty light coming in at an angle from the upper left, with crisp but faint
 *    god-ray shafts inside it that fade along their length and catch the mist, drifting slowly
 *  - deep green into black, with a tall, soft green wash evenly lifting the lower half
 *  - visible film grain and a crisp grid low down
 * Light mode is the same pitch by day, built from the same light: a mint sky into near-white, a
 * warm sunbeam with bright rays, mint mist, a green-tinted grid and edges, and a mint wash.
 * Motion is slow and subtle; it freezes under Reduce Motion.
 */
import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';

const source = Skia.RuntimeEffect.Make(`
uniform float2 iResolution;
uniform float iTime;
uniform float uLight;
uniform float uGold;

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

	// ---- The light, shared by both modes ----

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

	// Angled shafts within it: crisp edges, faded along their length and lit by the mist.
	float fanned = across / (0.55 + along * 0.55);
	float s1 = smoothstep(0.45, 0.65, noise(float2(fanned * 11.0 + time * 0.03, 0.5)));
	float s2 = smoothstep(0.52, 0.68, noise(float2(fanned * 23.0 - time * 0.022, 4.1)));
	float s3 = smoothstep(0.58, 0.70, noise(float2(fanned * 41.0 + time * 0.015, 9.7)));
	float shafts = s1 * 0.55 + s2 * 0.35 + s3 * 0.2;
	shafts *= smoothstep(0.0, 0.18, along) * (1.0 - smoothstep(0.3, 1.0, along));
	shafts *= exp(-pow(across / (width * 1.6), 2.0));
	shafts *= 0.35 + 0.9 * mist;

	// Crisp one-pixel grid, clearer lower down.
	float2 cell = abs(fract(fragCoord / 18.0 - 0.5) - 0.5) * 18.0;
	float line = (1.0 - smoothstep(0.2, 0.55, min(cell.x, cell.y))) * smoothstep(0.28, 0.7, uv.y);

	// Edges, for a vignette that makes the centre read brightest.
	float2 v = (uv - float2(0.5, 0.42)) * float2(1.25, 0.95);
	float edge = smoothstep(0.32, 0.95, length(v) * 1.35);

	// Wide wash: a very tall, soft green glow that evenly lifts the lower half, with no visible
	// stripe. Drawn after the vignette so it stays even from edge to edge; the mist keeps it alive.
	float washY = 0.68 + 0.012 * sin(time * 0.27);
	float wash = exp(-pow((uv.y - washY) / 0.24, 2.0)) * (0.85 + 0.3 * mist);

	// Film grain: per physical pixel, refreshed at a gentle 12 fps.
	float frame = floor(time * 12.0);
	float grain = hash(floor(fragCoord * 3.0) + frame * float2(17.0, 31.0)) - 0.5;

	float3 col;
	if (uLight > 0.5) {
		// ---- Day: the same pitch in sunlight ----
		// Mint sky at the top into near-white, soft mint clouds of mist, a warm white sunbeam that
		// brightens, bright rays, a green-tinted grid and edges (never grey), and the mint wash.
		// Gold (the Hall of Fame) swaps the mint for a warm honey light.
		col = mix(mix(float3(0.70, 0.87, 0.79), float3(0.93, 0.84, 0.62), uGold), mix(float3(0.885, 0.94, 0.915), float3(0.96, 0.93, 0.87), uGold), smoothstep(0.0, 0.6, uv.y));
		col = mix(col, mix(float3(0.95, 0.965, 0.958), float3(0.97, 0.955, 0.93), uGold), smoothstep(0.66, 1.0, uv.y));
		col = mix(col, col * mix(float3(0.93, 0.99, 0.96), float3(0.99, 0.96, 0.9), uGold), (mist - 0.45) * 0.6);
		col = screen(col, float3(1.0, 1.0, 0.94) * beam * 0.75);
		col += float3(1.0, 1.0, 0.95) * shafts * 0.16;
		col -= line * mix(float3(0.045, 0.022, 0.035), float3(0.03, 0.035, 0.06), uGold);
		col = mix(col, col * mix(float3(0.84, 0.93, 0.89), float3(0.94, 0.88, 0.79), uGold), edge * 0.6);
		col = mix(col, mix(float3(0.60, 0.91, 0.76), float3(0.97, 0.80, 0.48), uGold), clamp(wash * 0.5, 0.0, 1.0));
		col += grain * 0.03;
	} else {
		// ---- Night: deep green at the top, darker through the middle, black at the bottom ----
		// Gold (the Hall of Fame): deep amber at the top, a honey beam and a gold wash.
		col = mix(mix(float3(0.12, 0.36, 0.29), float3(0.36, 0.25, 0.07), uGold), mix(float3(0.035, 0.13, 0.105), float3(0.12, 0.08, 0.025), uGold), smoothstep(0.0, 0.6, uv.y));
		col = mix(col, mix(float3(0.002, 0.008, 0.008), float3(0.008, 0.006, 0.002), uGold), smoothstep(0.66, 1.0, uv.y));
		col = screen(col, mix(float3(0.62, 1.0, 0.86), float3(1.0, 0.8, 0.45), uGold) * beam * 0.6);
		col += mix(float3(0.55, 0.95, 0.80), float3(1.0, 0.85, 0.55), uGold) * shafts * 0.045;
		col += line * 0.06;
		col *= 1.0 - 0.55 * edge;
		col = screen(col, mix(float3(0.04, 0.92, 0.56), float3(0.95, 0.64, 0.1), uGold) * wash * 0.3);
		col += grain * (0.065 + 0.02 * beam);
	}

	return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}
`);

/** The light scene's overall colour, behind the shader and screen transitions. */
export const LIGHT_BASE = '#E2F0E9';

/**
 * One clock for every backdrop: each new one starts where a running one would be by now, so when a
 * screen hands over to another (onboarding's finale to Home) the light carries on instead of jumping.
 */
const CLOCK_START = Date.now();
/** The scene's drift, in seconds, as of now. Starts mid-drift so the first frame isn't the noise origin. */
const clockNow = () => 6 + (Date.now() - CLOCK_START) / 1000;

/** The scene's flat colour behind the shader, per mode and tone. */
const BASE = {
	mint: { dark: '#0A2019', light: LIGHT_BASE },
	gold: { dark: '#1E1606', light: '#F1E8D6' },
} as const;

export type BackdropTone = keyof typeof BASE;

/**
 * `live` pauses the drift without changing the picture: the main tabs stay mounted behind each
 * other, so each one only animates while it's the visible screen. `light` draws the daytime
 * version for light mode (onboarding and the paywall always use the dark one). `tone` swaps the
 * mint light for gold (the Hall of Fame).
 */
export function Backdrop({
	live = true,
	light = false,
	tone = 'mint',
}: {
	live?: boolean;
	light?: boolean;
	tone?: BackdropTone;
}) {
	const reduceMotion = useReducedMotion();
	// The canvas's own size, from layout. Not Skia's `onSize`: that calls measure() every frame,
	// and the tabs' backdrops stay mounted while hidden, where it fails and warns each frame.
	// It starts at the screen's size: the scene
	// is full screen, and a first frame drawn at a placeholder size would paint it all in the
	// bottom colour (the "no glow" page) until something redrew it.
	const window = useWindowDimensions();
	const size = useSharedValue({ width: window.width, height: window.height });
	// Seconds of drift, on the shared clock.
	const time = useSharedValue(clockNow);
	const ticker = useFrameCallback((frame) => {
		'worklet';
		time.set(time.get() + (frame.timeSincePreviousFrame ?? 16) / 1000);
	}, false);
	useEffect(() => {
		ticker.setActive(live && !reduceMotion);
	}, [live, reduceMotion, ticker]);
	const uniforms = useDerivedValue(() => ({
		iResolution: [Math.max(1, size.get().width), Math.max(1, size.get().height)],
		iTime: time.get(),
		uLight: light ? 1 : 0,
		uGold: tone === 'gold' ? 1 : 0,
	}));

	return (
		<View
			style={[StyleSheet.absoluteFill, { backgroundColor: BASE[tone][light ? 'light' : 'dark'] }]}
			pointerEvents="none"
			onLayout={(e) => {
				const { width, height } = e.nativeEvent.layout;
				if (width > 0 && height > 0) size.set({ width, height });
			}}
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
