/**
 * Onboarding, play first: the welcome, then your first real call (with the crowd reveal), then
 * who you're playing with (everyone, an invite, or your own league), then the account (the same
 * fields as the website) and its code, then deadline reminders; the paywall (only for starting a
 * league) and the 'You're in' finale follow. Copy lives here so it can be reworded or translated
 * without touching the screens.
 */
/** Brand logo in the welcome and sign-in top bar: the same size and place on both. */
export const LOGO_SIZE = { width: 92, height: 43 } as const;

/** Space each side of the progress bar: clear of the back button, wide enough for a segment per page. */
export const PROGRESS_INSET = 84;

/** Size of the persistent football, which sits just below each step's text block. */
export const BALL_SIZE = 84;
/** Fixed height of the step headline + helper block, so the football sits in the same place on every step. */
export const STEP_TEXT_HEIGHT = 150;

/** The step screens (`/[step]`). 'pick' is only for a signed-in player who has no first pick yet. */
export const ONBOARDING_STEPS = ['pick', 'league', 'reminders'] as const;
/**
 * The pages behind the progress bar: every onboarding page the player will see after the welcome
 * (which has no bar), up to the 'You're in' finale. A new player: their first call, who they're
 * playing with, the account, its code, the pick step (only if there was no match to call before
 * the account), reminders, the paywall (only for starting a league) and the finale. Signing in to
 * an existing account: the call stage, the account and, if it turns out to be unverified, the code.
 * The 'welcome' stage is the first call (first-pick.tsx); the welcome page itself isn't a stage.
 */
type Stage = 'welcome' | 'league' | 'account' | 'code' | 'pick' | 'reminders' | 'paywall' | 'ready';

/** Which stage each page (route slug) is. */
const STAGE_OF: Record<string, Stage> = {
	'first-pick': 'welcome',
	league: 'league',
	'sign-in': 'account',
	verify: 'code',
	pick: 'pick',
	reminders: 'reminders',
	paywall: 'paywall',
	ready: 'ready',
};

type JourneyAnswers = { hasFirstPick: boolean; leagueChoice: string | null };

function stagesFor(slug: string, params: { mode?: string; fresh?: string }, answers: JourneyAnswers): Stage[] {
	if (slug === 'sign-in' && params.mode === 'returning') return ['welcome', 'account'];
	if (slug === 'verify' && params.fresh !== '1') return ['welcome', 'account', 'code'];
	// On the first-call page the pick is made there, so it isn't a later page of its own.
	const pick = !answers.hasFirstPick && slug !== 'first-pick';
	return [
		'welcome',
		'league',
		'account',
		'code',
		...(pick ? (['pick'] as const) : []),
		'reminders',
		...(answers.leagueChoice === 'start' ? (['paywall'] as const) : []),
		'ready',
	];
}

/**
 * The bar shows chapters, not pages: a few named groups that never change in number, whatever the
 * player chooses. A chapter with several pages (the account and its code; the pick, reminders,
 * paywall and finale) fills up as you move through them.
 */
export type ChapterKey = 'call' | 'league' | 'account' | 'kickoff';

const CHAPTER_OF: Record<Stage, ChapterKey> = {
	welcome: 'call',
	league: 'league',
	account: 'account',
	code: 'account',
	pick: 'kickoff',
	reminders: 'kickoff',
	paywall: 'kickoff',
	ready: 'kickoff',
};

export const CHAPTER_LABEL: Record<ChapterKey, string> = {
	call: 'Your call',
	league: 'League',
	account: 'Account',
	kickoff: 'Kick-off',
};

export type JourneyProgress = {
	/** The page, out of every page this player will see. */
	index: number;
	total: number;
	/** The chapters this player goes through, in order. */
	chapters: ChapterKey[];
	/** The chapter you're in. */
	chapter: number;
	/** How far through that chapter's pages you are: 1 on its last page. */
	chapterFill: number;
};

/** Where a page sits on the progress bar, or null if it isn't an onboarding page. */
export function journeyProgress(slug: string, params: { mode?: string; fresh?: string }, answers: JourneyAnswers): JourneyProgress | null {
	const stage = STAGE_OF[slug];
	if (!stage) return null;
	const stages = stagesFor(slug, params, answers);
	const found = stages.indexOf(stage);
	// A page this player wasn't expected to see (e.g. the paywall chosen late): just before the next.
	const index = found >= 0 ? found : stages.indexOf('reminders');
	const chapters = [...new Set(stages.map((s) => CHAPTER_OF[s]))];
	const key = CHAPTER_OF[stages[index]];
	const pages = stages.filter((s) => CHAPTER_OF[s] === key);
	const page = pages.indexOf(stages[index]);
	return { index, total: stages.length, chapters, chapter: chapters.indexOf(key), chapterFill: (page + 1) / pages.length };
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
		helper: 'Here’s the crowd. You can still change yours.',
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
