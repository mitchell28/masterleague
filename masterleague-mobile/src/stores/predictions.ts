import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Prediction } from '@/lib/fixtures';

/**
 * Picks the player has changed that the server doesn't have yet: the app's outbox. What's saved
 * lives on the server (useGameweek); a screen shows `drafts[id] ?? saved[id]`, so a change shows
 * the moment it's made. The autosaver (lib/autosave.ts) sends them shortly after each change, or
 * when the connection comes back, and clears the ones that landed.
 *
 * Drafts are kept on the phone (async-storage), so picks made offline survive the app being closed.
 * The save status isn't: it describes this run only.
 */
export type SaveStatus =
	| 'idle'
	| 'saving'
	| 'saved'
	/** Kept on the phone, waiting for a connection. */
	| 'queued'
	| 'error';

type PredictionsState = {
	drafts: Record<string, Prediction>;
	status: SaveStatus;
	set: (fixtureId: string, prediction: Prediction) => void;
	clear: (fixtureIds?: string[]) => void;
	setStatus: (status: SaveStatus) => void;
};

export const usePredictions = create<PredictionsState>()(
	persist(
		(set) => ({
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
		}),
		{
			name: 'masterleague-picks',
			storage: createJSONStorage(() => AsyncStorage),
			partialize: ({ drafts }) => ({ drafts }),
		}
	)
);
