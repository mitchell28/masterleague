<script lang="ts">
	import { untrack } from 'svelte';
	import { RefreshCw } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { Team, Prediction } from '$lib/server/db/schema';
	import type { Fixture as BaseFixture } from '$lib/server/db/schema';
	import PredictionCardV2 from '../components/PredictionCardV2.svelte';
	import { usePredictions } from '../hooks/usePredictions.svelte.js';
	import { useAutosave } from '../hooks/useAutosave.svelte.js';

	// Extended Fixture type with canPredict property
	type Fixture = BaseFixture & {
		canPredict?: boolean;
		isPastWeek?: boolean;
		isLive?: boolean;
	};

	// Type for our page data to ensure it matches server return type
	interface PredictionsPageData {
		fixtures: Fixture[];
		teams: Record<string, Team>;
		predictions: Record<string, Prediction & { home: number; away: number }>;
		isPastWeek: boolean;
		lastUpdated: string;
		currentWeek: number;
		week: number;
	}

	// Using runes for page data
	let { data, form } = $props<{
		data: PredictionsPageData;
		form?: {
			success: boolean;
			message?: string;
			fixtures?: Fixture[];
			updated?: number;
			live?: number;
			rateLimited?: boolean;
		};
	}>();

	// svelte-ignore state_referenced_locally
	const initialData = data;
	// svelte-ignore state_referenced_locally
	const initialForm = form;

	// Initialize the predictions hook with all functionality
	const {
		state: predictionsState,
		derived: predictionsInfo,
		updatePrediction,
		updateComponentData: updatePredictionsData,
		isPredictionInvalid,
		manualRefresh
	} = usePredictions(initialData, initialForm);

	// Predictions save as they change; the Save button below sends them straight away
	const autosave = useAutosave({
		values: () => predictionsState.predictionValues,
		week: () => predictionsInfo.weekParam,
		initiallySaved: () => Object.keys(initialData.predictions ?? {}),
		restore: (fixtureId, value) => {
			const fixture = predictionsState.fixtures.find((f) => f.id === fixtureId);
			const current = predictionsState.predictionValues[fixtureId];
			if (!fixture?.canPredict || !current) return false;
			// Already on the server: nothing to put back
			if (
				current.home === value.home &&
				current.away === value.away &&
				predictionsInfo.predictions?.[fixtureId]
			) {
				return false;
			}
			updatePrediction(fixtureId, value.home, value.away);
			return true;
		},
		onError: (message) => toast.error(message, { duration: 5000 })
	});

	function changePrediction(fixtureId: string, home: number, away: number) {
		const current = predictionsState.predictionValues[fixtureId];
		// The card reports its value even when nothing changed; only save real changes or first picks
		if (current && current.home === home && current.away === away && autosave.isSaved(fixtureId)) {
			return;
		}
		updatePrediction(fixtureId, home, away);
		autosave.queue(fixtureId);
	}

	// A new week starts with a clean save state
	let savedForWeek = untrack(() => data.week);
	$effect(() => {
		const latest = data;
		if (latest.week !== savedForWeek) {
			savedForWeek = latest.week;
			untrack(() => {
				// Load the new week's matches first so unsaved picks can be put back on them
				updatePredictionsData(latest);
				autosave.reset(Object.keys(latest.predictions ?? {}));
			});
		}
	});

	let unpickedCount = $derived(
		predictionsState.fixtures.filter(
			(f) => f.canPredict && !autosave.isSaved(f.id) && !autosave.isPending(f.id)
		).length
	);

	let canPredictAny = $derived(
		!predictionsInfo.isPastWeek && predictionsState.fixtures.some((f) => f.canPredict)
	);

	// The Save button only sends scores the player has set: an untouched 0–0 stays "Not picked yet"
	// until it's changed or kept, so it never claims everything is saved while matches are unpicked.
	let saveLabel = $derived(
		autosave.sending
			? 'SAVING...'
			: autosave.unsaved
				? `SAVE ${autosave.unsaved} ${autosave.unsaved === 1 ? 'PREDICTION' : 'PREDICTIONS'}`
				: unpickedCount === 0
					? 'ALL SAVED'
					: predictionsState.fixtures.some((f) => f.canPredict && autosave.isSaved(f.id))
						? 'ALL CHANGES SAVED'
						: 'SAVE PREDICTIONS'
	);

	/** The Save button: send waiting changes now rather than after the autosave delay. */
	async function saveNow() {
		const count = autosave.unsaved;
		await autosave.flush();
		// Failures already show their own toast
		if (autosave.status === 'saved') {
			toast.success(count === 1 ? 'Prediction saved' : `${count} predictions saved`);
		}
	}

	// Sync state whenever the server sends new data (week change, polling invalidate, navigation)
	// so fixture scores and statuses never stay frozen at their first-load values
	$effect(() => {
		const latestData = data;
		// untrack so the state writes inside don't re-trigger this effect
		untrack(() => updatePredictionsData(latestData));
	});


	// Effect to show toast for rate limiting
	$effect(() => {
		if (form?.rateLimited) {
			toast.warning('Football API rate limit reached. Using cached data.', {
				duration: 5000
			});
		}
	});

	$effect(() => {
		if (predictionsState.showError && predictionsState.errorMessage) {
			toast.error(predictionsState.errorMessage, {
				duration: 4000
			});
		}
	});

	// Auto-check for past week updates (not just on reload)
	let pastWeekCheckTimer: number | null = null;

	$effect(() => {
		// Clear existing timer
		if (pastWeekCheckTimer) {
			clearTimeout(pastWeekCheckTimer);
		}

		// Only check past weeks automatically
		if (predictionsInfo.isPastWeek) {
			// Check immediately, then every 2 minutes for past week updates
			const checkForUpdates = async () => {
				try {
					const response = await fetch(`?/checkPastWeekUpdates`, {
						method: 'POST',
						body: new FormData()
					});

					if (response.ok) {
						const result = await response.json();
						if (result.hasUpdates) {
							toast.info('New scores available for this week', {
								duration: 4000,
								action: {
									label: 'Refresh',
									onClick: () => window.location.reload()
								}
							});
						}
					}
				} catch (error) {
					// Silently fail - don't spam user with errors
					console.log('Past week check failed:', error);
				}
			};

			// Check immediately
			checkForUpdates();

			// Then check every 2 minutes
			pastWeekCheckTimer = setInterval(checkForUpdates, 120000) as any;
		}

		// Cleanup function
		return () => {
			if (pastWeekCheckTimer) {
				clearTimeout(pastWeekCheckTimer);
				pastWeekCheckTimer = null;
			}
		};
	});
