import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { usePredictions } from '@/stores/predictions';


export type OnboardingAnswers = {
	clubId: string | null;
	rivalIds: string[];
	/** Invitation id taken from a pasted invite link, or null for the main league. */
	inviteToken: string | null;
	notifications: 'granted' | 'denied' | 'skipped' | null;
};

type AppState = {
	hasOnboarded: boolean;
	hasSeenPaywall: boolean;
	answers: OnboardingAnswers;
	setAnswer: <K extends keyof OnboardingAnswers>(key: K, value: OnboardingAnswers[K]) => void;
	completeOnboarding: () => void;
	markPaywallSeen: () => void;
	resetOnboarding: () => void;
};

const emptyAnswers: OnboardingAnswers = {
	clubId: null,
	rivalIds: [],
	inviteToken: null,
	notifications: null,
};

/** Non-sensitive app state, kept in async-storage. The session itself belongs to Better Auth (secure-store). */
export const useAppStore = create<AppState>()(
	persist(
		(set) => ({
			hasOnboarded: false,
			hasSeenPaywall: false,
			answers: emptyAnswers,
			setAnswer: (key, value) => set((s) => ({ answers: { ...s.answers, [key]: value } })),
			completeOnboarding: () => set({ hasOnboarded: true }),
			markPaywallSeen: () => set({ hasSeenPaywall: true }),
			resetOnboarding: () => set({ hasOnboarded: false, hasSeenPaywall: false, answers: emptyAnswers }),
		}),
		{
			name: 'masterleague-app',
			storage: createJSONStorage(() => AsyncStorage),
			partialize: ({ hasOnboarded, hasSeenPaywall, answers }) => ({
				hasOnboarded,
				hasSeenPaywall,
				answers,
			}),
		}
	)
);

const persisted = [useAppStore, usePredictions] as const;

const onHydrated = (onChange: () => void) => {
	const unsubscribe = persisted.map((store) => store.persist.onFinishHydration(onChange));
	return () => unsubscribe.forEach((off) => off());
};
const allHydrated = () => persisted.every((store) => store.persist.hasHydrated());

/**
 * True once every persisted store has loaded: the saved answers, so the first screen shown is the
 * right one, and the unsent picks, so the autosaver never runs on an empty outbox.
 */
export function useStoreHydrated(): boolean {
	return useSyncExternalStore(onHydrated, allHydrated);
}
