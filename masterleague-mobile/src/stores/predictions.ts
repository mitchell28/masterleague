import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Prediction } from '@/lib/fixtures';

/**
 * Picks the player has changed that the server doesn't have yet: the app's outbox. What's saved
 * lives on the server (useGameweek); a screen shows `drafts[id] ?? saved[id]`, so a change shows
 * the moment it's made. The autosaver (lib/autosave.ts) sends them shortly after each change, or
 * when the connection comes back, and clears the ones that landed. The Save button doesn't send
 * anything itself: `requestSave` asks the autosaver to send now instead of after its quiet period.
 *
 * Drafts are kept on the phone (async-storage), so picks made offline survive the app being closed.
 * The save status and save requests aren't: they describe this run only.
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
	/** Goes up by one each time the player taps Save; the autosaver watches it. */
	saveRequest: number;
	set: (fixtureId: string, prediction: Prediction) => void;
	clear: (fixtureIds?: string[]) => void;
	setStatus: (status: SaveStatus) => void;
	/** Save now (the Save button), rather than after the autosaver's quiet period. */
	requestSave: () => void;
};

export const usePredictions = create<PredictionsState>()(
	persist(
		(set) => ({
			drafts: {},
			status: 'idle',
			saveRequest: 0,
			set: (fixtureId, prediction) => set((s) => ({ drafts: { ...s.drafts, [fixtureId]: prediction } })),
			clear: (fixtureIds) =>
				set((s) => {
					if (!fixtureIds) return { drafts: {} };
					const drafts = { ...s.drafts };
					for (const id of fixtureIds) delete drafts[id];
					return { drafts };
				}),
			setStatus: (status) => set({ status }),
			requestSave: () => set((s) => ({ saveRequest: s.saveRequest + 1 })),
		}),
		{
			name: 'masterleague-picks',
			storage: createJSONStorage(() => AsyncStorage),
			partialize: ({ drafts }) => ({ drafts }),
		}
	)
);
