// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
import type { Session, User } from '$lib/server/db/auth/auth';
import type { LoaderLocals } from '@sanity/svelte-loader';

declare global {
	namespace App {
		interface Locals extends LoaderLocals {
			session: Session | undefined;
			user: User | undefined;
			// Viewer's IANA time zone (from the tz cookie) for server-rendering dates
			timeZone: string;
		}
		// interface Error {}
		// interface PageData {}
		// interface Platform {}
	}
}

export {};
