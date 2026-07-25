/**
 * Central season configuration.
 *
 * To move to a new season, no code changes are needed - just set these env vars
 * (e.g. in `.env` locally, or your hosting provider's dashboard in production) and restart:
 *
 *   CURRENT_SEASON=2027-28        # drives CURRENT_SEASON and derives PREVIOUS_SEASON ("2026-27")
 *   SEASON_START_DATE=2027-08-13  # official season kickoff date
 *   SEASON_END_DATE=2028-05-24    # official season end date
 *   SEASON_TOTAL_WEEKS=38         # optional, defaults to 38
 *
 * If any of these aren't set, the DEFAULT_* fallbacks below are used - update those instead
 * if you'd rather bake the new season into the codebase than manage it via environment variables.
 */

const DEFAULT_CURRENT_SEASON = '2026-27';
const DEFAULT_SEASON_START_DATE = '2026-08-14'; // Friday, 14 Aug 2026
const DEFAULT_SEASON_END_DATE = '2027-05-23'; // Sunday, 23 May 2027
const DEFAULT_TOTAL_WEEKS = 38;

/** Formats a start year into a "YYYY-YY" season label, e.g. 2026 -> '2026-27'. */
function seasonLabel(startYear: number): string {
	return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

function configuredCurrentSeason(): string {
	const configuredSeason = process.env.CURRENT_SEASON;
	if (configuredSeason && /^\d{4}-\d{2}$/.test(configuredSeason)) return configuredSeason;

	// Backward compatibility for environments using the previous setting.
	const configuredStartYear = Number(process.env.SEASON_START_YEAR);
	if (Number.isInteger(configuredStartYear) && configuredStartYear > 0) {
		return seasonLabel(configuredStartYear);
	}

	return DEFAULT_CURRENT_SEASON;
}

/** e.g. '2026-27' - the single global season identity used across the app. */
export const CURRENT_SEASON = configuredCurrentSeason();
/** e.g. '2025-26' - derived automatically from CURRENT_SEASON. */
export const PREVIOUS_SEASON = seasonLabel(Number(CURRENT_SEASON.slice(0, 4)) - 1);

export interface SeasonConfig {
	startDate: Date;
	endDate: Date;
	totalWeeks: number;
}

/** Official Premier League season dates - override via SEASON_START_DATE / SEASON_END_DATE / SEASON_TOTAL_WEEKS env vars */
export const CURRENT_SEASON_CONFIG: SeasonConfig = {
	startDate: new Date(process.env.SEASON_START_DATE || DEFAULT_SEASON_START_DATE),
	endDate: new Date(process.env.SEASON_END_DATE || DEFAULT_SEASON_END_DATE),
	totalWeeks: Number(process.env.SEASON_TOTAL_WEEKS) || DEFAULT_TOTAL_WEEKS
};

export type SeasonState = 'pre-season' | 'in-season' | 'post-season';

/**
 * Returns the current state relative to CURRENT_SEASON_CONFIG.
 * - 'pre-season'  : before the season starts (off-season gap, typical June–Aug)
 * - 'in-season'   : season is live
 * - 'post-season' : season has ended (should not normally occur; CURRENT_SEASON gets bumped)
 */
export function getSeasonState(now = new Date()): SeasonState {
	if (now < CURRENT_SEASON_CONFIG.startDate) return 'pre-season';
	if (now > CURRENT_SEASON_CONFIG.endDate) return 'post-season';
	return 'in-season';
}

/** Days until the next season kicks off. Returns 0 once the season has started. */
export function daysUntilSeasonStart(now = new Date()): number {
	const diff = CURRENT_SEASON_CONFIG.startDate.getTime() - now.getTime();
	return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}
