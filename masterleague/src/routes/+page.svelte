<script lang="ts">
	import '$lib/styles/app-look.css';
	import { page } from '$app/state';
	import {
		ArrowRight,
		Bell,
		Check,
		ChevronDown,
		History,
		ListOrdered,
		Radio,
		Trophy,
		Users
	} from '@lucide/svelte';
	import LandingHero from '$lib/components/landing/LandingHero.svelte';
	import LandingJoin from '$lib/components/landing/LandingJoin.svelte';
	import ChampionRoll from '$lib/components/landing/ChampionRoll.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import { reveal } from '$lib/actions/reveal';
	import { useViewerTimeZone } from '$lib/hooks/useViewerTimeZone.svelte';
	import { formatInTimeZone } from '$lib/utils/datetime';
	import { endYearOf, legendsFrom, seasonName, withLatestWinner } from '$lib/hall-of-fame';
	import type { LandingFixture } from './+page.server';

	let { data } = $props();

	let user = $derived(page.data.user);
	let totalPredictions = $derived(data.totalPredictions ?? 0);
	let currentWeek = $derived(page.data.currentWeek ?? 1);

	// Champions: the static roll plus last season's winner from the database (off-season only)
	let roll = $derived(
		withLatestWinner(page.data.previousSeasonPodium?.[0]?.name, endYearOf(page.data.previousSeason))
	);
	let champion = $derived(roll[0]);
	let legends = $derived(legendsFrom(roll));
	let firstSeason = $derived(roll[roll.length - 1].year);

	const viewerTimeZone = useViewerTimeZone();

	let now = $state(Date.now());
	$effect(() => {
		const interval = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(interval);
	});

	let fixtures = $derived(
		(data.upcomingFixtures ?? []).filter((f: LandingFixture) => new Date(f.matchDate).getTime() > now)
	);
	let nextWeek = $derived(fixtures[0]?.weekId ?? currentWeek);

	function kickoffTime(iso: string) {
		return formatInTimeZone(iso, viewerTimeZone.current, { hour: '2-digit', minute: '2-digit' });
	}
	function kickoffDay(iso: string) {
		return formatInTimeZone(iso, viewerTimeZone.current, {
			weekday: 'short',
			day: 'numeric',
			month: 'short'
		});
	}

	const shortNumber = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });

	/* ---------- Scoring examples: one pick, three ways it can end ---------- */

	const examplePick = { home: 2, away: 1 };
	const scoringExamples = [
		{ points: 3, title: 'Exact score', final: { home: 2, away: 1 }, text: 'Called it to the goal.' },
		{ points: 1, title: 'Right result', final: { home: 1, away: 0 }, text: 'Right winner, wrong score.' },
		{ points: 0, title: 'Wrong result', final: { home: 1, away: 1 }, text: 'Nothing this time.' }
	];


	const appPoints = [
		'Pick every score in a few taps',
		'A reminder before each deadline',
		'Live points while the games are on',
		'The same account as the website'
	];

	/* ---------- Content ---------- */

	const steps = [
		{
			title: 'Join the league',
			text: "Create an account and you're in the main league straight away. Start a private group for your mates as well if you like."
		},
		{
			title: 'Call every score',
			text: 'Pick a scoreline for every match in the gameweek. Change your mind as often as you want until 30 minutes before kick-off.'
		},
		{
			title: 'Climb the table',
			text: 'Points land as the results come in. Whoever has the most after 38 gameweeks is champion and goes on the roll.'
		}
	];

	let features = $derived([
		{
			icon: Radio,
			title: 'Live scores',
			text: 'Scores update during matches, so you can watch your points move while the games are on.'
		},
		{
			icon: ListOrdered,
			title: 'League table',
			text: 'Weekly points and the overall race, updated after every result.'
		},
		{
			icon: Users,
			title: 'Private groups',
			text: 'Start a group, invite your mates with a code and run your own table alongside the main one.'
		},
		{
			icon: Bell,
			title: 'Reminders',
			text: "An email nudge when you've still got matches to pick before the deadline."
		},
		{
			icon: History,
			title: 'Your record',
			text: 'Every pick you have made, week by week, with the points each one scored.'
		},
		{
			icon: Trophy,
			title: 'Hall of Fame',
			text: `Every champion since ${seasonName(firstSeason)}, and the all-time count of titles.`
		}
	]);

	const faqs = [
		{
			q: 'When do predictions lock?',
			a: 'Each match locks 30 minutes before its own kick-off. Matches later in the gameweek stay open until their deadline, so you can leave the Sunday games until Sunday.'
		},
		{
			q: 'How are points scored?',
			a: 'Three points for the exact score, one point for the right result (home win, away win or draw) and nothing otherwise. Multiplier matches multiply those points.'
		},
		{
			q: 'What are multipliers?',
			a: 'Two matches each gameweek are worth double or triple points. They are marked on the fixtures, so you know where a bold call pays off most.'
		},
		{
			q: 'Do I need to press save?',
			a: 'No. Your scores save as soon as you change them.'
		},
		{
			q: 'Can I play with just my mates?',
			a: 'Yes. Create a private group and share its invite code. Your picks count in your group and in the main league at the same time.'
		},
		{
			q: 'When is the champion decided?',
			a: 'After the last gameweek of the Premier League season. The player with the most points is champion and joins the Hall of Fame.'
		}
	];
