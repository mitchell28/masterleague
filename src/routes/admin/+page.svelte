<script lang="ts">
	import { toast } from 'svelte-sonner';
	import {
		RefreshCw,
		Calculator,
		Trophy,
		AlertTriangle,
		Play,
		Database,
		Settings,
		Users,
		BarChart3,
		Clock,
		UserPlus,
		UserX,
		LoaderCircle,
		Shuffle,
		Zap,
		Lock
	} from '@lucide/svelte';
	import { useViewerTimeZone } from '$lib/hooks/useViewerTimeZone.svelte';
	import { formatInTimeZone } from '$lib/utils/datetime';

	// Kickoff times are shown in the viewer's own time zone
	const viewerTimeZone = useViewerTimeZone();

	// State management for various admin operations
	let loadingStates = $state({
		recalculatePoints: false,
		checkMissingFixtures: false,
		updateLiveScores: false,
		updateLeaderboard: false,
		recreateLeaderboard: false,
		healthCheck: false,
		predictionsUpdate: false,
		fixtureSchedule: false
	});

	// Signup toggle state
	let signupsEnabled = $state<boolean | null>(null);
	let signupsToggling = $state(false);

	// Fetch initial signup state
	async function fetchSignupState() {
		try {
			const res = await fetch('/api/admin/signup-toggle');
			const data = await res.json();
			signupsEnabled = data.enabled;
		} catch {
			signupsEnabled = true;
		}
	}

	// Toggle signup state
	async function toggleSignups() {
		if (signupsToggling) return;
		signupsToggling = true;

		try {
			const res = await fetch('/api/admin/signup-toggle', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ enabled: !signupsEnabled })
			});
			const data = await res.json();
			if (data.success) {
				signupsEnabled = data.enabled;
				toast.success(data.message, { duration: 4000 });
			} else {
				toast.error('Failed to update sign-up setting', { duration: 4000 });
			}
		} catch {
			toast.error('Failed to update sign-up setting', { duration: 4000 });
		} finally {
			signupsToggling = false;
		}
	}

	$effect(() => {
		fetchSignupState();
	});

	// Admin function to recalculate all points
	async function recalculateAllPoints() {
		if (loadingStates.recalculatePoints) return;

		loadingStates.recalculatePoints = true;

		try {
			const response = await fetch('/api/admin/recalculate-points', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' }
			});

			const result = await response.json();

			if (result.success) {
				toast.success(result.message, { duration: 5000 });
			} else {
				toast.error(result.message, { duration: 5000 });
			}
		} catch (error) {
			console.error('Failed to recalculate points:', error);
			toast.error('Failed to recalculate points. Please try again.', { duration: 4000 });
		} finally {
			loadingStates.recalculatePoints = false;
		}
	}

	// Admin function to check for missing fixtures
	async function checkMissingFixtures() {
		if (loadingStates.checkMissingFixtures) return;

		loadingStates.checkMissingFixtures = true;

		try {
			const response = await fetch('/api/cron/finished-fixtures-checker', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ force: true, debug: true })
			});

			const result = await response.json();

			if (result.success) {
				toast.success(result.message, { duration: 5000 });
			} else {
				toast.error(result.message || 'Failed to check missing fixtures', { duration: 5000 });
			}
		} catch (error) {
			console.error('Failed to check missing fixtures:', error);
			toast.error('Failed to check missing fixtures. Please try again.', { duration: 4000 });
		} finally {
			loadingStates.checkMissingFixtures = false;
		}
	}

	// Admin function to update live scores
	async function updateLiveScores() {
		if (loadingStates.updateLiveScores) return;

		loadingStates.updateLiveScores = true;

		try {
			const response = await fetch('/api/cron/live-scores-updater', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ force: true })
			});

			const result = await response.json();

			if (result.success) {
				toast.success(result.message, { duration: 5000 });
			} else {
				toast.error(result.message || 'Failed to update live scores', { duration: 5000 });
			}
		} catch (error) {
			console.error('Failed to update live scores:', error);
			toast.error('Failed to update live scores. Please try again.', { duration: 4000 });
		} finally {
			loadingStates.updateLiveScores = false;
		}
	}

	// Admin function to update leaderboard
	async function updateLeaderboard() {
		if (loadingStates.updateLeaderboard) return;

		loadingStates.updateLeaderboard = true;

		try {
			const response = await fetch('/api/update-leaderboard', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' }
			});

			const result = await response.json();

			if (result.success) {
				toast.success(result.message, { duration: 5000 });
			} else {
				toast.error(result.message || 'Failed to update leaderboard', { duration: 5000 });
			}
		} catch (error) {
			console.error('Failed to update leaderboard:', error);
			toast.error('Failed to update leaderboard. Please try again.', { duration: 4000 });
		} finally {
			loadingStates.updateLeaderboard = false;
		}
	}

	// Admin function to recreate leaderboard from scratch
	async function recreateLeaderboard() {
		if (loadingStates.recreateLeaderboard) return;

		loadingStates.recreateLeaderboard = true;

		try {
			const response = await fetch('/api/update-leaderboard', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					all: true,
					force: true
				})
			});

			const result = await response.json();

			if (result.success) {
				toast.success(result.message + ' (Force recalculation complete)', { duration: 5000 });
			} else {
				toast.error(result.message || 'Failed to recreate leaderboard', { duration: 5000 });
			}
		} catch (error) {
			console.error('Failed to recreate leaderboard:', error);
			toast.error('Failed to recreate leaderboard. Please try again.', { duration: 4000 });
		} finally {
			loadingStates.recreateLeaderboard = false;
		}
	}

	// Admin function for health check
	async function runHealthCheck() {
		if (loadingStates.healthCheck) return;

		loadingStates.healthCheck = true;

		try {
			const response = await fetch('/api/cron/health', {
				method: 'GET' // Use GET to retrieve health status
			});

			const result = await response.json();

			if (result.success) {
				toast.success(
					`Health check passed: ${result.healthPercentage}% healthy (${result.healthyJobs}/${result.totalJobs} jobs)`,
					{ duration: 5000 }
				);
			} else {
				toast.warning('Health check completed with warnings', { duration: 4000 });
			}
		} catch (error) {
			console.error('Health check failed:', error);
			toast.error('Health check failed. Please investigate.', { duration: 4000 });
		} finally {
			loadingStates.healthCheck = false;
		}
	}

	// Admin function to trigger predictions update
	async function triggerPredictionsUpdate() {
		if (loadingStates.predictionsUpdate) return;

		loadingStates.predictionsUpdate = true;

		try {
			const response = await fetch('/api/cron/predictions-update?force=true', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' }
			});

			const result = await response.json();

			if (result.success) {
				toast.success(result.message || 'Predictions update completed successfully', {
					duration: 5000
				});
			} else {
				toast.error(result.message || 'Failed to update predictions', { duration: 5000 });
			}
		} catch (error) {
			console.error('Failed to trigger predictions update:', error);
			toast.error('Failed to trigger predictions update. Please try again.', { duration: 4000 });
		} finally {
			loadingStates.predictionsUpdate = false;
		}
	}

	// Admin function to check fixture schedule
	async function checkFixtureSchedule() {
		if (loadingStates.fixtureSchedule) return;

		loadingStates.fixtureSchedule = true;

		try {
			const response = await fetch('/api/cron/fixture-schedule', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ force: true })
			});

			const result = await response.json();

			if (result.success) {
				toast.success(result.message, { duration: 5000 });
			} else {
				toast.error(result.message || 'Failed to check fixture schedule', { duration: 5000 });
			}
		} catch (error) {
			console.error('Failed to check fixture schedule:', error);
			toast.error('Failed to check fixture schedule. Please try again.', { duration: 4000 });
		} finally {
			loadingStates.fixtureSchedule = false;
		}
	}

	// ── Multiplier re-roll ──────────────────────────────────────────────────────

	type MultiplierFixture = {
		id: string;
		homeTeam: string;
		awayTeam: string;
		matchDate: string;
		status: string;
		pointsMultiplier: number;
	};

	let multiplierWeek = $state<number>(1);
	let multiplierFixtures = $state<MultiplierFixture[]>([]);
	let multiplierCanReroll = $state(false);
	let multiplierEarliestKickoff = $state<string | null>(null);
	let multiplierLoading = $state(false);
	let multiplierRerolling = $state(false);

	async function fetchWeekMultipliers(week: number) {
		multiplierLoading = true;
		try {
			const res = await fetch(`/admin/reroll-multipliers?week=${week}`);
			const data = await res.json();
			multiplierFixtures = data.fixtures ?? [];
			multiplierCanReroll = data.canReroll ?? false;
			multiplierEarliestKickoff = data.earliestKickoff ?? null;
		} catch {
			toast.error('Failed to load fixtures for this week', { duration: 4000 });
		} finally {
			multiplierLoading = false;
		}
	}

	async function rerollMultipliers() {
		if (multiplierRerolling || !multiplierCanReroll) return;
		multiplierRerolling = true;
		try {
			const res = await fetch('/admin/reroll-multipliers', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ week: multiplierWeek })
			});
			const data = await res.json();
			if (data.success) {
				multiplierFixtures = data.fixtures ?? [];
				const triple = data.triple;
				const double = data.double;
				toast.success(
					`Re-rolled! 3× ${triple?.homeTeam} v ${triple?.awayTeam} · 2× ${double?.homeTeam} v ${double?.awayTeam}`,
					{ duration: 6000 }
				);
			} else {
				toast.error(data.message ?? 'Re-roll failed', { duration: 5000 });
			}
		} catch {
			toast.error('Re-roll failed. Please try again.', { duration: 4000 });
		} finally {
			multiplierRerolling = false;
		}
	}

	$effect(() => {
		if (multiplierWeek) fetchWeekMultipliers(multiplierWeek);
	});
