/**
 * Timezone-aware date formatting shared by server and client.
 *
 * Kickoff times must be formatted with an explicit time zone: the server renders in UTC,
 * and Svelte doesn't patch text that differs during hydration, so formatting with the
 * runtime's local zone shows UTC times to viewers elsewhere (e.g. NZ).
 */

// Cookie the browser writes with its IANA time zone so SSR can render in the viewer's zone
export const TIME_ZONE_COOKIE = 'tz';

// Used for SSR before the browser has told us its zone - the client corrects it on mount
export const DEFAULT_TIME_ZONE = 'Europe/London';

export function isValidTimeZone(timeZone: string | undefined | null): timeZone is string {
	if (!timeZone) return false;
	try {
		new Intl.DateTimeFormat('en-GB', { timeZone });
		return true;
	} catch {
		return false;
	}
}

export function getBrowserTimeZone(): string {
	const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	return isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
}

export function formatInTimeZone(
	date: Date | string,
	timeZone: string,
	options: Intl.DateTimeFormatOptions,
	locale = 'en-GB'
): string {
	return new Date(date).toLocaleString(locale, { ...options, timeZone });
}
