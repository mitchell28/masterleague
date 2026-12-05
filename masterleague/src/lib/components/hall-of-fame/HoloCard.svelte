<script lang="ts" module>
	/** "1st", "2nd", "8th" */
	export function ordinal(n: number) {
		const end = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
		return `${n}${end}`;
	}

	export const titleCase = (name: string) => name.charAt(0) + name.slice(1).toLowerCase();

	/**
	 * The name's size in em, so it fills the card's width without running off it. Gunterz runs wide,
	 * about an em a letter at this weight, and the card has about 12.4em of room.
	 */
	export function nameSize(name: string, max = 3.05) {
		return Math.min(max, 12.4 / Math.max(1, name.length));
	}
</script>

<script lang="ts">
	/**
	 * The Hall of Fame's trading card, the same card as the app's
	 * (masterleague-mobile/src/components/hall-of-fame/holo-card.tsx), with the site's two cut
	 * corners: the crown (or the title number) and season top-left, the logo top-right, the name big
	 * near the foot and a plate under it.
	 *  - The reigning champion's card is the only holographic one: a gold foil frame and face with the
	 *    logo spaced evenly across it, a rainbow wash and diagonal sheen, and on top a live holo foil
	 *    that follows the card's tilt (HoloFoil.svelte).
	 *  - Past champions are plain: navy mown in stripes like a pitch, inside a thin mint outline.
	 *
	 * Everything is in `em`: the card is 14em wide, so the font-size it's given sizes it all.
	 */
	import type { Snippet } from 'svelte';
	import HoloFoil from './HoloFoil.svelte';
	import CrownMark from './CrownMark.svelte';

	let {
		label,
		badge,
		name,
		note,
		reigning = false,
		compact = false,
		across = 0,
		down = 0,
		overlay,
		ariaLabel
	}: {
		/** Under the crown or number, e.g. "2025/26". */
		label: string;
		/** Top-left: a number (which title it was), or a crown for the reigning champion. */
		badge: number | 'crown';
		name: string;
		/** On the plate along the foot, e.g. "Reigning champion" or "8th title". */
		note: string;
		/** The reigning champion's card: gold foil. */
		reigning?: boolean;
		/** A small card in a grid: no corner logo, and the season and plate set larger to stay readable. */
		compact?: boolean;
		/** Where the pointer is on the card (-1 to 1), so the gold card's holo follows it. */
		across?: number;
		down?: number;
		/** Drawn over the face and cut to it, e.g. a sweep of light. */
		overlay?: Snippet;
		/** Read out instead of the card's text. */
		ariaLabel?: string;
	} = $props();

	const uid = $props.id();

	// The logo repeated over the gold: a staggered grid, tilted, reaching past the edges
	const pattern = { w: 5.4, h: 6.6, logo: { w: 3, h: 1.4 } };
</script>