</script>

<!-- Live matches indicator with clean design -->
{#if predictionsInfo.hasLiveFixtures && predictionsInfo.isCurrentWeek}
	<div class="relative mb-6">
		<div
			class="relative h-[90px] w-full overflow-hidden border-b-4 border-red-500 bg-gradient-to-r from-red-900/50 to-red-700/30"
		>
			<!-- Red top bar -->
			<div class="flex h-[18px] w-full items-center justify-center bg-red-500">
				<span class="text-xs font-bold text-white">LIVE MATCHES</span>
			</div>

			<!-- Content -->
			<div class="relative flex h-full items-center justify-between px-6 pt-3 pb-4">
				<div class="flex items-center gap-3">
					<span class="relative flex h-4 w-4">
						<span
							class="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75"
						></span>
						<span class="relative inline-flex h-4 w-4 rounded-full bg-red-600"></span>
					</span>
					<div class="flex flex-col">
						<span class="font-semibold text-red-100">Auto-updating scores</span>
						{#if predictionsState.isPolling}
							<span class="text-xs text-red-200">
								Last update: {new Date(predictionsState.lastPollTime).toLocaleTimeString()}
							</span>
						{/if}
					</div>
				</div>
				<button
					onclick={manualRefresh}
					class="flex items-center gap-2 rounded bg-red-800/50 px-3 py-2 text-xs text-red-100 hover:bg-red-800"
					disabled={predictionsState.isUpdating}
					title="Refresh scores now"
				>
					<RefreshCw size={14} class={predictionsState.isUpdating ? 'animate-spin' : ''} />
					<span>Refresh</span>
				</button>
			</div>
		</div>
	</div>
{/if}

{#if !predictionsState.fixtures?.length}
	<div class="relative mb-6">
		<div
			class="relative h-[120px] w-full overflow-hidden border-b-6 border-slate-500 bg-slate-800/50"
		>
			<!-- No fixtures top bar -->
			<div class="flex h-[20px] w-full items-center justify-center bg-slate-500">
				<span class="font-bold text-black">NO FIXTURES</span>
			</div>

			<!-- Content -->
			<div class="relative flex h-full items-center justify-center px-6 pt-4 pb-4">
				<p class="text-center text-lg text-white">
					No fixtures found for Week {predictionsInfo.weekParam}.
				</p>
			</div>
		</div>
	</div>
{:else}
	<!-- Main predictions form -->
	<div class="my-8 w-full">
		<div class="space-y-6">
			{#if canPredictAny}
				<div
					class="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300"
					aria-live="polite"
				>
					<p>
						{#if autosave.status === 'saving'}
							Saving…
						{:else if autosave.status === 'error'}
							<span class="text-red-400">
								Couldn't save. {autosave.unsaved
									? 'Press Save to try again.'
									: 'Change a score to try again.'}
							</span>
						{:else if autosave.status === 'saved'}
							<span class="text-accent">All changes saved</span>
						{:else}
							Scores save as soon as you change them.
						{/if}
					</p>
					{#if unpickedCount > 0}
						<p class="text-slate-400">
							{unpickedCount} {unpickedCount === 1 ? 'match' : 'matches'} not picked yet
						</p>
					{/if}
				</div>
			{/if}

			<!-- Grid to display match predictions - with optimized keyed each -->
			<div class="grid grid-cols-1 items-center justify-center gap-8 lg:grid-cols-2">
				{#each predictionsState.fixtures as fixture (fixture.id)}
					{@const unpicked =
						fixture.canPredict &&
						!predictionsInfo.isPastWeek &&
						!autosave.isSaved(fixture.id) &&
						!autosave.isPending(fixture.id)}
					<div class="flex h-full flex-col gap-2">
					<PredictionCardV2
						{fixture}
						homeTeam={predictionsInfo.teams[fixture.homeTeamId]}
						awayTeam={predictionsInfo.teams[fixture.awayTeamId]}
						prediction={predictionsState.predictionValues[fixture.id] ?? undefined}
						isInvalid={isPredictionInvalid(fixture.id)}
						onUpdate={(home, away) => changePrediction(fixture.id, home, away)}
						readOnly={!fixture.canPredict}
						isPastWeek={predictionsInfo.isPastWeek}
					/>
					{#if unpicked}
						{@const value = predictionsState.predictionValues[fixture.id]}
						<div class="flex items-center justify-between gap-3 px-1 text-sm text-slate-400">
							<span>Not picked yet</span>
							<button
								type="button"
								class="text-accent font-semibold hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
								onclick={() => changePrediction(fixture.id, value?.home ?? 0, value?.away ?? 0)}
							>
								Keep {value?.home ?? 0}–{value?.away ?? 0}
							</button>
						</div>
					{/if}
					</div>
				{/each}
			</div>

			{#if canPredictAny}
				<div class="mt-8 flex justify-end">
					<button
						type="button"
						class="bg-accent hover:bg-accent/80 font-display focus-visible:outline-accent px-8 py-3 font-medium text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
						disabled={autosave.unsaved === 0 || autosave.sending}
						onclick={saveNow}
					>
						{saveLabel}
					</button>
				</div>
			{/if}

			{#if predictionsInfo.isPastWeek}
				<div class="relative mt-8">
					<div
						class="relative h-[60px] w-full overflow-hidden border-b-2 border-slate-400 bg-slate-800/30"
					>
						<!-- Past week top bar -->
						<div class="flex h-[12px] w-full items-center justify-center bg-slate-400">
							<span class="text-xs font-bold text-black">PAST WEEK</span>
						</div>

						<!-- Content -->
						<div class="relative flex h-full items-center justify-center px-6 pt-2 pb-4">
							<span class="text-sm text-slate-400 italic">
								Viewing past predictions - no changes allowed
							</span>
						</div>
					</div>
				</div>
			{/if}
		</div>
	</div>
{/if}
