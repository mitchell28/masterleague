<script lang="ts" module>
	const COLOURS = ['#F5C451', '#FFE9A8', '#31FF9A', '#FFFFFF', '#C38A24', '#B6FFDC'] as const;
	const BURST_MS = 1300;

	type Bit = {
		angle: number;
		speed: number;
		fall: number;
		size: number;
		spin: number;
		colour: string;
		round: boolean;
		delay: number;
	};

	/** A fixed scatter of confetti: mostly flung up and outwards, a few sideways and down. */
	function makeConfetti(count: number): Bit[] {
		let seed = 7;
		const rand = () => {
			seed = (seed * 16807) % 2147483647;
			return seed / 2147483647;
		};
		return Array.from({ length: count }, () => {
			const up = rand() < 0.75;
			return {
				angle: up ? -Math.PI * (0.08 + rand() * 0.84) : rand() * Math.PI * 2,
				speed: 0.55 + rand() * 0.6,
				fall: 0.45 + rand() * 0.5,
				size: 4 + rand() * 6,
				spin: (rand() - 0.5) * 900,
				colour: COLOURS[Math.floor(rand() * COLOURS.length)],
				round: rand() < 0.3,
				delay: rand() * 0.12
			};
		});
	}

	const BITS = makeConfetti(52);
</script>

<script lang="ts">
	/**
	 * Confetti bursting out from behind a card, as in the app (card-tap.tsx): a canvas laid behind the
	 * card reaching well past it on every side. Each time `burst` goes up, it throws one burst.
	 */
	let { burst = 0 }: { burst?: number } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();

	$effect(() => {
		const el = canvas;
		if (!burst || !el) return;
		const ctx = el.getContext('2d');
		if (!ctx) return;

		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		el.width = Math.round(el.clientWidth * dpr);
		el.height = Math.round(el.clientHeight * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		const w = el.clientWidth;
		const h = el.clientHeight;
		// How far the bits fly: a little over the card's width (the canvas is about three cards wide)
		const reach = (w / 3.1) * 1.25;

		const start = performance.now();
		let frame = requestAnimationFrame(function tick(now) {
			const t = Math.min(1, (now - start) / BURST_MS);
			ctx.clearRect(0, 0, w, h);
			for (const b of BITS) {
				const local = Math.max(0, Math.min(1, (t - b.delay) / (1 - b.delay)));
				if (local <= 0) continue;
				const out = 1 - Math.pow(1 - local, 3);
				ctx.globalAlpha = 1 - Math.max(0, (local - 0.55) / 0.45);
				ctx.fillStyle = b.colour;
				ctx.save();
				ctx.translate(
					w / 2 + Math.cos(b.angle) * b.speed * reach * out,
					h / 2 + Math.sin(b.angle) * b.speed * reach * out + b.fall * reach * local * local
				);
				ctx.rotate((b.spin * local * Math.PI) / 180);
				if (b.round) {
					ctx.beginPath();
					ctx.arc(0, 0, b.size * 0.4, 0, Math.PI * 2);
					ctx.fill();
				} else {
					ctx.fillRect(-b.size / 2, -b.size * 0.22, b.size, b.size * 0.44);
				}
				ctx.restore();
			}
			frame = t < 1 ? requestAnimationFrame(tick) : 0;
		});

		return () => {
			cancelAnimationFrame(frame);
			ctx.clearRect(0, 0, w, h);
		};
	});
</script>

<canvas bind:this={canvas} class="confetti" aria-hidden="true"></canvas>

<style>
	.confetti {
		position: absolute;
		/* The card (14em by 19.6em) plus about a card's width on every side */
		left: -14.7em;
		top: -14.7em;
		width: 43.4em;
		height: 49em;
		pointer-events: none;
	}
</style>