</script>

<svelte:head>
	<title>Master League | Premier League score predictions since 2004</title>
</svelte:head>

<div class="ml home">
	<LandingHero
		{user}
		{fixtures}
		{kickoffTime}
		{kickoffDay}
		{firstSeason}
		{champion}
		{legends}
	/>

	<LandingJoin
		{user}
		{nextWeek}
		season={data.currentSeason?.replace('-', '/') ?? ''}
		players={data.totalPlayers ?? 0}
		champions={roll.length}
		{firstSeason}
	/>

	<!-- How it works -->
	<section id="how-it-works" class="band" aria-labelledby="how-title">
		<div class="ml-frame">
			<div class="section-head centred">
				<h2 id="how-title" class="section-title" use:reveal>How it works</h2>
				<p class="section-lede" use:reveal={80}>Three steps, every gameweek, all season long.</p>
			</div>
			<ol class="steps">
				{#each steps as s, i (s.title)}
					<li class="step-card" use:reveal={i * 90}>
						<span class="step-num display" aria-hidden="true">{i + 1}</span>
						<h3 class="step-title">{s.title}</h3>
						<p class="step-text">{s.text}</p>
					</li>
				{/each}
			</ol>
		</div>
	</section>

	<!-- Scoring -->
	<section class="band band-raised" aria-labelledby="scoring-title">
		<div class="ml-frame">
			<div class="section-head centred">
				<h2 id="scoring-title" class="section-title" use:reveal>How points work</h2>
				<p class="section-lede" use:reveal={80}>
					Say you pick Arsenal to beat Chelsea {examplePick.home}–{examplePick.away}. Here is what
					that pick earns.
				</p>
			</div>

			<ol class="points">
				{#each scoringExamples as ex, i (ex.title)}
					<li class="point glass" use:reveal={i * 90}>
						<p class="point-value display">
							<span class="tabular">{ex.points}</span>
							<span class="point-unit">{ex.points === 1 ? 'point' : 'points'}</span>
						</p>
						<h3 class="point-title">{ex.title}</h3>
						<div class="scoreline">
							<div>
								<span class="scoreline-label">Your pick</span>
								<span class="scoreline-score display tabular">{examplePick.home}–{examplePick.away}</span>
							</div>
							<div>
								<span class="scoreline-label">Full time</span>
								<span class="scoreline-score display tabular">{ex.final.home}–{ex.final.away}</span>
							</div>
						</div>
						<p class="point-text">{ex.text}</p>
					</li>
				{/each}
			</ol>

			<div class="multipliers" use:reveal={120}>
				<div class="multiplier-badges" aria-hidden="true">
					<span class="display">2×</span>
					<span class="display">3×</span>
				</div>
				<div>
					<h3 class="multipliers-title">Multiplier matches</h3>
					<p class="multipliers-text">
						Two matches each gameweek are worth double or triple. An exact score on a 3× match is
						9 points, so that is where a bold call pays off.
					</p>
				</div>
			</div>
		</div>
	</section>

	<!-- Features -->
	<section class="band" aria-labelledby="features-title">
		<div class="ml-frame">
			<div class="section-head centred">
				<h2 id="features-title" class="section-title" use:reveal>Everything for matchday</h2>
				<p class="section-lede" use:reveal={80}>
					From the first pick in August to the final whistle in May.
				</p>
			</div>
			<ul class="features">
				{#each features as f, i (f.title)}
					{@const Icon = f.icon}
					<li class="feature glass" use:reveal={(i % 3) * 90}>
						<Icon class="feature-icon size-7" />
						<h3 class="feature-title">{f.title}</h3>
						<p class="feature-text">{f.text}</p>
					</li>
				{/each}
			</ul>
		</div>
	</section>

	<!-- Champions -->
	<ChampionRoll {roll} {legends} />

	<!-- Mobile app -->
	<section class="band band-raised app" aria-labelledby="app-title">
		<div class="ml-frame split">
			<div>
				<p class="soon" use:reveal>Coming soon</p>
				<h2 id="app-title" class="section-title" use:reveal={60}>The app is on its way</h2>
				<p class="section-lede" use:reveal={120}>
					Master League for iPhone and Android. Everything you do here, in your pocket.
				</p>
				<ul class="app-points" use:reveal={180}>
					{#each appPoints as point (point)}
						<li><Check class="size-5 app-check" />{point}</li>
					{/each}
				</ul>
				{#if !user}
					<p class="app-note" use:reveal={220}>
						Sign up on the website now and the same account will work in the app.
					</p>
					<div class="actions" use:reveal={260}>
						<a href="/auth/signup" class="pill pill-white">
							Create your account
							<ArrowRight class="size-5" />
						</a>
					</div>
				{/if}
			</div>

			<div class="phone-wrap" use:reveal={120}>
				<div class="phone">
					<div class="phone-screen">
						<span class="phone-island" aria-hidden="true"></span>
						<img
							src="/app/welcome-screen.webp"
							alt="The Master League app's welcome screen: Call every score. Beat your mates."
							width="720"
							height="1564"
							loading="lazy"
						/>
					</div>
				</div>
			</div>
		</div>
	</section>

	<!-- FAQ -->
	<section class="band" aria-labelledby="faq-title">
		<div class="ml-frame split faq">
			<div>
				<h2 id="faq-title" class="section-title" use:reveal>Questions</h2>
				<p class="section-lede" use:reveal={80}>The short answers to what new players ask most.</p>
			</div>
			<div class="faq-list" use:reveal={120}>
				{#each faqs as item, i (item.q)}
					<details open={i === 0}>
						<summary class="focusable">
							{item.q}
							<ChevronDown class="faq-chev size-5" />
						</summary>
						<p>{item.a}</p>
					</details>
				{/each}
			</div>
		</div>
	</section>

	<!-- Call to action -->
	<section class="cta" aria-labelledby="cta-title">
		<div class="ml-frame cta-inner">
			<div>
				<h2 id="cta-title" class="cta-title" use:reveal>
					{user ? `Gameweek ${nextWeek} is open` : 'Get your name on the roll'}
				</h2>
				<p class="cta-lede" use:reveal={80}>
					{user
						? 'Get your scores in before the first kick-off.'
						: `Free to join. Start with gameweek ${nextWeek}.`}
				</p>
			</div>
			<a href={user ? '/predictions' : '/auth/signup'} class="pill pill-dark" use:reveal={140}>
				{user ? 'Make your predictions' : 'Create your account'}
				<ArrowRight class="size-5" />
			</a>
		</div>
	</section>

	<SiteFooter />
</div>

<style>
	.home {
		/* Cancel the layout's padding so the bands meet the header and the bottom of the page */
		margin-block: -80px;
	}

	@media (min-width: 640px) {
		.home {
			margin-block: -104px;
		}
	}

	/* ---------- How it works ---------- */

	.steps {
		margin-top: 64px;
		display: grid;
		gap: 48px;
	}

	@media (min-width: 900px) {
		.steps {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.step-num {
		display: grid;
		width: 64px;
		height: 64px;
		place-items: center;
		background: var(--ml-mint);
		color: var(--ml-mint-ink);
		font-size: 30px;
		font-weight: 800;
		clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px));
	}

	.step-title {
		margin-top: 28px;
		font-size: calc(32px * var(--ml-head, 1));
	}

	.step-text {
		margin-top: 14px;
		max-width: 36ch;
		line-height: 1.6;
		color: var(--ml-soft);
	}

	/* ---------- Scoring ---------- */

	.points {
		margin-top: 64px;
		display: grid;
		gap: 16px;
	}

	@media (min-width: 900px) {
		.points {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.point {
		padding: clamp(28px, 3vw, 40px);
	}

	.point-value {
		display: flex;
		align-items: baseline;
		gap: 12px;
		font-size: clamp(72px, 8vw, 112px);
		line-height: 0.9;
		color: var(--ml-mint);
	}

	.point-unit {
		font-size: 20px;
		letter-spacing: 0.02em;
	}

	.point-title {
		margin-top: 20px;
		font-size: calc(30px * var(--ml-head, 1));
	}

	.scoreline {
		margin-top: 24px;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}

	.scoreline div {
		display: flex;
		flex-direction: column;
		gap: 4px;
		background: rgba(255, 255, 255, 0.06);
		padding: 12px 14px;
	}

	.scoreline-label {
		font-size: 13px;
		font-weight: 600;
		opacity: 0.75;
	}

	.scoreline-score {
		font-size: 28px;
	}

	.point-text {
		margin-top: 18px;
		color: var(--ml-soft);
	}

	.multipliers {
		margin-top: 16px;
		display: grid;
		gap: 24px;
		align-items: center;
		background: #080d19;
		padding: clamp(28px, 3vw, 40px);
		clip-path: polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 26px 100%, 0 calc(100% - 26px));
	}

	@media (min-width: 768px) {
		.multipliers {
			grid-template-columns: auto minmax(0, 1fr);
			gap: 40px;
		}
	}

	.multiplier-badges {
		display: flex;
		gap: 10px;
	}

	.multiplier-badges span {
		display: grid;
		width: 88px;
		height: 88px;
		place-items: center;
		background: var(--ml-mint-soft);
		font-size: 34px;
		color: var(--ml-mint);
		clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px));
	}

	.multiplier-badges span:last-child {
		background: var(--ml-mint);
		color: var(--ml-mint-ink);
	}

	.multipliers-title {
		font-size: calc(30px * var(--ml-head, 1));
	}

	.multipliers-text {
		margin-top: 10px;
		max-width: 60ch;
		line-height: 1.6;
		color: var(--ml-soft);
	}

	/* ---------- Features ---------- */

	.features {
		margin-top: 64px;
		display: grid;
		gap: 16px;
	}

	@media (min-width: 700px) {
		.features {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (min-width: 1024px) {
		.features {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.feature {
		padding: 32px;
		transition: transform 180ms var(--ml-ease);
	}

	.feature:hover {
		transform: translateY(-4px);
	}

	.feature :global(.feature-icon) {
		color: var(--ml-mint);
	}

	.feature-title {
		margin-top: 22px;
		font-size: calc(24px * var(--ml-head, 1));
	}

	.feature-text {
		margin-top: 10px;
		line-height: 1.6;
		color: var(--ml-soft);
	}

	/* ---------- Mobile app ---------- */

	.soon {
		display: inline-flex;
		margin-bottom: 20px;
		background: var(--ml-mint);
		padding: 8px 14px;
		font-size: 15px;
		font-weight: 700;
		color: var(--ml-mint-ink);
		clip-path: polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%);
	}

	.app-points {
		margin-top: 32px;
		display: grid;
		gap: 14px;
	}

	.app-points li {
		display: flex;
		align-items: center;
		gap: 12px;
		font-size: 18px;
		font-weight: 600;
	}

	.app-points :global(.app-check) {
		flex-shrink: 0;
		color: var(--ml-mint);
	}

	.app-note {
		margin-top: 28px;
		color: var(--ml-soft);
	}

	.phone-wrap {
		display: flex;
		justify-content: center;
	}

	/* The real app, in a phone frame */
	.phone {
		width: min(320px, 100%);
		border-radius: 52px;
		background: #1b1f27;
		padding: 11px;
		box-shadow:
			inset 0 0 0 2px #2c3240,
			0 40px 80px rgba(0, 0, 0, 0.5);
	}

	.phone-screen {
		position: relative;
		overflow: hidden;
		border-radius: 41px;
		background: #031a10;
	}

	.phone-screen img {
		display: block;
		width: 100%;
		height: auto;
	}

	.phone-island {
		position: absolute;
		top: 11px;
		left: 50%;
		width: 31%;
		height: 26px;
		transform: translateX(-50%);
		border-radius: 999px;
		background: #000;
	}

	/* ---------- FAQ ---------- */

	.faq {
		align-items: start;
	}

	.faq-list details {
		border-bottom: 1px solid var(--ml-divider);
	}

	.faq-list details:first-child {
		border-top: 1px solid var(--ml-divider);
	}

	.faq-list summary {
		display: flex;
		cursor: pointer;
		list-style: none;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 24px 0;
		font-size: 20px;
		font-weight: 700;
	}

	.faq-list summary::-webkit-details-marker {
		display: none;
	}

	.faq-list summary:hover {
		color: var(--ml-mint);
	}

	.faq-list summary :global(.faq-chev) {
		flex-shrink: 0;
		color: var(--ml-faint);
		transition: transform 200ms var(--ml-ease);
	}

	.faq-list details[open] summary :global(.faq-chev) {
		transform: rotate(180deg);
		color: var(--ml-mint);
	}

	.faq-list details p {
		max-width: 60ch;
		padding-bottom: 24px;
		line-height: 1.6;
		color: var(--ml-soft);
	}

	@media (prefers-reduced-motion: reduce) {
		.feature {
			transition: none;
		}

		.feature:hover {
			transform: none;
		}
	}
</style>
