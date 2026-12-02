/**
 * The email and password between "Create account" (or an unverified sign-in) and the code screen,
 * so the app can sign in once the email is verified, as the website does. Memory only, never
 * stored: if the app restarts in between, the code still verifies and the player signs in by hand.
 */
type Pending = { email: string; password: string; returning: boolean };

let pending: Pending | null = null;

export const pendingAccount = {
	set(value: Pending) {
		pending = value;
	},
	/** Returns the held details for this email once, then forgets them. */
	take(email: string): Pending | null {
		const value = pending && pending.email.toLowerCase() === email.toLowerCase() ? pending : null;
		pending = null;
		return value;
	},
};
