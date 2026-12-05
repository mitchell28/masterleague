<script lang="ts">
	/**
	 * The reigning champion's gold card in the middle with the two seasons before it fanned out
	 * behind, as in the app (masterleague-mobile/src/components/hall-of-fame/champion-hand.tsx).
	 *
	 * It plays a quick opening each visit: the gold card rises into place, the two cards behind deal
	 * out to either side as it settles, and a sweep of light crosses it. Under reduced motion it
	 * simply appears.
	 *
	 * Click either card behind and it swings forward on a small arc while the front card trades
	 * places with it. Click the gold card while it's in front and it turns over to its back (titles,
	 * all-time rank and seasons won) with a burst of confetti; click again to turn it back. Move the
	 * pointer over the gold card and it tilts a little towards it while a beam of reflected light
	 * slides across and the holo follows.
	 */
	import { onMount } from 'svelte';
	import type { ChampionSeason, Legend, Streak } from '$lib/hall-of-fame';
	import HoloCard, { ordinal, titleCase } from './HoloCard.svelte';
	import CardBack from './CardBack.svelte';
	import Confetti from './Confetti.svelte';

	let {
		seasons,
		legends,
		streak
	}: {
		/** Newest first; the first is the reigning champion. */
		seasons: ChampionSeason[];
		legends: Legend[];
		streak: Streak;
	} = $props();

	/** Where each card sits: -1 behind on the left, 0 in front, 1 behind on the right. */
	type Slot = -1 | 0 | 1;

	let cards = $derived(seasons.slice(0, 3));
	let reigning = $derived(cards[0]);
	let legend = $derived(legends.find((l) => l.name === reigning.name));

	// Which slot each card is in; the reigning card starts in front
	let slots = $state<Slot[]>([0, -1, 1]);
	// Stacking: the front card on top; the one just sent back stays above the third while it moves
	let stack = $state([3, 1, 2]);
	let cardEls: HTMLElement[] = $state([]);

	let reduceMotion = $state(false);
	// The opening: the cards behind start tucked under the front one and deal out
	let dealt = $state(false);

	onMount(() => {
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduceMotion) {
			dealt = true;
			return;
		}
		const deal = setTimeout(() => (dealt = true), 340);
		return () => clearTimeout(deal);
	});

	function bringForward(i: number) {
		const front = slots.indexOf(0);
		if (i === front) return;
		const next = [...slots];
		next[front] = slots[i];
		next[i] = 0;
		slots = next;
		stack = cards.map((_, j) => (j === i ? 3 : j === front ? 2 : 1));
		if (flipped) flipped = false;
		// The two cards trading places arc up a little on the way, so they pass rather than slide through
		if (!reduceMotion) {
			for (const j of [i, front]) {
				cardEls[j]?.animate(
					[{ translate: '0 0' }, { translate: '0 -1.4em' }, { translate: '0 0' }],
					{ duration: 560, easing: 'ease-in-out' }
				);
			}
		}
	}

	// ---- The gold card: flip, confetti and tilt ----

	let flipped = $state(false);
	let burst = $state(0);

	function flip() {
		flipped = !flipped;
		if (flipped && !reduceMotion) setTimeout(() => (burst += 1), 240);
	}

	let across = $state(0);
	let down = $state(0);
	let held = $state(false);

	function onMove(e: PointerEvent) {
		if (slots[0] !== 0 || reduceMotion) return;
		const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
		across = Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1));
		down = Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1));
		held = true;
	}

	function onLeave() {
		across = down = 0;
		held = false;
	}

	const say = (s: ChampionSeason, i: number) =>
		i === 0
			? `${titleCase(s.name)}, champion ${s.season}, reigning champion`
			: `${titleCase(s.name)}, champion ${s.season}, ${ordinal(s.nth)} title`;
</script>

