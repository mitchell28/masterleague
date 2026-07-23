<script lang="ts">
	import { page } from '$app/state';
	import {
		ArrowRight,
		Target,
		TrendingUp,
		Trophy,
		Users,
		ClipboardList,
		Calendar
	} from '@lucide/svelte';

	let { data } = $props();

	let user = $derived(page.data.user);
	let totalPredictions = $derived(data.totalPredictions ?? 0);
	let totalPlayers = $derived(data.totalPlayers ?? 0);
	let seasonState = $derived(data.seasonState ?? 'in-season');
	let isPreSeason = $derived(seasonState === 'pre-season');
	let displaySeason = $derived((data.currentSeason ?? '2026-27').replace('-', '/'));

	// Live countdown to kickoff — recomputed reactively as `now` ticks every minute
	let now = $state(Date.now());

	$effect(() => {
		const interval = setInterval(() => {
			now = Date.now();
		}, 60000);
		return () => clearInterval(interval);
	});

	let countdown = $derived.by(() => {
		if (!data.nextSeasonStart) return { days: 0, hours: 0, minutes: 0 };
		const diff = new Date(data.nextSeasonStart).getTime() - now;
		if (diff <= 0) return { days: 0, hours: 0, minutes: 0 };
		const totalMinutes = Math.floor(diff / 60000);
		return {
			days: Math.floor(totalMinutes / 1440),
			hours: Math.floor((totalMinutes % 1440) / 60),
			minutes: totalMinutes % 60
		};
	});

	const kickoffLabel = $derived(
		data.nextSeasonStart
			? new Date(data.nextSeasonStart).toLocaleDateString('en-GB', {
					weekday: 'long',
					day: 'numeric',
					month: 'long',
					year: 'numeric'
				})
			: ''
	);

	const howItWorks = [
		{
			icon: ClipboardList,
			title: 'Predict',
			description: 'Submit your score prediction for every fixture before kick-off each gameweek.'
		},
		{
			icon: Target,
			title: 'Score Points',
			description:
				'Earn 3 points for an exact scoreline, 1 for the correct outcome. Use your multipliers wisely.'
		},
		{
			icon: TrendingUp,
			title: 'Climb the Table',
			description: 'Points stack up across the season. Track your rank on the live leaderboard.'
		}
	];
</script>

