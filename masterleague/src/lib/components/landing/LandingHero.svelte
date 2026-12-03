<script lang="ts">
	/**
	 * The landing page's hero: a packed stadium under the lights, the line shouted across the roof,
	 * and Master League cards dealt onto the front of it: this gameweek's picks on the left, the
	 * champions on the right.
	 */
	import { ArrowRight, Crown } from '@lucide/svelte';
	import { seasonName, type Legend } from '$lib/hall-of-fame';
	import type { LandingFixture } from '../../../routes/+page.server';

	let {
		user,
		fixtures,
		kickoffTime,
		kickoffDay,
		firstSeason,
		champion,
		legends
	}: {
		user: unknown;
		fixtures: LandingFixture[];
		kickoffTime: (iso: string) => string;
		kickoffDay: (iso: string) => string;
		firstSeason: number;
		/** The latest champion: `year` is the season's end year */
		champion: { name: string; year: number };
		/** All-time title counts, most first */
		legends: Legend[];
	} = $props();

	let joinHref = $derived(user ? '/predictions' : '/auth/signup');
	let joinLabel = $derived(user ? 'Make your predictions' : 'Join free');
	let secondHref = $derived(user ? '/leaderboard' : '#how-it-works');
	let secondLabel = $derived(user ? 'See the table' : 'How it works');

	// Before the fixtures are out, the cards show example matches with blank crests
	const examples: LandingFixture[] = [
		{
			id: 'ex-1',
			weekId: 1,
			matchDate: '',
			multiplier: 2,
			home: { name: 'Arsenal', short: 'ARS', crest: null },
			away: { name: 'Chelsea', short: 'CHE', crest: null }
		},
		{
			id: 'ex-2',
			weekId: 1,
			matchDate: '',
			multiplier: 1,
			home: { name: 'Liverpool', short: 'LIV', crest: null },
			away: { name: 'Everton', short: 'EVE', crest: null }
		}
	];

	// Two sample picks to show what a pick card looks like
	const samplePicks = [
		[2, 1],
		[1, 1]
	];

	let pickCards = $derived(
		(fixtures.length ? fixtures : examples).slice(0, 2).map((f, i) => ({
			...f,
			pick: samplePicks[i],
			when: f.matchDate ? `${kickoffDay(f.matchDate)} · ${kickoffTime(f.matchDate)}` : 'Example'
		}))
	);

	let championWins = $derived(legends.find((l) => l.name === champion.name)?.wins ?? 1);
	let leader = $derived(legends.find((l) => l.name !== champion.name));
</script>