</script>

<div class="mx-auto">
	<!-- Main Header with clean geometric design and mobile responsive layout -->
	<div class="relative mb-4 sm:mb-6">
		<div class="font-display w-full overflow-hidden bg-slate-900">
			<!-- Main Header Content -->
			<div class="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
				<!-- Mobile Layout: Stack vertically -->
				<div class="flex flex-col gap-4 sm:hidden">
					<div class="text-center">
						<h1 class="text-2xl font-bold text-white">Admin Panel</h1>
						<div class="mt-2 flex flex-col items-center gap-2">
							<span class="text-xs font-medium text-slate-300">
								System Administration & Management
							</span>
						</div>
					</div>
				</div>

				<!-- Desktop Layout: Side by side -->
				<div class="hidden sm:block">
					<div class="mb-3 flex items-center justify-between">
						<div>
							<h1 class="text-3xl font-bold text-white lg:text-4xl">Admin Panel</h1>
							<div class="mt-2 flex items-center gap-3">
								<span class="text-sm font-medium text-slate-300">
									System Administration & Management
								</span>
							</div>
						</div>
						<div class="flex items-center gap-4 text-base text-slate-400">
							<div class="flex items-center gap-2">
								<Settings size={18} />
								<span>Admin Tools</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="mx-auto max-w-6xl px-4 sm:px-6">
		<!-- Admin sections organized by category -->

		<!-- Points & Scoring Section -->
		<div class="mb-6 overflow-hidden bg-slate-800/50">
			<div class="border-b border-slate-700/60 bg-slate-900/30 px-4 py-4 sm:px-6">
				<div class="flex items-center gap-3">
					<Calculator class="text-blue-400" size={20} />
					<h2 class="text-lg font-semibold text-white">Points & Scoring</h2>
				</div>
				<p class="mt-1 text-sm text-slate-400">Manage scoring calculations and point systems</p>
			</div>
			<div class="grid gap-4 p-4 sm:grid-cols-3 sm:p-6">
				<button
					onclick={recalculateAllPoints}
					disabled={loadingStates.recalculatePoints}
					class="flex items-center gap-3 bg-blue-600 px-4 py-3 text-left transition-all duration-200 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<RefreshCw
						size={18}
						class={loadingStates.recalculatePoints ? 'animate-spin text-white' : 'text-blue-100'}
					/>
					<div>
						<div class="font-medium text-white">
							{loadingStates.recalculatePoints ? 'Recalculating...' : 'Recalculate All Points'}
						</div>
						<div class="text-xs text-blue-200">
							Recalculate points for all users and predictions
						</div>
					</div>
				</button>

				<button
					onclick={updateLeaderboard}
					disabled={loadingStates.updateLeaderboard}
					class="flex items-center gap-3 bg-purple-600 px-4 py-3 text-left transition-all duration-200 hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<Trophy
						size={18}
						class={loadingStates.updateLeaderboard ? 'animate-spin text-white' : 'text-purple-100'}
					/>
					<div>
						<div class="font-medium text-white">
							{loadingStates.updateLeaderboard ? 'Updating...' : 'Update Leaderboard'}
						</div>
						<div class="text-xs text-purple-200">Refresh leaderboard rankings and statistics</div>
					</div>
				</button>

				<button
					onclick={recreateLeaderboard}
					disabled={loadingStates.recreateLeaderboard}
					class="flex items-center gap-3 bg-indigo-600 px-4 py-3 text-left transition-all duration-200 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<RefreshCw
						size={18}
						class={loadingStates.recreateLeaderboard ? 'animate-spin text-white' : 'text-indigo-100'}
					/>
					<div>
						<div class="font-medium text-white">
							{loadingStates.recreateLeaderboard ? 'Recreating...' : 'Recreate Leaderboard'}
						</div>
						<div class="text-xs text-indigo-200">Force rebuild all leaderboards from scratch</div>
					</div>
				</button>
			</div>
		</div>

		<!-- Fixtures & Scores Section -->
		<div class="mb-6 overflow-hidden bg-slate-800/50">
			<div class="border-b border-slate-700/60 bg-slate-900/30 px-4 py-4 sm:px-6">
				<div class="flex items-center gap-3">
					<BarChart3 class="text-green-400" size={20} />
					<h2 class="text-lg font-semibold text-white">Fixtures & Scores</h2>
				</div>
				<p class="mt-1 text-sm text-slate-400">Manage fixture data and live score updates</p>
			</div>
			<div class="grid gap-4 p-4 sm:grid-cols-3 sm:p-6">
				<button
					onclick={checkMissingFixtures}
					disabled={loadingStates.checkMissingFixtures}
					class="flex items-center gap-3 bg-orange-600 px-4 py-3 text-left transition-all duration-200 hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<AlertTriangle
						size={18}
						class={loadingStates.checkMissingFixtures
							? 'animate-spin text-white'
							: 'text-orange-100'}
					/>
					<div>
						<div class="font-medium text-white">
							{loadingStates.checkMissingFixtures ? 'Checking...' : 'Check Missing Fixtures'}
						</div>
						<div class="text-xs text-orange-200">Find and update fixtures missing scores</div>
					</div>
				</button>

				<button
					onclick={updateLiveScores}
					disabled={loadingStates.updateLiveScores}
					class="flex items-center gap-3 bg-red-600 px-4 py-3 text-left transition-all duration-200 hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<Play
						size={18}
						class={loadingStates.updateLiveScores ? 'animate-spin text-white' : 'text-red-100'}
					/>
					<div>
						<div class="font-medium text-white">
							{loadingStates.updateLiveScores ? 'Updating...' : 'Update Live Scores'}
						</div>
						<div class="text-xs text-red-200">Force update all live match scores</div>
					</div>
				</button>

				<button
					onclick={checkFixtureSchedule}
					disabled={loadingStates.fixtureSchedule}
					class="flex items-center gap-3 bg-amber-600 px-4 py-3 text-left transition-all duration-200 hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<Clock
						size={18}
						class={loadingStates.fixtureSchedule ? 'animate-spin text-white' : 'text-amber-100'}
					/>
					<div>
						<div class="font-medium text-white">
							{loadingStates.fixtureSchedule ? 'Checking...' : 'Check Fixture Schedule'}
						</div>
						<div class="text-xs text-amber-200">Check for fixture schedule changes</div>
					</div>
				</button>
			</div>
		</div>

		<!-- System & Maintenance Section -->
		<div class="mb-6 overflow-hidden bg-slate-800/50">
			<div class="border-b border-slate-700/60 bg-slate-900/30 px-4 py-4 sm:px-6">
				<div class="flex items-center gap-3">
					<Database class="text-indigo-400" size={20} />
					<h2 class="text-lg font-semibold text-white">System & Maintenance</h2>
				</div>
				<p class="mt-1 text-sm text-slate-400">System health checks and maintenance operations</p>
			</div>
			<div class="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
				<button
					onclick={runHealthCheck}
					disabled={loadingStates.healthCheck}
					class="flex items-center gap-3 bg-teal-600 px-4 py-3 text-left transition-all duration-200 hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<Database
						size={18}
						class={loadingStates.healthCheck ? 'animate-spin text-white' : 'text-teal-100'}
					/>
					<div>
						<div class="font-medium text-white">
							{loadingStates.healthCheck ? 'Checking...' : 'System Health Check'}
						</div>
						<div class="text-xs text-teal-200">Run comprehensive system health check</div>
					</div>
				</button>

				<button
					onclick={triggerPredictionsUpdate}
					disabled={loadingStates.predictionsUpdate}
					class="flex items-center gap-3 bg-emerald-600 px-4 py-3 text-left transition-all duration-200 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<Users
						size={18}
						class={loadingStates.predictionsUpdate ? 'animate-spin text-white' : 'text-emerald-100'}
					/>
					<div>
						<div class="font-medium text-white">
							{loadingStates.predictionsUpdate ? 'Updating...' : 'Update Predictions'}
						</div>
						<div class="text-xs text-emerald-200">Trigger predictions update process</div>
					</div>
				</button>
			</div>
		</div>

		<!-- User Management Section -->
		<div class="mb-6 overflow-hidden bg-slate-800/50">
			<div class="border-b border-slate-700/60 bg-slate-900/30 px-4 py-4 sm:px-6">
				<div class="flex items-center gap-3">
					<Users class="text-cyan-400" size={20} />
					<h2 class="text-lg font-semibold text-white">User Management</h2>
				</div>
				<p class="mt-1 text-sm text-slate-400">
					Manage users, roles, bans, sessions and impersonation
				</p>
			</div>
			<div class="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
				<a
					href="/admin/users"
					class="flex items-center gap-3 bg-cyan-600 px-4 py-3 text-left transition-all duration-200 hover:bg-cyan-700"
				>
					<Users size={18} class="text-cyan-100" />
					<div>
						<div class="font-medium text-white">Manage Users</div>
						<div class="text-xs text-cyan-200">
							View, ban, set roles, impersonate or delete users
						</div>
					</div>
				</a>

				<!-- Sign-ups Toggle -->
				<button
					onclick={toggleSignups}
					disabled={signupsToggling || signupsEnabled === null}
					class="flex items-center gap-3 px-4 py-3 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 {signupsEnabled ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}"
				>
					{#if signupsToggling}
						<LoaderCircle size={18} class="animate-spin text-white" />
					{:else if signupsEnabled}
						<UserPlus size={18} class="text-emerald-100" />
					{:else}
						<UserX size={18} class="text-rose-100" />
					{/if}
					<div>
						<div class="font-medium text-white">
							{#if signupsEnabled === null}
								Loading…
							{:else if signupsToggling}
								Updating…
							{:else if signupsEnabled}
								Sign-ups Open
							{:else}
								Sign-ups Closed
							{/if}
						</div>
						<div class="text-xs {signupsEnabled ? 'text-emerald-200' : 'text-rose-200'}">
							{signupsEnabled ? 'Click to prevent new registrations' : 'Click to allow new registrations'}
						</div>
					</div>
				</button>
			</div>
		</div>

		<!-- Fixture Multipliers Section -->
		<div class="mb-6 border border-white/10 bg-white/5 p-4 sm:p-6">
			<div class="mb-4 flex items-center gap-3">
				<div class="rounded-lg bg-accent/20 p-2">
					<Shuffle class="text-accent" size={20} />
				</div>
				<div>
					<h2 class="text-lg font-semibold text-white">Fixture Multipliers</h2>
					<p class="text-sm text-white/50">Re-randomise the 2× and 3× bonus fixtures for a gameweek (locked once any match kicks off)</p>
				</div>
			</div>

			<!-- Week Selector -->
			<div class="mb-4 flex items-center gap-3">
				<label for="multiplier-week" class="text-sm font-medium text-white/70 whitespace-nowrap">Gameweek</label>
				<select
					id="multiplier-week"
					bind:value={multiplierWeek}
					class="rounded border border-white/20 bg-white/10 px-3 py-1.5 text-sm text-white focus:border-accent focus:outline-none"
				>
					{#each Array.from({ length: 38 }, (_, i) => i + 1) as w}
						<option value={w}>Week {w}</option>
					{/each}
				</select>
				{#if multiplierLoading}
					<LoaderCircle class="animate-spin text-white/40" size={16} />
				{/if}
			</div>

			<!-- Fixtures List -->
			{#if multiplierFixtures.length > 0}
				<div class="mb-4 space-y-2">
					{#each multiplierFixtures as fixture}
						<div class="flex items-center justify-between rounded border border-white/10 bg-white/5 px-3 py-2">
							<span class="text-sm text-white">
								{fixture.homeTeam} <span class="text-white/40">v</span> {fixture.awayTeam}
							</span>
							<div class="flex items-center gap-2">
								{#if fixture.pointsMultiplier === 3}
									<span class="flex items-center gap-1 rounded bg-yellow-500/20 px-2 py-0.5 text-xs font-bold text-yellow-300">
										<Zap size={11} />3×
									</span>
								{:else if fixture.pointsMultiplier === 2}
									<span class="flex items-center gap-1 rounded bg-purple-500/20 px-2 py-0.5 text-xs font-bold text-purple-300">
										<Zap size={11} />2×
									</span>
								{/if}
								<span class="text-xs text-white/30">
									{formatInTimeZone(fixture.matchDate, viewerTimeZone.current, { weekday: 'short', day: 'numeric', month: 'short' })}
								</span>
							</div>
						</div>
					{/each}
				</div>

				<!-- Lock Status -->
				<div class="mb-4 flex items-center gap-2 rounded border px-3 py-2 text-sm {multiplierCanReroll ? 'border-green-600/40 bg-green-900/20 text-green-300' : 'border-red-600/40 bg-red-900/20 text-red-300'}">
					{#if multiplierCanReroll}
						<Shuffle size={14} />
						<span>Re-roll available — first kick-off {multiplierEarliestKickoff ? formatInTimeZone(multiplierEarliestKickoff, viewerTimeZone.current, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</span>
					{:else}
						<Lock size={14} />
						<span>Locked — week has started or no upcoming fixtures</span>
					{/if}
				</div>
			{:else if !multiplierLoading}
				<p class="mb-4 text-sm text-white/40">No fixtures found for week {multiplierWeek}.</p>
			{/if}

			<!-- Re-roll Button -->
			<button
				onclick={rerollMultipliers}
				disabled={!multiplierCanReroll || multiplierRerolling || multiplierLoading}
				class="flex items-center gap-2 rounded bg-accent px-4 py-2 text-sm font-semibold text-black transition hover:bg-accent/80 disabled:cursor-not-allowed disabled:opacity-40"
			>
				{#if multiplierRerolling}
					<LoaderCircle class="animate-spin" size={16} />
					Re-rolling…
				{:else}
					<Shuffle size={16} />
					Re-roll Multipliers
				{/if}
			</button>
		</div>

		<!-- Warning Notice -->
		<div class="mb-8 border border-yellow-600/50 bg-yellow-900/20 p-4">
			<div class="flex items-start gap-3">
				<AlertTriangle class="mt-0.5 shrink-0 text-yellow-400" size={20} />
				<div>
					<h3 class="font-medium text-yellow-200">Admin Actions Warning</h3>
					<p class="mt-1 text-sm text-yellow-300">
						These are powerful administrative functions that can affect all users and data. Use with
						caution and ensure you understand the impact of each action before proceeding.
					</p>
				</div>
			</div>
		</div>
	</div>
</div>
