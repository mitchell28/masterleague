import { deserialize } from '$app/forms';
import { invalidateAll, beforeNavigate } from '$app/navigation';
import { onDestroy, onMount } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import type { PredictionValue } from './usePredictionsState.svelte';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/** How long to wait after the last change before saving, so a run of +/- taps is one request. */
const SAVE_DELAY_MS = 500;

/** Unsaved picks are kept here until the server confirms them, so a reload can't lose them. */
const STORAGE_KEY = 'ml-unsaved-predictions';

type Stored = Record<string, { home: number; away: number }>;

function readStored(): Stored {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Stored;
	} catch {
		return {};
	}
}

function writeStored(value: Stored) {
	try {
		if (Object.keys(value).length) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
		else localStorage.removeItem(STORAGE_KEY);
	} catch {
		// Storage can be unavailable (private mode); saving still works without it
	}
}

/**
 * Saves predictions as they change. Only the matches that changed are sent, so one match locking
 * can't block the others. Changes made while a save is in flight are queued and sent straight
 * after it. The page's Save button calls `flush` to send what's waiting now instead of after the
 * short delay.
 *
 * Leaving or reloading the page straight after a change: anything not yet confirmed is sent with
 * a keepalive request, which the browser finishes after the page has gone, and is also kept in
 * localStorage until the server confirms it; on the next visit it is put back and saved again.
 */
