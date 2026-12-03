import { create } from 'zustand';

import type { Prediction } from '@/lib/fixtures';

/**
 * Picks the player has changed that the server doesn't have yet. What's saved lives on the server
 * (useGameweek); a screen shows `drafts[id] ?? saved[id]`. Kept in memory only: the autosaver
 * (lib/autosave.ts) sends them shortly after each change and clears the ones that landed.
 */
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

type PredictionsState = {
	drafts: Record<string, Prediction>;
	status: SaveStatus;
	set: (fixtureId: string, prediction: Prediction) => void;
	clear: (fixtureIds?: string[]) => void;
	setStatus: (status: SaveStatus) => void;
};

export const usePredictions = create<PredictionsState>()((set) => ({
	drafts: {},
	status: 'idle',
	set: (fixtureId, prediction) => set((s) => ({ drafts: { ...s.drafts, [fixtureId]: prediction } })),
	clear: (fixtureIds) =>
		set((s) => {
			if (!fixtureIds) return { drafts: {} };
			const drafts = { ...s.drafts };
			for (const id of fixtureIds) delete drafts[id];
			return { drafts };
		}),
	setStatus: (status) => set({ status }),
}));
