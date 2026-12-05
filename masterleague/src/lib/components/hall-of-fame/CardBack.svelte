<script lang="ts">
	/**
	 * The back of the reigning champion's card, as in the app (holo-card.tsx's CardBack): the same
	 * gold foil and holo as the front. The crown, "Champion" and their name; their titles and
	 * all-time rank in ink between two fine rules; then every season they won as chips (or the logo,
	 * for a first title); and a plate at the foot with their record run if they hold it.
	 */
	import HoloFoil from './HoloFoil.svelte';
	import CrownMark from './CrownMark.svelte';
	import { nameSize } from './HoloCard.svelte';

	let {
		name,
		titles,
		rank,
		seasons,
		recordRun,
		across = 0,
		down = 0
	}: {
		name: string;
		/** Their titles in all. */
		titles: number;
		/** Where they stand on the all-time list: 1 for the most titles. */
		rank: number;
		/** Every season they won, newest first ("2025/26"). */
		seasons: string[];
		/** Their run of back-to-back titles, if it's the league's record. */
		recordRun?: number;
		across?: number;
		down?: number;
	} = $props();

	const uid = $props.id();
	const pattern = { w: 5.4, h: 6.6, logo: { w: 3, h: 1.4 } };
</script>

<div class="back">
	<div class="shadow"></div>
	<div class="frame"></div>
	<div class="face">
		<svg class="logos" viewBox="0 0 14 19.6" preserveAspectRatio="none" aria-hidden="true">
			<defs>
				<pattern
					id="{uid}-logos"
					width={pattern.w}
					height={pattern.h}
					patternUnits="userSpaceOnUse"
					patternTransform="rotate(14)"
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
		<HoloFoil {across} {down} />
	</div>

	<div class="head">
		<CrownMark size="2.3em" ink="#2a1c02" shine="#ffe9a8" />
		<span class="kicker">Champion</span>
		<p class="name display" style="font-size: {nameSize(name, 2.9)}em">{name}</p>
	</div>

	<dl class="stats">
		<div>
			<dt>{titles === 1 ? 'Title' : 'Titles'}</dt>
			<dd class="display tabular">{titles}</dd>
		</div>
		<div>
			<dt>All-time</dt>
			<dd class="display tabular">#{rank}</dd>
		</div>
	</dl>

	<div class="won">
		{#if seasons.length > 1}
			<ul class="chips">
				{#each seasons.slice(0, 8) as season (season)}
					<li class="tabular">{season}</li>
				{/each}
			</ul>
		{:else}
			<img class="mark" src="/logo/masterleague.svg" alt="" width="64" height="30" />
		{/if}
	</div>

	<div class="plate"><span>{recordRun ? `Record: ${recordRun} in a row` : 'Hall of Fame'}</span></div>
</div>

<style>
	.back {
		--light: #ffe9a8;
		--mid: #f5c451;
		--deep: #c38a24;
		--ink: #2a1c02;
		--dark: #1a1204;
		--cut: 1.6em;

		position: relative;
		width: 14em;
		height: 19.6em;
		color: var(--ink);
	}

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

	.frame {
		inset: 0;
		background: linear-gradient(135deg, var(--light), var(--mid) 35%, var(--deep) 70%, var(--light));
	}

	/* The face's gold runs the other way to the front's */
	.face {
		inset: 0.2em;
		overflow: hidden;
		background: linear-gradient(
			233deg,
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

	.wash {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			235deg,
			rgba(255, 80, 200, 0) 10%,
			rgba(255, 80, 200, 0.2) 28%,
			rgba(80, 220, 255, 0.22) 44%,
			rgba(120, 255, 160, 0.18) 60%,
			rgba(255, 230, 90, 0.2) 76%,
			rgba(255, 80, 200, 0) 92%
		);
	}

	.head {
		position: absolute;
		top: 1.3em;
		left: 1em;
		right: 1em;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.kicker,
	.stats dt {
		font-size: 0.7em;
		font-weight: 700;
		letter-spacing: 0.17em;
		line-height: 1.3;
		text-transform: uppercase;
		opacity: 0.7;
	}

	.kicker {
		margin-top: 0.7em;
	}

	.name {
		margin-top: 0.15em;
		max-width: 100%;
		overflow: hidden;
		line-height: 1.15;
		text-transform: uppercase;
		white-space: nowrap;
	}

	/* Titles and all-time rank, in ink on the gold between two fine rules */
	.stats {
		position: absolute;
		top: 9.1em;
		left: 1.6em;
		right: 1.6em;
		display: grid;
		grid-template-columns: 1fr 1fr;
		padding-block: 0.55em;
		border-block: 0.08em solid rgba(42, 28, 2, 0.45);
	}

	.stats div {
		display: flex;
		flex-direction: column-reverse;
		align-items: center;
	}

	.stats div + div {
		border-left: 0.08em solid rgba(42, 28, 2, 0.45);
	}

	.stats dd {
		font-size: 1.8em;
		line-height: 1.15;
	}

	.won {
		position: absolute;
		top: 13.9em;
		left: 1.2em;
		right: 1.2em;
		display: grid;
		height: 2.5em;
		place-items: center;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.3em;
	}

	.chips li {
		border-radius: 0.35em;
		background: rgba(26, 18, 4, 0.86);
		padding: 0.15em 0.45em;
		font-size: 0.62em;
		font-weight: 700;
		line-height: 1.35;
		color: var(--mid);
	}

	.mark {
		width: 4.6em;
		height: 2.2em;
		object-fit: contain;
		filter: brightness(0);
		opacity: 0.75;
	}

	.plate {
		position: absolute;
		left: 1.8em;
		right: 1.8em;
		bottom: 1.5em;
		display: grid;
		height: 1.65em;
		place-items: center;
		background: var(--dark);
		clip-path: polygon(0 0, 100% 0, calc(100% - 0.7em) 100%, 0.7em 100%);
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
</style>
