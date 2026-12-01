import { create } from 'zustand';

import type { Prediction } from '@/components/match/match-card';

/** In-memory predictions for the sample gameweek. Saved to the API in the next step. */
type PredictionsState = {
	byFixture: Record<string, Prediction>;
	set: (fixtureId: string, prediction: Prediction) => void;
};

export const usePredictions = create<PredictionsState>()((set) => ({
	byFixture: {},
	set: (fixtureId, prediction) => set((s) => ({ byFixture: { ...s.byFixture, [fixtureId]: prediction } })),
}));
