<script lang="ts">
	/**
	 * The website's version of the mobile app's backdrop shader: the same misty beam of light from
	 * the upper left with faint shafts inside it, but on the site's navy, with a mint glow low down
	 * and a fine grid. It fills its positioned parent (put it first inside a `position: relative`
	 * section) and fades into #080d19 at the bottom so the next band meets it cleanly.
	 * Without WebGL the flat navy shows. It holds still under reduced motion and stops drawing
	 * while the tab is hidden or the section is scrolled out of view.
	 */
	import { onMount } from 'svelte';

	let canvas: HTMLCanvasElement;

	const vertex = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

	const fragment = `
precision highp float;
uniform vec2 iResolution;
uniform float iTime;
uniform float iScale;

float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.x, p.y, p.x) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
	return v;
}
vec3 screen(vec3 a, vec3 b) { return 1.0 - (1.0 - a) * (1.0 - b); }

void main() {
	vec2 fragCoord = vec2(gl_FragCoord.x, iResolution.y - gl_FragCoord.y);
	vec2 uv = fragCoord / iResolution;
	float aspect = iResolution.x / iResolution.y;
	float time = iTime;
	vec2 p = vec2(uv.x * aspect, uv.y);

	float mist = fbm(p * vec2(1.4, 1.2) + vec2(time * 0.018, -time * 0.012));

	// The beam: from above the top left, falling down and to the right
	vec2 dir = normalize(vec2(0.55, 1.0));
	vec2 perp = vec2(dir.y, -dir.x);
	vec2 origin = vec2(0.1 * aspect + 0.03 * sin(time * 0.19), -0.15);
	vec2 rel = p - origin;
	float along = dot(rel, dir);
	float across = dot(rel, perp);

	float width = 0.22 + 0.45 * along;
	float beam = exp(-pow(across / width, 2.0) * 2.0) * smoothstep(-0.05, 0.12, along) * (1.0 - smoothstep(0.3, 1.05, along));
	beam *= (0.82 + 0.18 * sin(time * 0.33)) * (0.6 + 0.8 * mist);

	float fanned = across / (0.55 + along * 0.55);
	float s1 = smoothstep(0.45, 0.65, noise(vec2(fanned * 11.0 + time * 0.03, 0.5)));
	float s2 = smoothstep(0.52, 0.68, noise(vec2(fanned * 23.0 - time * 0.022, 4.1)));
	float s3 = smoothstep(0.58, 0.70, noise(vec2(fanned * 41.0 + time * 0.015, 9.7)));
	float shafts = s1 * 0.55 + s2 * 0.35 + s3 * 0.2;
	shafts *= smoothstep(0.0, 0.18, along) * (1.0 - smoothstep(0.35, 1.05, along));
	shafts *= exp(-pow(across / (width * 1.6), 2.0));
	shafts *= 0.35 + 0.9 * mist;

	// One-CSS-pixel grid every 24 CSS pixels, clearest through the middle
	vec2 css = fragCoord / iScale;
	vec2 cell = abs(fract(css / 24.0 - 0.5) - 0.5) * 24.0;
	float line = (1.0 - smoothstep(0.2, 0.55, min(cell.x, cell.y)));
	line *= smoothstep(0.15, 0.55, uv.y) * (1.0 - smoothstep(0.8, 1.0, uv.y));

	// Mint glow rising from the bottom centre
	float glow = exp(-pow((uv.x - 0.5) * aspect / 0.9, 2.0)) * exp(-pow((uv.y - 0.95) / 0.3, 2.0));
	glow *= 0.85 + 0.3 * mist + 0.08 * sin(time * 0.27);

	float frame = floor(time * 12.0);
	float grain = hash(floor(fragCoord * 1.5) + frame * vec2(17.0, 31.0)) - 0.5;

	// Navy, lighter at the top, settling into the page's #080d19 at the bottom
	vec3 col = mix(vec3(0.075, 0.115, 0.22), vec3(0.04, 0.07, 0.14), smoothstep(0.0, 0.55, uv.y));
	col = mix(col, vec3(0.031, 0.051, 0.098), smoothstep(0.6, 1.0, uv.y));
	col = screen(col, vec3(0.62, 0.95, 1.0) * beam * 0.42);
	col += vec3(0.6, 1.0, 0.88) * shafts * 0.04;
	col += line * 0.035;
	col = screen(col, vec3(0.19, 1.0, 0.6) * glow * 0.16);
	col += grain * 0.03 * (1.0 - smoothstep(0.85, 1.0, uv.y));

	gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

	onMount(() => {
		const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
		if (!gl) return;

		function compile(type: number, source: string) {
			const shader = gl!.createShader(type)!;
			gl!.shaderSource(shader, source);
			gl!.compileShader(shader);
			return gl!.getShaderParameter(shader, gl!.COMPILE_STATUS) ? shader : null;
		}
		const vs = compile(gl.VERTEX_SHADER, vertex);
		const fs = compile(gl.FRAGMENT_SHADER, fragment);
		if (!vs || !fs) return;
		const program = gl.createProgram()!;
		gl.attachShader(program, vs);
		gl.attachShader(program, fs);
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
		gl.useProgram(program);

		const buffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		const position = gl.getAttribLocation(program, 'position');
		gl.enableVertexAttribArray(position);
		gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

		const uResolution = gl.getUniformLocation(program, 'iResolution');
		const uTime = gl.getUniformLocation(program, 'iTime');
		const uScale = gl.getUniformLocation(program, 'iScale');

		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		// The picture is soft, so a capped pixel ratio keeps the GPU cost low on big screens
		const scale = Math.min(window.devicePixelRatio || 1, 1.5);
		let time = 6;
		let last = performance.now();
		let frameId = 0;
		let onScreen = true;

		function resize() {
			const w = Math.round(canvas.clientWidth * scale);
			const h = Math.round(canvas.clientHeight * scale);
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
				gl!.viewport(0, 0, w, h);
			}
		}

		function draw() {
			resize();
			gl!.uniform2f(uResolution, canvas.width, canvas.height);
			gl!.uniform1f(uTime, time);
			gl!.uniform1f(uScale, scale);
			gl!.drawArrays(gl!.TRIANGLES, 0, 3);
		}

		function tick(now: number) {
			time += Math.min(now - last, 100) / 1000;
			last = now;
			draw();
			frameId = requestAnimationFrame(tick);
		}

		function start() {
			cancelAnimationFrame(frameId);
			if (reduceMotion.matches || document.hidden || !onScreen) {
				draw();
				return;
			}
			last = performance.now();
			frameId = requestAnimationFrame(tick);
		}

		const resizer = new ResizeObserver(() => draw());
		resizer.observe(canvas);
		const visibility = new IntersectionObserver(([entry]) => {
			onScreen = entry.isIntersecting;
			start();
		});
		visibility.observe(canvas);
		document.addEventListener('visibilitychange', start);
		reduceMotion.addEventListener('change', start);
		start();
		canvas.dataset.ready = 'true';

		return () => {
			cancelAnimationFrame(frameId);
			resizer.disconnect();
			visibility.disconnect();
			document.removeEventListener('visibilitychange', start);
			reduceMotion.removeEventListener('change', start);
		};
	});
</script>

<div class="shader" aria-hidden="true">
	<canvas bind:this={canvas}></canvas>
</div>

<style>
	.shader {
		position: absolute;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		background: linear-gradient(#131d38, #0a1224 55%, #080d19);
	}

	canvas {
		display: block;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 600ms ease;
	}

	canvas:global([data-ready='true']) {
		opacity: 1;
	}
</style>
