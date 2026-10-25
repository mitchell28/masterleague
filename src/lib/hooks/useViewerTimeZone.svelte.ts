import { onMount } from 'svelte';
import { page } from '$app/state';
import { DEFAULT_TIME_ZONE, getBrowserTimeZone } from '$lib/utils/datetime';

/**
 * The viewer's time zone for formatting dates.
 * Starts with the zone SSR used (from the tz cookie) so hydration matches,
 * then switches to the browser's real zone on mount - so dates are always
 * correct even on a first visit before the cookie exists.
 */
export function useViewerTimeZone() {
	let timeZone = $state<string>(page.data.timeZone ?? DEFAULT_TIME_ZONE);

	onMount(() => {
		timeZone = getBrowserTimeZone();
	});

	return {
		get current() {
			return timeZone;
		}
	};
}
