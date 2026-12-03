import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { usePredictions } from '@/stores/predictions';

/** Appearance inside the app. Onboarding and the paywall always use the dark green scene. */
export type ThemePreference = 'system' | 'light' | 'dark';

/** How the new player wants to play, from the league step: decides the invite and paywall paths. */
export type LeagueChoice = 'main' | 'invite' | 'start';

export type OnboardingAnswers = {
	clubId: string | null;
	rivalIds: string[];
	/** Invitation id taken from a pasted invite link, or null for the main league. */
	inviteToken: string | null;
	notifications: 'granted' | 'denied' | 'skipped' | null;
	leagueChoice: LeagueChoice | null;
	/**
	 * The score called on the welcome screen before there was an account. Kept here (so it survives
	 * the app closing mid sign-up) until the account exists, then saved like any other pick.
	 */
	firstPick: { fixtureId: string; home: number; away: number } | null;
};

type AppState = {
	theme: ThemePreference;
	hasOnboarded: boolean;
	hasSeenPaywall: boolean;
	answers: OnboardingAnswers;
	setTheme: (theme: ThemePreference) => void;
	setAnswer: <K extends keyof OnboardingAnswers>(key: K, value: OnboardingAnswers[K]) => void;
	completeOnboarding: () => void;
	markPaywallSeen: () => void;
	resetOnboarding: () => void;
	/**
	 * On sign-out: drops what one player chose (their first pick, league choice and invite), so
	 * the next person on this phone starts from the original welcome screen and nothing of theirs
	 * is carried into another account. Club, rivals, reminders and theme belong to the phone.
	 */
	forgetPlayer: () => void;
};

const emptyAnswers: OnboardingAnswers = {
	clubId: null,
	rivalIds: [],
	inviteToken: null,
	notifications: null,
	leagueChoice: null,
	firstPick: null,
};

/** Non-sensitive app state, kept in async-storage. The session itself belongs to Better Auth (secure-store). */
export const useAppStore = create<AppState>()(
	persist(
		(set) => ({
			theme: 'system',
			hasOnboarded: false,
			hasSeenPaywall: false,
			answers: emptyAnswers,
			setTheme: (theme) => set({ theme }),
			setAnswer: (key, value) => set((s) => ({ answers: { ...s.answers, [key]: value } })),
			// The first pick has been carried over to the account by now; holding on to it would only
			// hand it to whoever signs in next.
			completeOnboarding: () => set((s) => ({ hasOnboarded: true, answers: { ...s.answers, firstPick: null } })),
			markPaywallSeen: () => set({ hasSeenPaywall: true }),
			resetOnboarding: () => set({ hasOnboarded: false, hasSeenPaywall: false, answers: emptyAnswers }),
			forgetPlayer: () =>
				set((s) => ({ answers: { ...s.answers, firstPick: null, leagueChoice: null, inviteToken: null } })),
		}),
		{
			name: 'masterleague-app',
			storage: createJSONStorage(() => AsyncStorage),
			// Answers saved by an older version lack the newer fields; fill them from the defaults.
			merge: (persisted, current) => {
				const saved = (persisted ?? {}) as Partial<AppState>;
				return { ...current, ...saved, answers: { ...emptyAnswers, ...saved.answers } };
			},
			partialize: ({ theme, hasOnboarded, hasSeenPaywall, answers }) => ({
				theme,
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
