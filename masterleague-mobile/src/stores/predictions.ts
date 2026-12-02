import { create } from 'zustand';

import type { Prediction } from '@/lib/fixtures';

/**
 * Picks the player has changed but not saved yet. What's saved lives on the server (useGameweek);
 * a screen shows `drafts[id] ?? saved[id]`. Kept in memory only: Save sends them, then clears them.
 */
type PredictionsState = {
	drafts: Record<string, Prediction>;
	set: (fixtureId: string, prediction: Prediction) => void;
	clear: (fixtureIds?: string[]) => void;
};

export const usePredictions = create<PredictionsState>()((set) => ({
	drafts: {},
	set: (fixtureId, prediction) => set((s) => ({ drafts: { ...s.drafts, [fixtureId]: prediction } })),
	clear: (fixtureIds) =>
		set((s) => {
			if (!fixtureIds) return { drafts: {} };
			const drafts = { ...s.drafts };
			for (const id of fixtureIds) delete drafts[id];
			return { drafts };
		}),
}));
