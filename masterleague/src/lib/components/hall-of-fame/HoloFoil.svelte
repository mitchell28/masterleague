<script lang="ts">
	/**
	 * The holographic foil on the reigning champion's card: the app's Skia shader
	 * (masterleague-mobile/src/components/hall-of-fame/holo-foil.tsx) as a small WebGL canvas, cut
	 * to the card's face by its parent. Pastel rainbow bands run diagonally across the gold over fine
	 * foil lines; a brighter band shows where the light catches it, and a scatter of tiny glints
	 * twinkles. Tilting the card (`across` / `down`, -1 to 1) slides the colours and the bright band.
	 * It drifts slowly on its own while on screen, and holds still under reduced motion.
	 */
	let { across = 0, down = 0 }: { across?: number; down?: number } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();

	const FRAG = `
precision mediump float;
uniform vec2 iResolution;
uniform vec2 uTilt;
uniform float uTime;
uniform float uDpr;

float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.x, p.y, p.x) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

vec3 hue(float h) {
	return clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
}

void main() {
	// Points from the top-left, like the app's canvas
	vec2 fragCoord = vec2(gl_FragCoord.x, iResolution.y - gl_FragCoord.y) / uDpr;
	vec2 res = iResolution / uDpr;
	vec2 uv = fragCoord / res;
	float aspect = res.x / res.y;
	vec2 p = vec2(uv.x * aspect, uv.y);
	float drift = sin(uTime * 0.35) * 0.12;

	float d = dot(p, normalize(vec2(1.0, 0.7)));

	float h = d * 1.35 + uTilt.x * 0.45 + uTilt.y * 0.25 + drift;
	vec3 rainbow = mix(vec3(1.0), hue(h), 0.7);

	float centre = 0.62 + uTilt.x * 0.5 + uTilt.y * 0.2 + drift * 1.6;
	float off = d - centre;
	float band = exp(-off * off * 7.0);

	float lines = 0.55 + 0.45 * sin((fragCoord.x * 0.55 - fragCoord.y) * 1.25);

	float a = (0.07 + 0.30 * band) * lines;

	vec2 cell = floor(fragCoord / 2.5);
	float r = hash(cell);
	float glint = smoothstep(0.988, 1.0, r);
	glint *= 0.5 + 0.5 * sin(r * 80.0 + uTilt.x * 9.0 + uTilt.y * 7.0 + uTime * 1.3);
	glint *= 0.35 + 0.9 * band;

	vec3 col = mix(rainbow, vec3(1.0), clamp(glint * 1.5, 0.0, 1.0));
	a = clamp(a + glint * 0.85, 0.0, 1.0);
	gl_FragColor = vec4(col * a, a);
}`;

	const VERT = `attribute vec2 pos; void main() { gl_Position = vec4(pos, 0.0, 1.0); }`;

	// The latest tilt, read by the render loop without restarting it
	let tilt = { x: 0, y: 0 };
	$effect(() => {
		tilt = { x: across, y: down };
		draw?.();
	});

	let draw: (() => void) | undefined;

	$effect(() => {
		const el = canvas;
		if (!el) return;
		const gl = el.getContext('webgl', { premultipliedAlpha: true, antialias: false });
		if (!gl) return;

		const shader = (type: number, src: string) => {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			return s;
		};
		const program = gl.createProgram()!;
		gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
		gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
		gl.useProgram(program);

		const buffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
		const pos = gl.getAttribLocation(program, 'pos');
		gl.enableVertexAttribArray(pos);
		gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

		const u = {
			res: gl.getUniformLocation(program, 'iResolution'),
			tilt: gl.getUniformLocation(program, 'uTilt'),
			time: gl.getUniformLocation(program, 'uTime'),
			dpr: gl.getUniformLocation(program, 'uDpr')
		};

		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		const resize = () => {
			el.width = Math.max(1, Math.round(el.clientWidth * dpr));
			el.height = Math.max(1, Math.round(el.clientHeight * dpr));
			gl.viewport(0, 0, el.width, el.height);
		};
		resize();

		const start = performance.now();
		let time = 0;
		draw = () => {
			gl.uniform2f(u.res, el.width, el.height);
			gl.uniform2f(u.tilt, tilt.x, tilt.y);
			gl.uniform1f(u.time, time);
			gl.uniform1f(u.dpr, dpr);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		};

		// Drifts only while on screen, and not at all under reduced motion
		const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let frame = 0;
		let visible = false;
		const loop = () => {
			time = (performance.now() - start) / 1000;
			draw?.();
			frame = visible && !still ? requestAnimationFrame(loop) : 0;
		};
		const io = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			if (visible && !frame) frame = requestAnimationFrame(loop);
		});
		io.observe(el);
		const ro = new ResizeObserver(() => {
			resize();
			draw?.();
		});
		ro.observe(el);
		draw();

		return () => {
			io.disconnect();
			ro.disconnect();
			cancelAnimationFrame(frame);
			draw = undefined;
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		};
	});
</script>

<canvas bind:this={canvas} class="foil" aria-hidden="true"></canvas>

<style>
	.foil {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>
