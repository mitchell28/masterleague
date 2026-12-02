/**
 * The onboarding football: a clean, stylised cartoon ball drawn by one Skia runtime shader (Metal on
 * iOS, works in Expo Go, no 3D engine): flat cel shading with mint-tinted shadows, bold ink seams and
 * outline, a crisp highlight and a soft ground shadow. For each pixel it finds the point on a lit sphere, rotates it, and
 * colours it by which panel of a truncated icosahedron it falls in: 12 dark pentagons around the
 * icosahedron's vertices and 20 white hexagons around the dodecahedron's (weighted by the panels'
 * real sizes).
 *
 * Motion (calm, no bounce): `step` sets how far it has rolled. Forward rolls it right, back rolls
 * it left, easing to a stop; in between it idles with a slow spin. Reduce Motion: no spin, no roll.
 */
import { Canvas, Fill, Shader, Skia, useClock } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { EASE } from '@/lib/motion';

const ROLL_PER_STEP = Math.PI * 0.72;

const source = Skia.RuntimeEffect.Make(`
uniform float2 iResolution;
uniform float3 iRot; // tilt (x), spin (y), roll (z)

const float PHI = 1.6180339;
const float IPHI = 0.6180339;
const float PENT_R = 0.688;
const float HEX_R = 0.866;

float3 rotX(float3 p, float a) { float c = cos(a); float s = sin(a); return float3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
float3 rotY(float3 p, float a) { float c = cos(a); float s = sin(a); return float3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
float3 rotZ(float3 p, float a) { float c = cos(a); float s = sin(a); return float3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }

// st = (nearest weighted distance, second nearest, 1 if the nearest panel is a pentagon).
float3 consider(float3 st, float3 p, float3 c, float r, float isDark) {
	float d = acos(clamp(dot(p, normalize(c)), -1.0, 1.0)) / r;
	if (d < st.x) return float3(d, st.x, isDark);
	if (d < st.y) return float3(st.x, d, st.z);
	return st;
}

half4 main(float2 fragCoord) {
	float2 uv = (fragCoord / iResolution) * 2.0 - 1.0;
	uv.y = -uv.y;
	float radius = 0.80;
	float2 centre = float2(0.0, 0.08);
	float2 s = (uv - centre) / radius;
	float dist = length(s);
	float pxs = (2.0 / iResolution.x) / radius; // one point, in ball units

	// Soft ground shadow beneath the ball.
	float2 g = (uv - float2(0.0, -0.87)) / float2(0.50, 0.085);
	float shadowA = (1.0 - smoothstep(0.35, 1.0, length(g))) * 0.30;
	float4 under = float4(0.0, 0.0, 0.0, shadowA);
	if (dist > 1.0 + pxs) return half4(under);

	float dd = min(dist, 1.0);
	float3 n = float3(s, sqrt(max(0.0, 1.0 - dd * dd)));
	float3 p = rotZ(rotY(rotX(n, iRot.x), iRot.y), iRot.z);

	float3 st = float3(100.0, 100.0, 0.0);
	for (int i = 0; i < 2; i++) {
		float a = i == 0 ? -1.0 : 1.0;
		for (int j = 0; j < 2; j++) {
			float b = j == 0 ? -1.0 : 1.0;
			// Icosahedron vertices: pentagon centres.
			st = consider(st, p, float3(0.0, a, b * PHI), PENT_R, 1.0);
			st = consider(st, p, float3(a, b * PHI, 0.0), PENT_R, 1.0);
			st = consider(st, p, float3(a * PHI, 0.0, b), PENT_R, 1.0);
			// Hexagon centres: this icosahedron's face centres (its dual dodecahedron's vertices).
			st = consider(st, p, float3(0.0, a * PHI, b * IPHI), HEX_R, 0.0);
			st = consider(st, p, float3(a * PHI, b * IPHI, 0.0), HEX_R, 0.0);
			st = consider(st, p, float3(a * IPHI, 0.0, b * PHI), HEX_R, 0.0);
			for (int k = 0; k < 2; k++) {
				float c = k == 0 ? -1.0 : 1.0;
				st = consider(st, p, float3(a, b, c), HEX_R, 0.0);
			}
		}
	}

	// Cel shading: two flat tones with a crisp terminator, mint-tinted shadows (cartoon style).
	float3 L = normalize(float3(-0.45, 0.6, 0.75));
	float lit = smoothstep(0.18, 0.22, dot(n, L));
	float3 whiteLit = float3(1.0, 1.0, 1.0);
	float3 whiteShade = float3(0.80, 0.91, 0.87);
	float3 darkLit = float3(0.13, 0.15, 0.17);
	float3 darkShade = float3(0.07, 0.08, 0.09);
	float3 col = mix(mix(whiteShade, whiteLit, lit), mix(darkShade, darkLit, lit), st.z);

	// Bold ink seams between panels.
	float3 ink = float3(0.055, 0.06, 0.07);
	float seam = 1.0 - smoothstep(0.03, 0.045, st.y - st.x);
	col = mix(col, ink, seam);

	// Crisp cartoon highlight.
	float2 h = (s - float2(-0.36, 0.44)) * float2(1.0, 1.5);
	float highlight = 1.0 - smoothstep(0.15, 0.15 + pxs * 1.5, length(h));
	col = mix(col, whiteLit, highlight * mix(0.9, 0.35, st.z * (1.0 - seam)));

	// Bold outline, anti-aliased on both edges.
	float outlineW = 3.0 * pxs;
	col = mix(col, ink, smoothstep(1.0 - outlineW - pxs, 1.0 - outlineW, dist));
	float alpha = 1.0 - smoothstep(1.0 - pxs, 1.0 + pxs, dist);
	float4 res = float4(col * alpha, alpha) + under * (1.0 - alpha);
	return half4(res);
}
`);

type Props = { step: number; size?: number; reduceMotion?: boolean };

export function Football({ step, size = 88, reduceMotion = false }: Props) {
	const clock = useClock();
	const roll = useSharedValue(step * ROLL_PER_STEP);

	useEffect(() => {
		const target = step * ROLL_PER_STEP;
		roll.set(reduceMotion ? target : withTiming(target, { duration: 900, easing: EASE }));
	}, [step, reduceMotion, roll]);

	const uniforms = useDerivedValue(() => ({
		iResolution: [size, size],
		iRot: [0.35, reduceMotion ? 0.6 : clock.value * 0.0003, -roll.value],
	}));

	if (!source) {
		if (__DEV__) console.warn('Football shader failed to compile; the ball is hidden.');
		return <View style={{ width: size, height: size }} />;
	}
	return (
		// Keyed on size so the canvas is re-created (not left stale) if the size changes.
		<Canvas key={size} style={{ width: size, height: size }} pointerEvents="none">
			<Fill>
				<Shader source={source} uniforms={uniforms} />
			</Fill>
		</Canvas>
	);
}
