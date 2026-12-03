/**
 * Saves picks on their own: no Save button. Mounted once (the tabs layout) so Home and Predict
 * never send the same pick twice.
 *
 *  - Waits until the player stops tapping for a moment, then sends only picks that differ from
 *    what the server has.
 *  - Saves straight away when the app goes to the background.
 *  - On success it writes the new picks into the cached gameweek before clearing the drafts, so the
 *    old saved score never flashes back while the refetch is on its way.
 *  - A pick changed again while a save is in flight keeps its newer value and is sent next.
 *  - On failure the drafts stay (the screen still shows them) and a toast says so; the next change
 *    or return to the app tries again.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useRef } from 'react';
import { AppState } from 'react-native';
import { toast } from 'sonner-native';

import type { AppGameweek } from '@/lib/api-types';
import { savedPredictions, type Prediction } from '@/lib/fixtures';
import { useGameweek, useSavePredictions } from '@/lib/queries';
import { usePredictions } from '@/stores/predictions';

const QUIET_MS = 700;

export function usePredictionAutosave() {
	const queryClient = useQueryClient();
	const gameweek = useGameweek(null);
	const mutation = useSavePredictions();
	const drafts = usePredictions((s) => s.drafts);
	const inFlight = useRef(false);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

	// Effect events always see the latest gameweek and mutation without re-running the effects.
	const flush = useEffectEvent(async () => {
		if (inFlight.current) return;
		const store = usePredictions.getState();
		const saved = savedPredictions(gameweek.data?.fixtures ?? []);
		const same = (a: Prediction | undefined, b: Prediction) => !!a && a.home === b.home && a.away === b.away;
		const entries = Object.entries(store.drafts);
		// Drafts that already match the server have nothing to send.
		const settled = entries.filter(([id, p]) => same(saved[id], p)).map(([id]) => id);
		if (settled.length) store.clear(settled);
		const sending = entries.filter(([id, p]) => !same(saved[id], p)).map(([fixtureId, p]) => ({ fixtureId, ...p }));
		if (!sending.length) return;

		inFlight.current = true;
		store.setStatus('saving');
		try {
			await mutation.mutateAsync({ predictions: sending });
			const sent = Object.fromEntries(sending.map((p) => [p.fixtureId, p]));
			queryClient.setQueriesData<AppGameweek>({ queryKey: ['gameweek'] }, (old) =>
				old
					? {
							...old,
							fixtures: old.fixtures.map((f) =>
								sent[f.id] ? { ...f, prediction: { home: sent[f.id]!.home, away: sent[f.id]!.away, points: f.prediction?.points ?? null } } : f
							),
						}
					: old
			);
			// Only clear drafts that weren't changed again while this save was on its way.
			const now = usePredictions.getState().drafts;
			usePredictions.getState().clear(sending.filter((p) => same(now[p.fixtureId], p)).map((p) => p.fixtureId));
			usePredictions.getState().setStatus('saved');
		} catch (error) {
			usePredictions.getState().setStatus('error');
			toast.error('Your picks didn’t save', {
				description: error instanceof Error ? error.message : 'Check your connection; we’ll try again on your next change.',
			});
		} finally {
			inFlight.current = false;
			// Anything changed meanwhile goes out next.
			if (Object.keys(usePredictions.getState().drafts).length && usePredictions.getState().status !== 'error') schedule();
		}
	});

	const schedule = useEffectEvent(() => {
		if (timer.current) clearTimeout(timer.current);
		timer.current = setTimeout(() => void flush(), QUIET_MS);
	});

	// Every change restarts the quiet period.
	useEffect(() => {
		if (Object.keys(drafts).length) schedule();
	}, [drafts]);

	useEffect(
		() => () => {
			if (timer.current) clearTimeout(timer.current);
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
}
