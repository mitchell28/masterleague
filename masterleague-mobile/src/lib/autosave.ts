/**
 * Saves picks on their own. Mounted once (the tabs layout) so Home and Predict never send the same
 * pick twice; the Save button on Predict goes through here too (stores/predictions.ts requestSave).
 *
 *  - Waits until the player stops tapping for a moment, then sends only picks that differ from
 *    what the server has.
 *  - Tapping Save sends at once, without waiting for the quiet period, and confirms with a toast
 *    (automatic saves stay quiet). Offline, it says the picks will send when the signal's back.
 *  - Saves straight away when the app goes to the background.
 *  - On success it writes the new picks into the cached gameweek before clearing the drafts, so the
 *    old saved score never flashes back while the refetch is on its way.
 *  - A pick changed again while a save is in flight keeps its newer value and is sent next.
 *  - Offline, picks stay in the outbox (kept on the phone, see stores/predictions.ts) with status
 *    'queued' and no toast; they go out as soon as the connection is back. A save that fails for
 *    lack of signal is retried on its own, with a growing pause.
 *  - A server error (5xx) is retried a couple of times the same way, then reported once.
 *  - Any other failure keeps the drafts (the screen still shows them) and a toast says so; the next
 *    change or return to the app tries again.
 *  - The server saves a batch all or nothing. If it names matches that have closed (409) or no longer
 *    exist (404), those drafts can never save, so they're dropped (one toast) and the rest go again.
 */
import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useRef } from 'react';
import { AppState } from 'react-native';
import { toast } from 'sonner-native';

import { ApiError } from '@/lib/api';
import { savedPredictions, type Prediction } from '@/lib/fixtures';
import { haptics } from '@/lib/haptics';
import { useGameweek, useSavePredictions, writePicksToCache } from '@/lib/queries';
import { usePredictions } from '@/stores/predictions';

const QUIET_MS = 700;
/** The server takes at most this many picks per request; any more go in the next save. */
const MAX_BATCH = 20;
/** Pause before each automatic retry; the last one repeats. */
export const RETRY_MS = [2_000, 5_000, 15_000, 30_000];
/** A server error is tried this many times in a row before the player is told. */
const SERVER_TRIES = 3;

