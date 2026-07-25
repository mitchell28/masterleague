<script lang="ts">
	import { page } from '$app/state';
	import {
		ArrowRight,
		CalendarDays,
		ChevronRight,
		Clock3,
		Crosshair,
		Medal,
		Target,
		Trophy,
		Users
	} from '@lucide/svelte';

	let { data } = $props();

	let user = $derived(page.data.user);
	let totalPredictions = $derived(data.totalPredictions ?? 0);
	let totalPlayers = $derived(data.totalPlayers ?? 0);
	let currentWeek = $derived(data.currentWeek ?? 1);
	let seasonState = $derived(data.seasonState ?? 'in-season');
	let isPreSeason = $derived(seasonState === 'pre-season');
	let displaySeason = $derived(data.currentSeason?.replace('-', '/') ?? '');

	let now = $state(Date.now());

	$effect(() => {
		const interval = setInterval(() => {
			now = Date.now();
		}, 60000);
		return () => clearInterval(interval);
	});

	let countdown = $derived.by(() => {
		if (!data.nextSeasonStart) return { days: 0, hours: 0, minutes: 0 };
		const difference = new Date(data.nextSeasonStart).getTime() - now;
		if (difference <= 0) return { days: 0, hours: 0, minutes: 0 };
		const totalMinutes = Math.floor(difference / 60000);
		return {
			days: Math.floor(totalMinutes / 1440),
			hours: Math.floor((totalMinutes % 1440) / 60),
			minutes: totalMinutes % 60
		};
	});

	let kickoffLabel = $derived(
		data.nextSeasonStart
			? new Date(data.nextSeasonStart).toLocaleDateString('en-GB', {
					weekday: 'short',
					day: 'numeric',
					month: 'long',
					year: 'numeric'
				})
			: ''
	);

	const scoringRules = [
		{
			points: '3',
			label: 'Exact score',
			detail: 'Call the full-time scoreline perfectly.',
			icon: Crosshair
		},
		{
			points: '1',
			label: 'Correct result',
			detail: 'Pick the right winner or a draw.',
			icon: Target
		},
		{
			points: '2× / 3×',
			label: 'Weekly multipliers',
			detail: 'Two selected fixtures raise the stakes.',
			icon: Medal
		}
	];
</script>

<svelte:head>
	<link rel="preload" as="image" href="/ogimage/Master-League-OG.png" />
</svelte:head>

