/**
 * Matchday Setup: one question per screen. Order here is the order on screen.
 * Copy lives here so it can be reworded or translated without touching the screens.
 */
/** Brand logo in the welcome and sign-in top bar: the same size and place on both. */
export const LOGO_SIZE = { width: 92, height: 43 } as const;

/** Size of the persistent football, which sits just below each step's text block. */
export const BALL_SIZE = 84;
/** Fixed height of the step headline + helper block, so the football sits in the same place on every step. */
export const STEP_TEXT_HEIGHT = 150;

export const ONBOARDING_STEPS = ['club', 'rivals', 'league', 'notifications'] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const isOnboardingStep = (value: unknown): value is OnboardingStep =>
	typeof value === 'string' && (ONBOARDING_STEPS as readonly string[]).includes(value);

export const nextStep = (step: OnboardingStep): OnboardingStep | null =>
	ONBOARDING_STEPS[ONBOARDING_STEPS.indexOf(step) + 1] ?? null;

/** Headlines are explicit lines so each can animate in on its own; `{word}` takes the accent colour. */
export const STEP_COPY: Record<OnboardingStep, { lines: readonly string[]; helper: string }> = {
	club: {
		lines: ['Who do you', '{support}?'],
		helper: "Swipe to your club. We'll put their fixtures first.",
	},
	rivals: {
		lines: ['Who are your', '{rivals}?'],
		helper: 'Pick up to three. Beating their fans tastes better.',
	},
	league: {
		lines: ['Got an', '{invite}?'],
		helper: 'Paste the link a mate sent you. No invite? Start in the main league.',
	},
	notifications: {
		lines: ['Never miss', 'a {deadline}'],
		helper: 'One reminder before each gameweek locks. Nothing else.',
	},
};

export const MAX_RIVALS = 3;

export const WELCOME_COPY = {
	eyebrow: 'Premier League predictions',
	lines: ['Call every score.', 'Beat your {mates}.'],
	body: 'Predict each match. 3 points for the exact score, 1 for the right result.',
	cta: 'Get started',
	signIn: 'I already have an account',
};
