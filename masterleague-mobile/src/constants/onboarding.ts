/**
 * Onboarding, play first: the welcome screen is your first real call (with the crowd reveal), then
 * who you're playing with (everyone, an invite, or your own league), then the account (the same
 * fields as the website) and its code, then deadline reminders; the paywall (only for starting a
 * league) and the 'You're in' finale follow. Copy lives here so it can be reworded or translated
 * without touching the screens.
 */
/** Brand logo in the welcome and sign-in top bar: the same size and place on both. */
export const LOGO_SIZE = { width: 92, height: 43 } as const;

/** Size of the persistent football, which sits just below each step's text block. */
export const BALL_SIZE = 84;
/** Fixed height of the step headline + helper block, so the football sits in the same place on every step. */
export const STEP_TEXT_HEIGHT = 150;

/** The step screens (`/[step]`). 'pick' is only for a signed-in player who has no first pick yet. */
export const ONBOARDING_STEPS = ['pick', 'league', 'reminders'] as const;
/**
 * The progress bar's steps, one bar each, shown on every screen after the welcome (which is the
 * intro and keeps the logo): who you're playing with, the account, its code, reminders.
 */
export const JOURNEY = ['league', 'account', 'code', 'reminders'] as const;

/**
 * Where a screen sits in JOURNEY, or -1 for no progress bar. The account and code screens only
 * count for a new sign-up (`fresh`), not for signing in to an existing account.
 */
export function journeyIndex(slug: string, params: { mode?: string; fresh?: string }): number {
	if (slug === 'league') return 0;
	if (slug === 'sign-in') return params.mode === 'returning' ? -1 : 1;
	if (slug === 'verify') return params.fresh === '1' ? 2 : -1;
	if (slug === 'reminders') return 3;
	return -1;
}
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
	league: {
		lines: ['Who are you', '{playing} with?'],
		helper: 'Everyone’s in the Master League. You can add a league with mates any time.',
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
	/** Under the headline while you set your first score. */
	helper: 'Start with the next match. 3 points for the exact score, 1 for the right result.',
	body: 'Predict each match. 3 points for the exact score, 1 for the right result.',
	lock: 'Lock in my pick',
	cta: 'Get started',
	signIn: 'I already have an account',
};