<div class="hc" class:reigning class:compact role="img" aria-label={ariaLabel}>
	<div class="shadow"></div>
	<div class="frame"></div>
	<div class="face">
		{#if reigning}
			<svg class="logos" viewBox="0 0 14 19.6" preserveAspectRatio="none" aria-hidden="true">
				<defs>
					<pattern
						id="{uid}-logos"
						width={pattern.w}
						height={pattern.h}
						patternUnits="userSpaceOnUse"
						patternTransform="rotate(-14)"
					>
						<image href="/logo/masterleague.svg" x="0" y="0" width={pattern.logo.w} height={pattern.logo.h} />
						<image
							href="/logo/masterleague.svg"
							x={pattern.w / 2}
							y={pattern.h / 2}
							width={pattern.logo.w}
							height={pattern.logo.h}
						/>
					</pattern>
				</defs>
				<rect x="-6" y="-6" width="26" height="32" fill="url(#{uid}-logos)" />
			</svg>
			<div class="wash"></div>
			<div class="sheen"></div>
			<HoloFoil {across} {down} />
		{/if}
		{@render overlay?.()}
	</div>

	<!-- Top-left: the crown or number with the season; top-right: the logo -->
	<div class="corner" aria-hidden="true">
		{#if badge === 'crown'}
			<CrownMark size="2.7em" ink="#2a1c02" shine="#ffe9a8" />
		{:else}
			<span class="number display tabular">{badge}</span>
		{/if}
		<span class="label tabular">{label}</span>
	</div>
	{#if !compact}
		<img class="logo" src="/logo/masterleague.svg" alt="" width="60" height="28" />
	{/if}

	<!-- The name, big near the foot, and the plate under it -->
	<div class="name-row" aria-hidden="true">
		<p class="name display" style="font-size: {nameSize(name)}em">{name}</p>
	</div>
	<div class="plate" aria-hidden="true"><span>{note}</span></div>
</div>

<style>
	.hc {
		--light: #b6ffdc;
		--mid: #31ff9a;
		--deep: #10a85d;
		--ink: #002815;
		--dark: #070c18;
		--cut: 1.6em;

		position: relative;
		width: 14em;
		height: 19.6em;
		color: #fff;
		text-align: left;
	}

	.reigning {
		--light: #ffe9a8;
		--mid: #f5c451;
		--deep: #c38a24;
		--ink: #2a1c02;
		--dark: #1a1204;
		color: var(--ink);
	}

	/* A solid block tucked inside the card, so the shadow follows the card and not its cut corners */
	.shadow {
		position: absolute;
		inset: 1em;
		background: var(--dark);
		box-shadow: 0 1em 1.5em rgba(0, 0, 0, 0.55);
	}

	.frame,
	.face {
		position: absolute;
		clip-path: polygon(
			0 0,
			calc(100% - var(--cut)) 0,
			100% var(--cut),
			100% 100%,
			var(--cut) 100%,
			0 calc(100% - var(--cut))
		);
	}

	/* A past champion: a thin mint outline round navy mown in stripes */
	.frame {
		inset: 0;
		background: var(--mid);
	}

	.face {
		inset: 1.5px;
		overflow: hidden;
		background: repeating-linear-gradient(90deg, #0c1528 0 1.75em, #101c35 1.75em 3.5em);
	}

	/* The reigning champion: gold foil, frame and face */
	.reigning .frame {
		background: linear-gradient(135deg, var(--light), var(--mid) 35%, var(--deep) 70%, var(--light));
	}

	.reigning .face {
		inset: 0.2em;
		background: linear-gradient(
			127deg,
			var(--light),
			var(--mid) 28%,
			var(--deep) 56%,
			var(--mid) 78%,
			var(--light)
		);
	}

	.logos {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		filter: brightness(0);
		opacity: 0.12;
	}

	/* The shimmer: a rainbow wash and a diagonal white sheen across the gold */
	.wash {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			125deg,
			rgba(255, 80, 200, 0) 10%,
			rgba(255, 80, 200, 0.2) 28%,
			rgba(80, 220, 255, 0.22) 44%,
			rgba(120, 255, 160, 0.18) 60%,
			rgba(255, 230, 90, 0.2) 76%,
			rgba(255, 80, 200, 0) 92%
		);
	}

	.sheen {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			125deg,
			rgba(255, 255, 255, 0) 32%,
			rgba(255, 255, 255, 0.28) 43%,
			rgba(255, 255, 255, 0) 54%
		);
	}

	.corner {
		position: absolute;
		top: 1em;
		left: 1em;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}

	.number {
		font-size: 2.6em;
		line-height: 1;
		color: var(--mid);
	}

	.label {
		margin-top: 0.4em;
		font-size: 0.75em;
		font-weight: 700;
		line-height: 1;
		opacity: 0.8;
	}

	.compact .label {
		font-size: 1.1em;
	}

	.logo {
		position: absolute;
		top: 1.1em;
		right: 1.9em;
		width: 3.8em;
		height: 1.8em;
		object-fit: contain;
	}

	.reigning .logo {
		filter: brightness(0);
		opacity: 0.72;
	}

	.name-row {
		position: absolute;
		left: 0.6em;
		right: 0.6em;
		bottom: 3.6em;
		display: flex;
		height: 3.6em;
		align-items: center;
		justify-content: center;
	}

	.name {
		line-height: 1;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.plate {
		position: absolute;
		left: 1.8em;
		right: 1.8em;
		bottom: 1.5em;
		display: grid;
		height: 1.65em;
		place-items: center;
		background: var(--mid);
		clip-path: polygon(0 0, 100% 0, calc(100% - 0.7em) 100%, 0.7em 100%);
		color: var(--ink);
	}

	.reigning .plate {
		background: var(--dark);
		color: var(--mid);
	}

	.plate span {
		font-size: 0.72em;
		font-weight: 700;
		letter-spacing: 0.08em;
		line-height: 1;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.compact .plate span {
		font-size: 1em;
	}
</style>