export function usePredictionAutosave() {
	const queryClient = useQueryClient();
	const gameweek = useGameweek(null);
	const mutation = useSavePredictions();
	const drafts = usePredictions((s) => s.drafts);
	const saveRequest = usePredictions((s) => s.saveRequest);
	/** The last Save tap handled; starts at the current one so remounting doesn't save again. */
	const lastRequest = useRef(saveRequest);
	const inFlight = useRef(false);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	/** Failed attempts in a row (network or server), for the retry pause. */
	const failures = useRef(0);

	/** Runs the latest `flush` (set below); the timers call it through this. */
	const wake = useRef<() => void>(() => {});

	const stopRetry = () => {
		if (retryTimer.current) clearTimeout(retryTimer.current);
		retryTimer.current = null;
	};
	/** Saves after the quiet period, restarting it if one is already running. */
	const schedule = () => {
		if (timer.current) clearTimeout(timer.current);
		timer.current = setTimeout(() => wake.current(), QUIET_MS);
	};
	const scheduleRetry = (pause: number) => {
		retryTimer.current = setTimeout(() => {
			retryTimer.current = null;
			wake.current();
		}, pause);
	};

	// Effect events always see the latest gameweek and mutation without re-running the effects.
	// `manual`: the player tapped Save, so say how it went even when it went fine.
	const flush = useEffectEvent(async (manual = false) => {
		if (inFlight.current) return;
		const store = usePredictions.getState();
		const saved = savedPredictions(gameweek.data?.fixtures ?? []);
		const same = (a: Prediction | undefined, b: Prediction) => !!a && a.home === b.home && a.away === b.away;
		const entries = Object.entries(store.drafts);
		// Drafts that already match the server have nothing to send.
		const settled = entries.filter(([id, p]) => same(saved[id], p)).map(([id]) => id);
		if (settled.length) store.clear(settled);
		const sending = entries
			.filter(([id, p]) => !same(saved[id], p))
			.map(([fixtureId, p]) => ({ fixtureId, ...p }))
			.slice(0, MAX_BATCH);
		if (!sending.length) {
			stopRetry();
			failures.current = 0;
			if (store.status === 'queued') store.setStatus('idle');
			return;
		}
		// No connection: keep them on the phone. Reconnecting calls this again.
		if (!onlineManager.isOnline()) {
			store.setStatus('queued');
			if (manual) {
				haptics.warning();
				toast('No connection', { description: 'Your picks are kept on your phone and will send when you’re back online.' });
			}
			return;
		}

		stopRetry();
		inFlight.current = true;
		store.setStatus('saving');
		try {
			await mutation.mutateAsync({ predictions: sending });
			failures.current = 0;
			writePicksToCache(queryClient, Object.fromEntries(sending.map((p) => [p.fixtureId, p])));
			// Only clear drafts that weren't changed again while this save was on its way.
			const now = usePredictions.getState().drafts;
			usePredictions.getState().clear(sending.filter((p) => same(now[p.fixtureId], p)).map((p) => p.fixtureId));
			usePredictions.getState().setStatus('saved');
			if (manual) {
				haptics.success();
				toast.success(sending.length === 1 ? 'Prediction saved' : `${sending.length} predictions saved`);
			}
		} catch (error) {
			const status = error instanceof ApiError ? error.status : null;
			const unsavable = status === 409 || status === 404 ? (error as ApiError).fixtureIds : [];
			if (unsavable.length) {
				// Nothing in the batch was saved, but only these picks are the problem: drop them and let
				// `finally` send the rest after the usual pause.
				usePredictions.getState().clear(unsavable);
				usePredictions.getState().setStatus('idle');
				toast.error(unsavable.length === 1 ? 'That match has closed' : 'Some matches have closed', {
					description: 'Picks can’t change once a match locks. Your other picks are still being saved.',
				});
				return;
			}
			failures.current += 1;
			const offline = status === 0;
			const serverError = status !== null && status >= 500;
			if (offline || (serverError && failures.current < SERVER_TRIES)) {
				// Not the player's problem to solve: try again on our own. Offline it reads as queued.
				usePredictions.getState().setStatus(offline ? 'queued' : 'saving');
				scheduleRetry(RETRY_MS[Math.min(failures.current, RETRY_MS.length) - 1]!);
				return;
			}
			failures.current = 0;
			usePredictions.getState().setStatus('error');
			toast.error('Your picks didn’t save', {
				description: error instanceof Error ? error.message : 'We’ll try again on your next change.',
			});
		} finally {
			inFlight.current = false;
			// Anything changed meanwhile goes out next (unless a retry is already lined up, or it failed).
			const { drafts: left, status } = usePredictions.getState();
			if (Object.keys(left).length && !retryTimer.current && status !== 'error' && status !== 'queued') schedule();
		}
	});

	useEffect(() => {
		wake.current = () => void flush();
	});

	// Every change restarts the quiet period. On mount this also sends picks left over from last time.
	useEffect(() => {
		if (Object.keys(drafts).length) schedule();
	}, [drafts]);

	// The Save button: send now instead of waiting out the quiet period (or a retry pause).
	useEffect(() => {
		if (saveRequest === lastRequest.current) return;
		lastRequest.current = saveRequest;
		if (timer.current) clearTimeout(timer.current);
		timer.current = null;
		failures.current = 0;
		void flush(true);
	}, [saveRequest]);

	useEffect(
		() => () => {
			if (timer.current) clearTimeout(timer.current);
			stopRetry();
		},
		[]
	);

	// Leaving the app saves at once; coming back retries anything a failed save left behind.
	useEffect(() => {
		const sub = AppState.addEventListener('change', (state) => {
			if (state === 'background' || state === 'inactive' || state === 'active') void flush();
		});
		return () => sub.remove();
	}, []);

	// The connection is back: send the outbox now, without waiting out a retry pause.
	useEffect(
		() =>
			onlineManager.subscribe((online) => {
				if (!online) return;
				failures.current = 0;
				void flush();
			}),
		[]
	);
}
