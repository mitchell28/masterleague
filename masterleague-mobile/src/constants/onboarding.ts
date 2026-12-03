/**
 * Onboarding after sign-up, kept minimal: call your first real score (with the crowd reveal), then
 * deadline reminders; the paywall and the 'You're in' finale follow. Order here is the order on
 * screen. Copy lives here so it can be reworded or translated without touching the screens.
 */
/** Brand logo in the welcome and sign-in top bar: the same size and place on both. */
export const LOGO_SIZE = { width: 92, height: 43 } as const;

/** Size of the persistent football, which sits just below each step's text block. */
export const BALL_SIZE = 84;
/** Fixed height of the step headline + helper block, so the football sits in the same place on every step. */
export const STEP_TEXT_HEIGHT = 150;

export const ONBOARDING_STEPS = ['pick', 'reminders'] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const isOnboardingStep = (value: unknown): value is OnboardingStep =>
	typeof value === 'string' && (ONBOARDING_STEPS as readonly string[]).includes(value);

export const nextStep = (step: OnboardingStep): OnboardingStep | null =>
	ONBOARDING_STEPS[ONBOARDING_STEPS.indexOf(step) + 1] ?? null;

/** Headlines are explicit lines so each can animate in on its own; `{word}` takes the accent colour. */
export const STEP_COPY = {
	pick: {
		lines: ['Call your', '{first score}'],
		helper: 'The next match. Set the score you think it ends.',
	},
	locked: {
		lines: ['Locked {in}'],
		helper: 'Here’s how everyone else called it.',
	},
	noMatch: {
		lines: ['Call every', '{score}'],
		helper: 'No match is open right now. You’ll make your first pick as soon as the next gameweek is out.',
	},
	reminders: {
		lines: ['Never miss', 'a {deadline}'],
		helper: 'One nudge before each gameweek locks, only if you still have scores to set.',
	},
	ready: {
		lines: ['You’re {in}'],
	},
} as const;

export const WELCOME_COPY = {
	eyebrow: 'Premier League predictions',
	lines: ['Call every score.', 'Beat your {mates}.'],
	body: 'Predict each match. 3 points for the exact score, 1 for the right result.',
	cta: 'Get started',
	signIn: 'I already have an account',
};
