/**
 * One gameweek as Home and Predict see it: the server's fixtures and saved picks, with the player's
 * unsaved edits on top. Saving happens on its own (lib/autosave.ts), or at once from the Save button.
 *
 * A match locks on the phone's clock too, not only when the server says so: the gameweek on screen
 * can be minutes old, or restored from the phone with no signal, and a card must not stay editable
 * past its lock time.
 */
import { useEffect, useMemo, useState } from 'react';

import { savedPredictions, toMatchFixture, unsavedDrafts, type MatchFixture, type Prediction } from '@/lib/fixtures';
import { useGameweek } from '@/lib/queries';
import { usePredictions } from '@/stores/predictions';

export function useGameweekView(week: number | null = null) {
	const query = useGameweek(week);
	const drafts = usePredictions((s) => s.drafts);
	const setDraft = usePredictions((s) => s.set);

	const data = query.data;
	// When the phone last checked which matches have locked; moves on at each lock time (below).
	const [now, setNow] = useState(() => Date.now());
	const fixtures = useMemo(
		() =>
			(data?.fixtures ?? []).map((raw) => {
				const f = toMatchFixture(raw);
				return f.canPredict && f.closesAt.getTime() <= now ? { ...f, canPredict: false } : f;
			}),
		[data, now]
	);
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

	// Wake up when the next match locks (checking at least hourly; long timers aren't reliable).
	const nextLockAt = nextLock?.getTime() ?? null;
	useEffect(() => {
		if (nextLockAt === null) return;
		const wait = Math.min(Math.max(nextLockAt - Date.now(), 0), 60 * 60 * 1000);
		const timer = setTimeout(() => setNow(Date.now()), wait);
		return () => clearTimeout(timer);
	}, [nextLockAt, now]);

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
	};
}
