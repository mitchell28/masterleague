import { create } from 'zustand';

/**
 * Onboarding's moment-to-moment effects that live outside one screen: the shared football in the
 * onboarding layout rolls one extra turn each time `roll()` is called (e.g. on 'Lock in my pick').
 * In memory only.
 */
type OnboardingFx = { rolls: number; roll: () => void };

export const useOnboardingFx = create<OnboardingFx>()((set) => ({
	rolls: 0,
	roll: () => set((s) => ({ rolls: s.rolls + 1 })),
}));