<section class="hero" aria-labelledby="hero-title">
	<!-- A real stadium under the lights -->
	<picture class="photo">
		<source media="(max-width: 639px)" srcset="/landing/stadium-square-900.webp" />
		<source media="(max-width: 1279px)" srcset="/landing/stadium-1400.webp" />
		<img
			src="/landing/stadium-2560.webp"
			alt="A packed football stadium under floodlights at night"
			width="2560"
			height="1440"
			fetchpriority="high"
		/>
	</picture>
	<div class="shade" aria-hidden="true"></div>

	<div class="ml-frame inner">
		<div class="copy">
			<h1 id="hero-title" class="title">
				<span class="rise">Call every score.</span>
				<span class="rise accent" style="--rise-delay: 90ms">Beat your mates.</span>
			</h1>
			<p class="sentence rise" style="--rise-delay: 180ms">
				The free Premier League predictions league, running every season since {seasonName(
					firstSeason
				)}.
			</p>
			<div class="actions rise" style="--rise-delay: 260ms">
				<a href={joinHref} class="btn btn-mint focusable">
					{joinLabel}
					<ArrowRight class="size-5" />
				</a>
				<a href={secondHref} class="btn btn-dark focusable">{secondLabel}</a>
			</div>
		</div>

		<!-- Master League cards: this gameweek's picks, then the champions -->
		<div class="cards" aria-hidden="true">
			{#each pickCards as f, i (f.id)}
				<div class="deal deal-pick-{i + 1}">
					<div class="mlcard">
						<div class="mlcard-in">
							<div class="mc-top">
								<img class="mc-logo" src="/logo/masterleague.svg" alt="" width="60" height="28" />
								<span class="mc-gw">GW {f.weekId}</span>
							</div>
							<p class="mc-when">{f.when}</p>
							<div class="mc-teams">
								{#each [f.home, f.away] as team, t (t)}
									<div class="mc-team">
										{#if team.crest}
											<img src={team.crest} alt="" width="64" height="64" />
										{:else}
											<span class="mc-blank display">{team.short[0]}</span>
										{/if}
										<span class="display">{team.short}</span>
									</div>
								{/each}
							</div>
							<div class="mc-score display tabular">
								<span>{f.pick[0]}</span>
								<span class="mc-dash">–</span>
								<span>{f.pick[1]}</span>
							</div>
							<div class="mc-foot">
								{#if f.multiplier > 1}<span>{f.multiplier}× match</span>{:else}<span>Your pick</span>{/if}
								<span class="display">{3 * f.multiplier} pts</span>
							</div>
						</div>
					</div>
				</div>
			{/each}

			<div class="deal deal-champ-1">
				<div class="mlcard mlcard-champ">
					<div class="mlcard-in">
						<div class="mc-top">
							<img class="mc-logo" src="/logo/masterleague.svg" alt="" width="60" height="28" />
							<span class="mc-gw">{seasonName(champion.year)}</span>
						</div>
						<span class="mc-crown"><Crown class="size-8" /></span>
						<p class="mc-role">Champion</p>
						<p class="mc-name display">{champion.name}</p>
						<p class="mc-titles">{championWins} {championWins === 1 ? 'title' : 'titles'}</p>
						<div class="mc-foot">
							<span>Hall of Fame</span>
						</div>
					</div>
				</div>
			</div>

			{#if leader}
				<div class="deal deal-champ-2">
					<div class="mlcard mlcard-champ">
						<div class="mlcard-in">
							<div class="mc-top">
								<img class="mc-logo" src="/logo/masterleague.svg" alt="" width="60" height="28" />
								<span class="mc-gw">All-time</span>
							</div>
							<span class="mc-crown mc-count display">{leader.wins}</span>
							<p class="mc-role">Most titles</p>
							<p class="mc-name display">{leader.name}</p>
							<p class="mc-titles">{leader.wins} titles since {seasonName(firstSeason)}</p>
							<div class="mc-foot">
								<span>Hall of Fame</span>
							</div>
						</div>
					</div>
				</div>
			{/if}
		</div>

	</div>
</section>

<style>
	.hero {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		background: #070c18;
		padding-top: 80px;
	}

	@media (min-width: 640px) {
		.hero {
			padding-top: 104px;
		}
	}

	/* ---------- The photograph ---------- */

	.photo {
		position: absolute;
		inset: 0;
		z-index: -2;
	}

	.photo img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 62%;
		animation: settle 2400ms cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	@keyframes settle {
		from {
			transform: scale(1.08);
		}
		to {
			transform: none;
		}
	}

	/* Dark under the headline at the top, clear through the middle, back to the page's navy below */
	.shade {
		position: absolute;
		inset: 0;
		z-index: -1;
		background:
			linear-gradient(rgba(7, 12, 24, 0.28), rgba(7, 12, 24, 0.28)),
			linear-gradient(
				rgba(7, 12, 24, 0.85) 0%,
				rgba(7, 12, 24, 0.5) 30%,
				rgba(7, 12, 24, 0.2) 55%,
				rgba(7, 12, 24, 0.6) 80%,
				#070c18 100%
			);
	}

	/* ---------- Layout ---------- */

	.inner {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		padding-block: clamp(40px, 7svh, 72px) 72px;
	}

	@media (min-width: 1024px) {
		.inner {
			height: clamp(740px, calc(100svh - 104px), 860px);
			padding-bottom: 0;
		}
	}

	/* ---------- Copy ---------- */

	.title {
		display: flex;
		flex-direction: column;
		font-size: clamp(38px, 6.4vw, 100px);
		line-height: 0.95;
	}

	.title span {
		white-space: nowrap;
	}

	@media (max-width: 639px) {
		.title {
			font-size: 11vw;
		}

		.title span {
			white-space: normal;
		}
	}

	.accent {
		color: var(--ml-mint);
	}

	.sentence {
		margin: 22px auto 0;
		max-width: 46ch;
		font-size: clamp(18px, 1.5vw, 21px);
		line-height: 1.45;
		font-weight: 500;
	}

	.actions {
		margin-top: 30px;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px;
	}

	.btn {
		display: inline-flex;
		min-height: 58px;
		align-items: center;
		justify-content: center;
		gap: 10px;
		padding-inline: 30px;
		font-size: 18px;
		font-weight: 700;
		clip-path: polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%);
		transition:
			background-color 160ms ease,
			color 160ms ease,
			transform 160ms var(--ml-ease);
	}

	.btn:active {
		transform: scale(0.97);
	}

	.btn :global(svg) {
		transition: transform 160ms var(--ml-ease);
	}

	.btn:hover :global(svg) {
		transform: translateX(3px);
	}

	.btn-mint {
		background: var(--ml-mint);
		color: var(--ml-mint-ink);
	}

	.btn-mint:hover {
		background: #fff;
	}

	.btn-dark {
		background: rgba(7, 12, 24, 0.78);
		color: #fff;
	}

	.btn-dark:hover {
		background: #fff;
		color: #070c18;
	}

	/* ---------- The cards ---------- */

	/* Sizes inside a card are in em, so one font-size scales the whole card */
	.cards {
		position: relative;
		width: 100%;
		font-size: 11px;
		height: 23em;
		margin-top: 36px;
	}

	@media (min-width: 640px) {
		.cards {
			font-size: 13px;
		}
	}

	@media (min-width: 1024px) {
		.cards {
			position: absolute;
			inset: auto 0 0;
			height: 100%;
			margin: 0;
			font-size: clamp(13px, 1.1vw, 16px);
			pointer-events: none;
		}
	}

	.deal {
		position: absolute;
		--lift: 0px;
		rotate: var(--r);
		transform: translateY(var(--lift));
		filter: drop-shadow(0 1.8em 2.2em rgba(0, 0, 0, 0.55));
		animation: deal 900ms cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: var(--d);
		transition: transform 260ms var(--ml-ease);
		pointer-events: auto;
	}

	.deal:hover {
		--lift: -0.8em;
	}

	@keyframes deal {
		from {
			opacity: 0;
			translate: 0 6em;
			rotate: calc(var(--r) * 2.2);
		}
		to {
			opacity: 1;
			translate: 0 0;
			rotate: var(--r);
		}
	}

	/* Phone and tablet: one pick and one champion, overlapping, centred under the buttons */
	.deal-pick-1 {
		--r: -7deg;
		--d: 380ms;
		left: calc(50% - 14.5em);
		top: 1em;
		z-index: 2;
	}

	.deal-champ-1 {
		--r: 6deg;
		--d: 480ms;
		left: calc(50% - 0.5em);
		top: 1.6em;
	}

	.deal-pick-2,
	.deal-champ-2 {
		display: none;
	}

	/* Desktop: two picks bottom left, two champions bottom right, with the stadium between them */
	@media (min-width: 1024px) {
		.deal-pick-1 {
			--r: -9deg;
			left: -1em;
			top: auto;
			bottom: 4.5em;
		}

		.deal-pick-2 {
			display: block;
			--r: 5deg;
			--d: 470ms;
			left: 13em;
			bottom: 1.5em;
			z-index: 2;
		}

		.deal-champ-1 {
			--r: -5deg;
			--d: 560ms;
			left: auto;
			right: 13em;
			top: auto;
			bottom: 1.5em;
			z-index: 2;
		}

		.deal-champ-2 {
			display: block;
			--r: 9deg;
			--d: 650ms;
			right: -1em;
			bottom: 4.5em;
		}
	}

	/* The card: a mint frame with the site's two cut corners, and a navy face inside it */
	.mlcard {
		width: 14em;
		height: 19.5em;
		padding: 0.22em;
		background: var(--ml-mint);
		clip-path: polygon(0 0, calc(100% - 1.8em) 0, 100% 1.8em, 100% 100%, 1.8em 100%, 0 calc(100% - 1.8em));
		text-align: left;
	}

	.mlcard-in {
		position: relative;
		display: flex;
		height: 100%;
		flex-direction: column;
		/* Mown stripes, like the pitch */
		background: repeating-linear-gradient(
			90deg,
			#0c1528 0 1.75em,
			#0f1a31 1.75em 3.5em
		);
		clip-path: polygon(0 0, calc(100% - 1.7em) 0, 100% 1.7em, 100% 100%, 1.7em 100%, 0 calc(100% - 1.7em));
		color: #fff;
	}

	.mc-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1em 2em 0 1em;
	}

	.mc-logo {
		width: 4.2em;
		height: auto;
	}

	.mc-gw {
		font-size: 0.85em;
		font-weight: 800;
		color: var(--ml-mint);
	}

	.mc-when {
		padding: 0.5em 1em 0;
		font-size: 0.8em;
		font-weight: 700;
		color: rgba(255, 255, 255, 0.7);
	}

	.mc-teams {
		display: flex;
		justify-content: space-around;
		margin-top: 0.9em;
	}

	.mc-team {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.45em;
		font-size: 1.15em;
	}

	.mc-team img,
	.mc-blank {
		display: grid;
		width: 3.4em;
		height: 3.4em;
		place-items: center;
		object-fit: contain;
	}

	.mc-blank {
		background: rgba(255, 255, 255, 0.1);
		font-size: 1.3em;
	}

	.mc-score {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.25em;
		margin-top: auto;
		font-size: 1em;
	}

	.mc-score span:not(.mc-dash) {
		display: grid;
		width: 2.6em;
		height: 2.9em;
		place-items: center;
		background: var(--ml-mint);
		font-size: 1.6em;
		color: var(--ml-mint-ink);
	}

	.mc-dash {
		font-size: 1.6em;
		color: rgba(255, 255, 255, 0.5);
	}

	.mc-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 0.9em;
		background: var(--ml-mint);
		padding: 0.55em 2.2em 0.55em 1em;
		font-size: 0.85em;
		font-weight: 800;
		color: var(--ml-mint-ink);
		clip-path: polygon(0 0, 100% 0, 100% 100%, 2em 100%, 0 calc(100% - 2em));
		padding-left: 2.2em;
	}

	.mc-foot .display {
		font-size: 1.25em;
	}

	/* Champion cards: the same card in solid mint */
	.mlcard-champ {
		background: #070c18;
	}

	.mlcard-champ .mlcard-in {
		align-items: center;
		background: var(--ml-mint);
		color: var(--ml-mint-ink);
		text-align: center;
	}

	.mlcard-champ .mc-top {
		align-self: stretch;
	}

	.mlcard-champ .mc-logo {
		filter: brightness(0);
		opacity: 0.8;
	}

	.mlcard-champ .mc-gw {
		color: var(--ml-mint-ink);
	}

	.mc-crown {
		display: grid;
		width: 4.4em;
		height: 4.4em;
		place-items: center;
		margin-top: 1.3em;
		background: #070c18;
		color: var(--ml-mint);
		clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
	}

	.mc-count {
		font-size: 2em;
		width: 2.2em;
		height: 2.2em;
		margin-top: 0.65em;
	}

	.mc-role {
		margin-top: 1em;
		font-size: 0.85em;
		font-weight: 800;
	}

	.mc-name {
		margin-top: 0.15em;
		max-width: 100%;
		overflow: hidden;
		padding-inline: 0.4em;
		font-size: 2.6em;
		line-height: 1;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.mc-titles {
		margin-top: 0.35em;
		font-size: 0.85em;
		font-weight: 700;
	}

	.mlcard-champ .mc-foot {
		align-self: stretch;
		margin-top: auto;
		background: #070c18;
		color: var(--ml-mint);
	}

	@media (prefers-reduced-motion: reduce) {
		.photo img,
		.deal {
			animation: none;
		}

		.deal,
		.btn,
		.btn :global(svg) {
			transition: none;
		}
	}
</style>
