import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';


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

/** True once the persisted state has loaded, so the first screen shown is the right one. */
export function useStoreHydrated(): boolean {
	return useSyncExternalStore(
		(onChange) => useAppStore.persist.onFinishHydration(onChange),
		() => useAppStore.persist.hasHydrated()
	);
}
