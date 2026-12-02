import { error } from '@sveltejs/kit';

/**
 * Guard for the phone app's JSON routes (`/api/app/*`). The app sends its Better Auth session as a
 * Cookie header, so `hooks.server.ts` has already put the user on `locals` by the time we get here.
 * Same rule as the website's predictions layout: signed in, with a verified email.
 */
export function requireAppUser(locals: App.Locals) {
	const user = locals.user;
	if (!user?.id) error(401, 'Sign in to continue');
	if (!user.emailVerified) error(403, 'Verify your email to continue');
	return user;
}