<div class="home-shell overflow-hidden bg-[#080d19] text-white">
	<section class="hero relative isolate min-h-140 overflow-hidden border-b border-white/10">
		<img
			src="/ogimage/Master-League-OG.png"
			alt="Master League prediction app shown beside football action"
			class="absolute inset-0 h-full w-full object-cover object-[62%_center] sm:object-center"
			fetchpriority="high"
		/>
		<div class="absolute inset-0 bg-[#080d19]/45 sm:bg-[#080d19]/30"></div>
		<div class="hero-shade absolute inset-0"></div>

		<div
			class="relative mx-auto flex min-h-140 max-w-7xl items-end px-5 pb-10 sm:px-8 sm:pb-14 lg:min-h-162.5 lg:px-10 lg:pb-18"
		>
			<div class="hero-copy max-w-2xl">
				<div class="mb-5 flex flex-wrap items-center gap-3 text-xs font-semibold text-white/75">
					<span class="inline-flex items-center gap-2 border border-white/20 bg-black/25 px-3 py-2 backdrop-blur-sm">
						<span class="size-2 bg-accent"></span>
						{isPreSeason ? `${displaySeason} predictions open` : `${displaySeason} season live`}
					</span>
					<span class="hidden h-px w-8 bg-white/30 sm:block"></span>
					<span>Premier League score prediction</span>
				</div>

				<h1 class="font-display text-5xl leading-none font-black text-white sm:text-6xl lg:text-7xl">Master League</h1>
				<p class="mt-5 max-w-xl text-base leading-7 text-white/75 sm:text-lg">
					Predict every score, play your multipliers and turn a season of football knowledge into
					bragging rights.
				</p>

				<div class="mt-8 flex flex-col gap-3 sm:flex-row">
					<a
						href={user ? '/predictions' : '/auth/signup'}
						class="inline-flex min-h-12 items-center justify-center gap-2 bg-accent px-6 text-sm font-bold text-[#07120c] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
					>
						{user ? 'Make predictions' : 'Join the league'}
						<ArrowRight class="size-4" />
					</a>
					<a
						href={user ? '/leaderboard' : '/auth/login'}
						class="inline-flex min-h-12 items-center justify-center gap-2 border border-white/25 bg-black/25 px-6 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-white/50 hover:bg-black/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
					>
						{user ? 'View leaderboard' : 'Sign in'}
						<ChevronRight class="size-4" />
					</a>
				</div>
			</div>
		</div>
	</section>

	<section aria-label="Season overview" class="border-b border-white/10 bg-[#0c1323]">
		<div class="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-white/10 sm:grid-cols-4 sm:divide-y-0">
			<div class="min-h-28 px-5 py-5 sm:px-7">
				<p class="text-xs font-semibold text-white/40 uppercase">Season</p>
				<p class="font-display mt-2 text-xl font-black text-white">{displaySeason}</p>
				<p class="mt-1 text-xs text-accent">{isPreSeason ? 'Predictions open' : 'In progress'}</p>
			</div>
			<div class="min-h-28 px-5 py-5 sm:px-7">
				<p class="text-xs font-semibold text-white/40 uppercase">Gameweek</p>
				<p class="font-display mt-2 text-xl font-black text-white">{isPreSeason ? '01' : String(currentWeek).padStart(2, '0')}</p>
				<p class="mt-1 text-xs text-white/45">of 38</p>
			</div>
			<div class="min-h-28 px-5 py-5 sm:px-7">
				<p class="text-xs font-semibold text-white/40 uppercase">Community</p>
				<p class="font-display mt-2 text-xl font-black text-white">{totalPlayers}</p>
				<p class="mt-1 text-xs text-white/45">players competing</p>
			</div>
			<div class="min-h-28 px-5 py-5 sm:px-7">
				<p class="text-xs font-semibold text-white/40 uppercase">Predictions</p>
				<p class="font-display mt-2 text-xl font-black text-white">{totalPredictions.toLocaleString()}</p>
				<p class="mt-1 text-xs text-white/45">scores submitted</p>
			</div>
		</div>
	</section>

	{#if isPreSeason}
		<section class="border-b border-white/10 bg-accent text-[#07120c]">
			<div class="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-10">
				<div class="max-w-lg">
					<div class="mb-2 flex items-center gap-2 text-xs font-bold uppercase">
						<CalendarDays class="size-4" />
						{kickoffLabel}
					</div>
					<h2 class="font-display text-2xl font-black sm:text-3xl">The new season is nearly here.</h2>
					<p class="mt-2 text-sm text-[#07120c]/70">Week one is ready. Get your scores in before the first whistle.</p>
				</div>
				<div class="grid grid-cols-3 border border-[#07120c]/25">
					{#each [
						{ label: 'Days', value: countdown.days },
						{ label: 'Hours', value: countdown.hours },
						{ label: 'Minutes', value: countdown.minutes }
					] as unit (unit.label)}
						<div class="min-w-0 border-r border-[#07120c]/20 px-2 py-3 text-center last:border-r-0 sm:min-w-28 sm:px-4">
							<p class="font-display text-2xl font-black tabular-nums">{String(unit.value).padStart(2, '0')}</p>
							<p class="mt-1 text-[10px] font-bold uppercase opacity-60">{unit.label}</p>
						</div>
					{/each}
				</div>
			</div>
		</section>
	{/if}

	<section class="border-b border-white/10 bg-[#080d19]">
		<div class="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
			<div class="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">
				<div>
					<p class="mb-3 text-xs font-bold text-accent uppercase">The scoring system</p>
					<h2 class="font-display text-3xl font-black text-white sm:text-4xl">Simple picks. Long season. No hiding place.</h2>
					<p class="mt-5 max-w-md leading-7 text-white/55">Submit before kick-off, follow every result and watch the table move across all 38 gameweeks.</p>

					<a href="/predictions" class="mt-8 inline-flex items-center gap-2 text-sm font-bold text-accent hover:text-white">
						Open this week's fixtures
						<ArrowRight class="size-4" />
					</a>
				</div>

				<div class="border-t border-white/15">
					{#each scoringRules as rule (rule.label)}
						{@const Icon = rule.icon}
						<div class="grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 border-b border-white/15 py-6 sm:grid-cols-[7rem_1fr_auto]">
							<p class="font-display text-2xl font-black text-white sm:text-3xl">{rule.points}</p>
							<div>
								<h3 class="text-base font-bold text-white">{rule.label}</h3>
								<p class="mt-1 text-sm text-white/45">{rule.detail}</p>
							</div>
							<Icon class="size-5 text-accent" />
						</div>
					{/each}
				</div>
			</div>
		</div>
	</section>

	<section class="bg-[#101827]">
		<div class="mx-auto grid max-w-7xl lg:grid-cols-2">
			<a href="/predictions" class="group border-b border-white/10 px-5 py-10 transition hover:bg-white/4 sm:px-8 lg:border-r lg:border-b-0 lg:px-10 lg:py-14">
				<div class="flex items-start justify-between gap-8">
					<div>
						<Clock3 class="mb-5 size-6 text-[#ff7568]" />
						<p class="text-xs font-bold text-white/40 uppercase">Your next move</p>
						<h2 class="font-display mt-2 text-2xl font-black text-white sm:text-3xl">Make the call before kick-off.</h2>
						<p class="mt-3 max-w-md text-sm leading-6 text-white/50">Lock in every score and decide where your bonus points can do the most damage.</p>
					</div>
					<ArrowRight class="mt-1 size-5 shrink-0 text-white/30 transition group-hover:translate-x-1 group-hover:text-accent" />
				</div>
			</a>

			<a href="/leaderboard" class="group px-5 py-10 transition hover:bg-white/4 sm:px-8 lg:px-10 lg:py-14">
				<div class="flex items-start justify-between gap-8">
					<div>
						<Trophy class="mb-5 size-6 text-accent" />
						<p class="text-xs font-bold text-white/40 uppercase">League position</p>
						<h2 class="font-display mt-2 text-2xl font-black text-white sm:text-3xl">See who actually knows football.</h2>
						<p class="mt-3 max-w-md text-sm leading-6 text-white/50">Track weekly points, compare predictions and follow every change in the table.</p>
					</div>
					<ArrowRight class="mt-1 size-5 shrink-0 text-white/30 transition group-hover:translate-x-1 group-hover:text-accent" />
				</div>
			</a>
		</div>
	</section>

	{#if !user}
		<section class="border-t border-white/10 bg-[#080d19] px-5 py-16 sm:px-8 sm:py-20">
			<div class="mx-auto flex max-w-4xl flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
				<div>
					<div class="mb-3 flex items-center gap-2 text-xs font-bold text-accent uppercase">
						<Users class="size-4" />
						Free to join
					</div>
					<h2 class="font-display text-3xl font-black text-white">Your name belongs on the table.</h2>
					<p class="mt-3 text-white/50">Create an account and start with gameweek one.</p>
				</div>
				<a href="/auth/signup" class="inline-flex min-h-12 shrink-0 items-center gap-2 bg-white px-6 text-sm font-bold text-[#080d19] transition hover:bg-accent">
					Create account
					<ArrowRight class="size-4" />
				</a>
			</div>
		</section>
	{/if}
</div>

<style>
	.home-shell :global(h1),
	.home-shell :global(h2),
	.home-shell :global(h3) {
		letter-spacing: 0;
	}

	.hero-shade {
		background:
			linear-gradient(90deg, rgba(8, 13, 25, 0.98) 0%, rgba(8, 13, 25, 0.76) 42%, rgba(8, 13, 25, 0.08) 76%),
			linear-gradient(0deg, rgba(8, 13, 25, 0.9) 0%, transparent 45%);
	}

	.hero-copy {
		animation: hero-enter 650ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
	}

	@keyframes hero-enter {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@media (max-width: 639px) {
		.hero-shade {
			background:
				linear-gradient(90deg, rgba(8, 13, 25, 0.95) 0%, rgba(8, 13, 25, 0.62) 72%, rgba(8, 13, 25, 0.3) 100%),
				linear-gradient(0deg, rgba(8, 13, 25, 0.96) 0%, rgba(8, 13, 25, 0.1) 70%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hero-copy {
			animation: none;
		}
	}
</style>