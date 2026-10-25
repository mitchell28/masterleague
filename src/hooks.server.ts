import { auth } from '$lib/server/db/auth/auth';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import type { Handle } from '@sveltejs/kit';
import { building } from '$app/environment';
import { sequence } from '@sveltejs/kit/hooks';
import { DEFAULT_TIME_ZONE, TIME_ZONE_COOKIE, isValidTimeZone } from '$lib/utils/datetime';

import { createRequestHandler, setServerClient } from '@sanity/svelte-loader';
import { serverClient } from '$lib/sanity/server/client';

setServerClient(serverClient);
const sanityHandler = createRequestHandler();

// Render dates in the viewer's time zone (set by the browser in the root layout)
const timeZoneHandler: Handle = async ({ event, resolve }) => {
	const timeZone = event.cookies.get(TIME_ZONE_COOKIE);
	event.locals.timeZone = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
	return resolve(event);
};

const authHandler: Handle = async ({ event, resolve }) => {
	try {
		const session = await auth.api.getSession({
			headers: event.request.headers
		});

		event.locals.session = session?.session;
		event.locals.user = session?.user;
	} catch (error) {
		console.error('❌ [Auth] Session error in hooks:', error);
		event.locals.session = null;
		event.locals.user = null;
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

export const handle = sequence(timeZoneHandler, authHandler, sanityHandler);