export function useAutosave(opts: {
	values: () => Record<string, PredictionValue>;
	week: () => string;
	/** Fixture ids that already have a prediction saved on the server. */
	initiallySaved: () => string[];
	/** Put back a pick that wasn't confirmed before the page went away. Return false if it can't be. */
	restore: (fixtureId: string, value: { home: number; away: number }) => boolean;
	onError: (message: string) => void;
}) {
	const pending = new SvelteSet<string>();
	const sending = new SvelteSet<string>();
	const saved = new SvelteSet<string>(opts.initiallySaved());
	let status = $state<SaveStatus>('idle');
	let timer: ReturnType<typeof setTimeout> | null = null;
	let inFlight: Promise<void> | null = null;

	/** Remember every pick that isn't confirmed yet. */
	function remember(ids: Iterable<string>) {
		const values = opts.values();
		const stored = readStored();
		for (const id of ids) {
			const v = values[id];
			if (v) stored[id] = { home: v.home, away: v.away };
		}
		writeStored(stored);
	}

	/** Forget confirmed picks, unless they changed again while the request was out. */
	function forget(sent: Stored) {
		const stored = readStored();
		for (const [id, v] of Object.entries(sent)) {
			const now = stored[id];
			if (now && now.home === v.home && now.away === v.away) delete stored[id];
		}
		writeStored(stored);
	}

	function snapshot(ids: string[]): Stored {
		const values = opts.values();
		const out: Stored = {};
		for (const id of ids) {
			const v = values[id];
			if (v) out[id] = { home: v.home, away: v.away };
		}
		return out;
	}

	function buildBody(picks: Stored) {
		const body = new FormData();
		body.set('week', opts.week());
		for (const [id, v] of Object.entries(picks)) {
			body.set(`prediction-${id}-home`, String(v.home));
			body.set(`prediction-${id}-away`, String(v.away));
		}
		return body;
	}

	async function flush() {
		if (timer) {
			clearTimeout(timer);
			timer = null;
		}
		if (inFlight) {
			await inFlight;
		}
		if (!pending.size) return;

		const ids = [...pending];
		pending.clear();
		for (const id of ids) sending.add(id);
		const picks = snapshot(ids);
		status = 'saving';

		inFlight = (async () => {
			try {
				const response = await fetch('?/submitPredictions', {
					method: 'POST',
					body: buildBody(picks),
					headers: { 'x-sveltekit-action': 'true' }
				});
				const result = deserialize(await response.text());

				if (result.type === 'success') {
					for (const id of ids) saved.add(id);
					forget(picks);
					status = pending.size ? 'saving' : 'saved';
				} else {
					const message =
						result.type === 'failure' && typeof result.data?.message === 'string'
							? result.data.message
							: "Couldn't save your prediction. Check your connection and try again.";
					status = 'error';
					// The server refused these (usually a match has locked): don't retry them
					forget(picks);
					opts.onError(message);
					// Reload so the page shows what can still be changed
					await invalidateAll();
				}
			} catch {
				// Network failure: keep the changes queued (and stored) so the next change retries them
				for (const id of ids) pending.add(id);
				status = 'error';
				opts.onError("Couldn't save your prediction. Check your connection and try again.");
			} finally {
				for (const id of ids) sending.delete(id);
				inFlight = null;
			}
		})();

		await inFlight;
		if (pending.size && (status as SaveStatus) !== 'error') schedule();
	}

	function schedule() {
		if (timer) clearTimeout(timer);
		timer = setTimeout(flush, SAVE_DELAY_MS);
	}

	/** Queue a fixture's current value for saving. */
	function queue(fixtureId: string) {
		pending.add(fixtureId);
		remember([fixtureId]);
		status = 'saving';
		schedule();
	}

	/**
	 * The page is going away (reload, close, another site, app switch): send everything not yet
	 * confirmed, including a request that may be cut off mid-flight, with keepalive. Saving the
	 * same pick twice is harmless: the server updates it in place.
	 */
	function sendBeforeLeaving() {
		const ids = [...new Set([...pending, ...sending])];
		if (!ids.length) return;
		if (timer) {
			clearTimeout(timer);
			timer = null;
		}
		const picks = snapshot(ids);
		void fetch('?/submitPredictions', {
			method: 'POST',
			body: buildBody(picks),
			headers: { 'x-sveltekit-action': 'true' },
			keepalive: true
		})
			.then(async (response) => {
				// Only reached if the page is still alive (the tab was hidden, not closed)
				const result = deserialize(await response.text());
				if (result.type !== 'success') return;
				const values = opts.values();
				for (const [id, v] of Object.entries(picks)) {
					const now = values[id];
					saved.add(id);
					if (now && now.home === v.home && now.away === v.away) pending.delete(id);
				}
				forget(picks);
				if (!pending.size && !inFlight) status = 'saved';
			})
			.catch(() => {
				// Still in localStorage; restored and retried on the next visit
			});
	}

	/** Reset when the page moves to another week. */
	function reset(savedIds: string[]) {
		if (timer) clearTimeout(timer);
		timer = null;
		pending.clear();
		saved.clear();
		for (const id of savedIds) saved.add(id);
		status = 'idle';
		restoreStored();
	}

	/** Put back picks from an earlier visit that the server never confirmed, and save them. */
	function restoreStored() {
		const stored = readStored();
		const keep: Stored = {};
		for (const [id, v] of Object.entries(stored)) {
			if (opts.restore(id, v)) {
				pending.add(id);
			} else if (!(id in opts.values())) {
				// Another week's match: leave it for when that week is opened
				keep[id] = v;
			}
		}
		writeStored({ ...keep, ...snapshot([...pending]) });
		if (pending.size) {
			status = 'saving';
			schedule();
		}
	}

	onMount(() => {
		restoreStored();
	});

	// In-app navigation keeps the page's script alive long enough to finish a normal save
	beforeNavigate(({ willUnload }) => {
		if (willUnload) sendBeforeLeaving();
		else if (pending.size) void flush();
	});

	function onHide() {
		if (document.visibilityState === 'hidden') sendBeforeLeaving();
	}

	if (typeof window !== 'undefined') {
		document.addEventListener('visibilitychange', onHide);
		window.addEventListener('pagehide', sendBeforeLeaving);
	}

	onDestroy(() => {
		if (timer) clearTimeout(timer);
		if (typeof window !== 'undefined') {
			document.removeEventListener('visibilitychange', onHide);
			window.removeEventListener('pagehide', sendBeforeLeaving);
		}
	});

	return {
		queue,
		flush,
		reset,
		isSaved: (id: string) => saved.has(id),
		isPending: (id: string) => pending.has(id) || sending.has(id),
		get status() {
			return status;
		},
		/** Changed picks not sent yet: waiting out the delay, or kept after a failed save. */
		get unsaved() {
			return pending.size;
		},
		/** A save request is on its way. */
		get sending() {
			return sending.size > 0;
		}
	};
}
