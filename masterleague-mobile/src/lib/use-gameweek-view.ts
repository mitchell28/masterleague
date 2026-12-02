/**
 * One gameweek as Home and Predict see it: the server's fixtures and saved picks, with the player's
 * unsaved edits on top, and a `save()` that sends only what changed.
 */
import { useMemo } from 'react';

import { savedPredictions, toMatchFixture, unsavedDrafts, type MatchFixture, type Prediction } from '@/lib/fixtures';
import { useGameweek, useSavePredictions } from '@/lib/queries';
import { usePredictions } from '@/stores/predictions';

export function useGameweekView(week: number | null = null) {
	const query = useGameweek(week);
	const drafts = usePredictions((s) => s.drafts);
	const setDraft = usePredictions((s) => s.set);
	const clearDrafts = usePredictions((s) => s.clear);
	const mutation = useSavePredictions();

	const data = query.data;
	const fixtures = useMemo(() => data?.fixtures.map(toMatchFixture) ?? [], [data]);
	const saved = useMemo(() => savedPredictions(data?.fixtures ?? []), [data]);

	const open = fixtures.filter((f) => f.canPredict);
	const live = fixtures.filter((f) => f.status === 'IN_PLAY');
	const pick = (id: string): Prediction | null => drafts[id] ?? saved[id] ?? null;
	const predicted = open.filter((f) => pick(f.id)).length;
	const unsaved = unsavedDrafts(drafts, saved, open);
	/** The next match to lock: what the countdown counts to. */
	const nextLock = open.reduce<Date | null>((min, f) => (!min || f.closesAt < min ? f.closesAt : min), null);
	/** How long before kick-off a match locks, as the server sets it (for the footnote). */
	const lockMinutes = fixtures[0] ? Math.round((fixtures[0].kickoff.getTime() - fixtures[0].closesAt.getTime()) / 60_000) : null;

	const save = async () => {
		const sending = unsaved.map((f) => ({ fixtureId: f.id, ...drafts[f.id]! }));
		if (!sending.length) return 0;
		const result = await mutation.mutateAsync({ predictions: sending });
		clearDrafts(sending.map((p) => p.fixtureId));
		return result.saved;
	};

	return {
		query,
		week: data?.week ?? null,
		fixtures,
		open,
		live,
		pick,
		predicted,
		unsaved,
		nextLock,
		lockMinutes,
		/** Only open matches take edits; the server would refuse the rest. */
		edit: (f: MatchFixture) => (f.canPredict ? (p: Prediction) => setDraft(f.id, p) : undefined),
		save,
		saving: mutation.isPending,
	};
}
