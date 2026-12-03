/**
 * The holographic foil on the reigning champion's card, as one small Skia shader cut to the card's
 * face. Pastel rainbow bands run diagonally across the gold over fine foil lines; a brighter band
 * shows where the light catches it, and a scatter of tiny glints twinkles. Tilting the card (the
 * `across` / `down` of a finger, -1 to 1) slides the colours and the bright band, so it plays like a
 * real holo card. It drifts slowly on its own, and holds still under Reduce Motion.
 */
import { Canvas, Fill, Group, Shader, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';

const source = Skia.RuntimeEffect.Make(`
uniform float2 iResolution;
uniform float2 uTilt;
uniform float uTime;

float hash(float2 p) {
	float3 p3 = fract(float3(p.x, p.y, p.x) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

// A smooth rainbow: hue 0..1 to RGB.
float3 hue(float h) {
	return clamp(abs(fract(h + float3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
}

half4 main(float2 fragCoord) {
	float2 uv = fragCoord / iResolution;
	float aspect = iResolution.x / iResolution.y;
	float2 p = float2(uv.x * aspect, uv.y);
	float drift = sin(uTime * 0.35) * 0.12;

	// Position along the diagonal the light travels.
	float d = dot(p, normalize(float2(1.0, 0.7)));

	// Rainbow bands, washed towards white so they sit on the gold as a pastel sheen.
	float h = d * 1.35 + uTilt.x * 0.45 + uTilt.y * 0.25 + drift;
	float3 rainbow = mix(float3(1.0), hue(h), 0.7);

	// Where the foil catches the light: a soft band that follows the tilt.
	float centre = 0.62 + uTilt.x * 0.5 + uTilt.y * 0.2 + drift * 1.6;
	float off = d - centre;
	float band = exp(-off * off * 7.0);

	// Fine diagonal foil lines, a few points apart, so the colour reads as printed foil.
	float lines = 0.55 + 0.45 * sin((fragCoord.x * 0.55 - fragCoord.y) * 1.25);

	float a = (0.07 + 0.30 * band) * lines;

	// Glints: rare cells that flash as the angle changes.
	float2 cell = floor(fragCoord / 2.5);
	float r = hash(cell);
	float glint = smoothstep(0.988, 1.0, r);
	glint *= 0.5 + 0.5 * sin(r * 80.0 + uTilt.x * 9.0 + uTilt.y * 7.0 + uTime * 1.3);
	glint *= 0.35 + 0.9 * band;

	float3 col = mix(rainbow, float3(1.0), clamp(glint * 1.5, 0.0, 1.0));
	a = clamp(a + glint * 0.85, 0.0, 1.0);
	return half4(half3(col * a), half(a));
}
`)!;

type Props = {
	width: number;
	height: number;
	/** The card face's outline, as [x, y] points. */
	shape: [number, number][];
	/** Where a finger is on the card, -1 to 1 across and down (0 when nobody's touching it). */
	across?: SharedValue<number>;
	down?: SharedValue<number>;
};

export function HoloFoil({ width, height, shape, across, down }: Props) {
	const reduceMotion = useReducedMotion();
	const time = useSharedValue(0);
	useFrameCallback((frame) => {
		time.set(frame.timeSinceFirstFrame / 1000);
	}, !reduceMotion);

	const clip = useMemo(
		() =>
			Skia.Path.Polygon(
				shape.map(([x, y]) => ({ x, y })),
				true
			),
		[shape]
	);

	const uniforms = useDerivedValue(() => ({
		iResolution: [width, height],
		uTilt: [across?.get() ?? 0, down?.get() ?? 0],
		uTime: time.get(),
	}));

	return (
		<Canvas style={[StyleSheet.absoluteFill, { width, height }]} pointerEvents="none">
			<Group clip={clip}>
				<Fill>
					<Shader source={source} uniforms={uniforms} />
				</Fill>
			</Group>
		</Canvas>
	);
}