<style>
	/* CSS-based animations for better performance */
	@keyframes fadeInUp {
		from {
			opacity: 0;
			transform: translateY(20px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.animate-fade-in-up {
		animation: fadeInUp 0.6s ease-out forwards;
	}

	.animate-fade-in {
		animation: fadeIn 0.8s ease-out forwards;
	}

	.delay-100 {
		animation-delay: 0.1s;
		opacity: 0;
	}
	.delay-200 {
		animation-delay: 0.2s;
		opacity: 0;
	}
	.delay-300 {
		animation-delay: 0.3s;
		opacity: 0;
	}
</style>

<!-- Hero Section with Football Pitch Aesthetic -->
<div class="relative overflow-hidden">
	<!-- Animated Football Pitch Lines Background -->
	<div class="pointer-events-none absolute inset-0 animate-fade-in">
		<!-- Center circle -->
		<div
			class="absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 md:h-96 md:w-96"
		></div>
		<div
			class="absolute top-1/2 left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/20"
		></div>

		<!-- Horizontal pitch lines -->
		<div
			class="absolute top-1/2 right-0 left-0 h-px -translate-y-1/2 bg-linear-to-r from-transparent via-white/10 to-transparent"
		></div>

		<!-- Vertical accent lines -->
		<div
			class="absolute top-0 bottom-0 left-1/4 w-px bg-linear-to-b from-transparent via-white/5 to-transparent"
		></div>
		<div
			class="absolute top-0 right-1/4 bottom-0 w-px bg-linear-to-b from-transparent via-white/5 to-transparent"
		></div>
	</div>

	<!-- Main Content -->
	<div class="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 -mt-20">
		<div class="container mx-auto max-w-6xl">
			<!-- Badge -->
			<div class="mb-8 flex justify-center">
				<div class="inline-flex items-center gap-2 border border-white/10 bg-white/5 px-4 py-2">
					<span class="relative flex h-2 w-2">
						<span
							class="bg-accent absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
						></span>
						<span class="bg-accent relative inline-flex h-2 w-2 rounded-full"></span>
					</span>
					<span class="text-sm font-medium text-white/80">
						{isPreSeason
							? `Season ${displaySeason} Kicks Off Soon`
							: `Season ${displaySeason} is Live`}
					</span>
				</div>
			</div>

			<!-- Title -->
			<div class="animate-fade-in-up mb-6 text-center delay-100">
				<h1
					class="text-5xl font-black tracking-tight sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl"
				>
					<span
						class="block bg-linear-to-r from-white via-white to-white/60 bg-clip-text text-transparent"
					>
						PREDICT.
					</span>
					<span
						class="from-accent via-accent block bg-linear-to-r to-emerald-400 bg-clip-text text-transparent"
					>
						COMPETE.
					</span>
					<span
						class="block bg-linear-to-r from-white/60 via-white to-white bg-clip-text text-transparent"
					>
						DOMINATE.
					</span>
				</h1>
			</div>

			<!-- Subtitle -->
			<div class="animate-fade-in-up mb-10 text-center delay-200">
				<p class="mx-auto max-w-2xl text-lg font-light text-white/70 sm:text-xl md:text-2xl">
					Join the ultimate Premier League prediction arena. Test your football IQ against friends
					and climb the leaderboard.
				</p>
			</div>

			<!-- CTA Buttons -->
			<div class="animate-fade-in-up flex flex-wrap items-center justify-center gap-4 delay-300">
				{#if user}
					<a
						href="/predictions"
						class="bg-accent inline-flex items-center gap-2 px-8 py-3.5 text-sm font-semibold text-black transition-opacity hover:opacity-90 sm:text-base"
					>
						Make Your Predictions
						<ArrowRight class="h-4 w-4" />
					</a>
					<a
						href="/leaderboard"
						class="inline-flex items-center gap-2 border border-white/10 bg-white/5 px-8 py-3.5 text-sm font-semibold text-white/80 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white sm:text-base"
					>
						<Trophy class="h-4 w-4" />
						View Leaderboard
					</a>
				{:else}
					<a
						href="/auth/signup"
						class="bg-accent inline-flex items-center gap-2 px-8 py-3.5 text-sm font-semibold text-black transition-opacity hover:opacity-90 sm:text-base"
					>
						Get Started Free
						<ArrowRight class="h-4 w-4" />
					</a>
					<a
						href="/auth/login"
						class="inline-flex items-center gap-2 border border-white/10 bg-white/5 px-8 py-3.5 text-sm font-semibold text-white/80 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white sm:text-base"
					>
						Log In
					</a>
				{/if}
			</div>
		</div>
	</div>
</div>

<!-- Kickoff Countdown -->
{#if isPreSeason}
	<div class="relative border-t border-white/10 px-4 py-20">
		<div class="container mx-auto max-w-2xl text-center">
			<h2 class="font-display mb-3 text-3xl font-black text-white sm:text-4xl md:text-5xl">
				Kickoff Is Coming
			</h2>
			<p class="mx-auto mb-10 max-w-lg text-white/50">
				Get your account set up now so you're ready to predict from gameweek one.
			</p>

			<div
				class="mx-auto inline-grid max-w-sm grid-cols-3 gap-3 border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
			>
				{#each [{ label: 'Days', value: countdown.days }, { label: 'Hours', value: countdown.hours }, { label: 'Minutes', value: countdown.minutes }] as unit (unit.label)}
					<div class="flex flex-col items-center gap-1">
						<span class="font-display text-4xl font-black text-white tabular-nums"
							>{String(unit.value).padStart(2, '0')}</span
						>
						<span class="text-xs font-medium tracking-widest text-white/40 uppercase"
							>{unit.label}</span
						>
					</div>
				{/each}
			</div>
			<p class="mt-4 flex items-center justify-center gap-1.5 text-sm text-white/40">
				<Calendar class="h-4 w-4" />
				Kick-off: {kickoffLabel}
			</p>
		</div>
	</div>
{/if}

<!-- How It Works -->
<div class="relative border-t border-white/10 px-4 py-20">
	<div class="container mx-auto max-w-6xl">
		<div class="mb-14 text-center">
			<h2 class="font-display mb-3 text-3xl font-black text-white sm:text-4xl md:text-5xl">
				How It Works
			</h2>
			<p class="mx-auto max-w-xl text-white/50">
				Three simple steps stand between you and the top of the table.
			</p>
		</div>

		<div class="grid gap-6 sm:grid-cols-3">
			{#each howItWorks as step, i (step.title)}
				{@const Icon = step.icon}
				<div class="border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
					<div
						class="bg-accent/10 text-accent mb-4 inline-flex h-11 w-11 items-center justify-center"
					>
						<Icon class="h-5 w-5" />
					</div>
					<h3 class="mb-2 text-lg font-bold text-white">{i + 1}. {step.title}</h3>
					<p class="text-sm leading-relaxed text-white/50">{step.description}</p>
				</div>
			{/each}
		</div>
	</div>
</div>

<!-- Stats / Social Proof -->
<div class="relative border-t border-white/10 px-4 py-20">
	<div class="container mx-auto max-w-4xl">
		<div class="grid gap-6 sm:grid-cols-3">
			<div class="border border-white/10 bg-white/5 p-8 text-center backdrop-blur-sm">
				<Users class="text-accent mx-auto mb-3 h-6 w-6" />
				<p class="font-display text-4xl font-black text-white">{totalPlayers}+</p>
				<p class="mt-1 text-sm text-white/50">Players Competing</p>
			</div>
			<div class="border border-white/10 bg-white/5 p-8 text-center backdrop-blur-sm">
				<Target class="text-accent mx-auto mb-3 h-6 w-6" />
				<p class="font-display text-4xl font-black text-white">
					{totalPredictions.toLocaleString()}+
				</p>
				<p class="mt-1 text-sm text-white/50">Predictions Made</p>
			</div>
			<div class="border border-white/10 bg-white/5 p-8 text-center backdrop-blur-sm">
				<Trophy class="text-accent mx-auto mb-3 h-6 w-6" />
				<p class="font-display text-4xl font-black text-white">38</p>
				<p class="mt-1 text-sm text-white/50">Gameweeks a Season</p>
			</div>
		</div>
	</div>
</div>

<!-- Final CTA -->
{#if !user}
	<div class="relative border-t border-white/10 px-4 py-20">
		<div class="container mx-auto max-w-2xl text-center">
			<h2 class="font-display mb-4 text-3xl font-black text-white sm:text-4xl">
				Ready to prove you know football?
			</h2>
			<p class="mb-8 text-white/50">
				It's free to join. Create an account and get your first predictions in before the next
				gameweek deadline.
			</p>
			<a
				href="/auth/signup"
				class="bg-accent inline-flex items-center gap-2 px-8 py-3.5 text-sm font-semibold text-black transition-opacity hover:opacity-90 sm:text-base"
			>
				Get Started Free
				<ArrowRight class="h-4 w-4" />
			</a>
		</div>
	</div>
{/if}