<div class="hand" class:dealt aria-label="Latest champions" role="group">
	{#each cards as s, i (s.year)}
		{@const slot = slots[i]}
		<div class="slot" style="--p: {slot}; --away: {Math.abs(slot)}; z-index: {stack[i]}">
			<div class="arc" bind:this={cardEls[i]}>
				{#if i === 0}
					<!-- The gold card: flips in front, comes forward from behind -->
					<button
						type="button"
						class="card gold"
						class:held
						style="--across: {across}; --down: {down}"
						onclick={() => (slot === 0 ? flip() : bringForward(i))}
						onpointermove={onMove}
						onpointerleave={onLeave}
						aria-label={slot === 0
							? `${say(s, i)}. ${flipped ? 'Turn the card back over' : 'Turn the card over'}`
							: `Bring ${titleCase(s.name)}'s card to the front`}
						aria-pressed={slot === 0 ? flipped : undefined}
					>
						<Confetti {burst} />
						<div class="turn" class:flipped>
							<div class="side front">
								<HoloCard
									label={s.season}
									badge="crown"
									name={s.name}
									note="Reigning champion"
									reigning
									{across}
									{down}
								>
									{#snippet overlay()}
										<span class="beam shine"></span>
										<span class="beam glare"></span>
									{/snippet}
								</HoloCard>
							</div>
							<div class="side rear">
								<CardBack
									name={s.name}
									titles={legend?.wins ?? s.nth}
									rank={legend?.rank ?? 1}
									seasons={(legend?.years ?? [s.year]).map((y) => `${y - 1}/${String(y).slice(-2)}`)}
									recordRun={streak.name === s.name ? streak.length : undefined}
									{across}
									{down}
								/>
							</div>
						</div>
					</button>
				{:else}
					<button
						type="button"
						class="card"
						onclick={() => bringForward(i)}
						disabled={slot === 0}
						aria-label={slot === 0 ? say(s, i) : `Bring ${titleCase(s.name)}'s card to the front`}
					>
						<HoloCard label={s.season} badge={s.nth} name={s.name} note="{ordinal(s.nth)} title" />
					</button>
				{/if}
			</div>
		</div>
	{/each}
</div>

<style>
	/* The front card is 14em wide; the hand leaves room below for the cards behind, which sit lower */
	.hand {
		--spread: 6.4em;
		--drop: calc(30px - 1.96em);
		position: relative;
		height: calc(19.6em + 64px);
		font-size: clamp(14px, 4.2vw, 19px);
	}

	@media (min-width: 768px) {
		.hand {
			--spread: 9.5em;
		}
	}

	.slot {
		position: absolute;
		top: 12px;
		left: 50%;
		margin-left: -7em;
		/* In front at full size; behind to one side, smaller, lower and tilted */
		transform: translateX(calc(var(--p) * var(--spread))) translateY(calc(var(--away) * var(--drop)))
			rotate(calc(var(--p) * 9deg)) scale(calc(1 - var(--away) * 0.2));
		transition:
			transform 560ms cubic-bezier(0.2, 0.9, 0.25, 1.04),
			opacity 300ms ease;
	}

	/* The opening: the cards behind start tucked under the front one, and deal out */
	.hand:not(.dealt) .slot {
		transform: translateY(calc(var(--away) * var(--drop))) scale(calc(1 - var(--away) * 0.2));
		opacity: calc(1 - var(--away));
	}

	.card {
		display: block;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		color: inherit;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.card:disabled {
		cursor: default;
	}

	.card:focus-visible {
		outline: 2px solid #31ff9a;
		outline-offset: 6px;
	}

	/* The gold card rises into place, then leans towards the pointer */
	.gold {
		position: relative;
		perspective: 900px;
		animation: rise 560ms cubic-bezier(0.2, 0.7, 0.2, 1) 40ms both;
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(60px) scale(0.9);
		}
		40% {
			opacity: 1;
		}
	}

	.turn {
		position: relative;
		width: 14em;
		height: 19.6em;
		transform-style: preserve-3d;
		transform: rotateX(calc(var(--down) * 9deg)) rotateY(calc(var(--across) * -12deg));
		transition: transform 420ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}

	.held .turn {
		transform: rotateX(calc(var(--down) * 9deg)) rotateY(calc(var(--across) * -12deg)) scale(1.03);
		transition: transform 160ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}

	.turn.flipped {
		transform: rotateX(calc(var(--down) * 9deg)) rotateY(calc(180deg + var(--across) * -12deg));
		transition: transform 700ms cubic-bezier(0.3, 1.25, 0.5, 1);
	}

	.side {
		position: absolute;
		inset: 0;
		-webkit-backface-visibility: hidden;
		backface-visibility: hidden;
	}

	.rear {
		transform: rotateY(180deg);
	}

	/* Soft diagonal bands of white light: the opening's sweep, and the reflection under the pointer */
	.beam {
		position: absolute;
		top: -30%;
		left: 0;
		height: 160%;
		pointer-events: none;
		rotate: 18deg;
	}

	.shine {
		width: 42%;
		background: linear-gradient(90deg, rgba(255, 255, 255, 0), rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0));
		opacity: 0;
		animation: sweep 620ms ease-in-out 480ms both;
	}

	@keyframes sweep {
		0% {
			opacity: 0;
			transform: translateX(-90%);
		}
		8%,
		92% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateX(290%);
		}
	}

	.glare {
		width: 60%;
		background: linear-gradient(90deg, rgba(255, 255, 255, 0), rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0));
		opacity: 0;
		transform: translateX(calc(62% - var(--across) * 92%)) translateY(calc(var(--down) * -12%));
		transition:
			opacity 300ms ease,
			transform 120ms linear;
	}

	.held .glare {
		opacity: 0.75;
	}

	@media (prefers-reduced-motion: reduce) {
		.gold,
		.shine {
			animation: none;
		}

		.slot,
		.turn,
		.turn.flipped {
			transition: none;
		}
	}
</style>
