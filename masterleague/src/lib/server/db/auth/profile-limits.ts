/**
 * Limits on what Better Auth's own endpoints accept for a name and email. Better Auth checks the
 * email's shape but not its length, and takes any string as a name (even ""), so a direct POST to
 * /api/auth/sign-up/email (the phone app, or anyone) could store a blank or 10,000-character name
 * that then shows on every leaderboard. The website's form checks its own fields before it gets here.
 */
export const MAX_NAME_LENGTH = 100;
/** RFC 5321's limit for a whole address. */
export const MAX_EMAIL_LENGTH = 254;

export type ProfileProblem = { code: 'INVALID_NAME' | 'INVALID_EMAIL'; message: string };

/**
 * The first problem with a sign-up or profile-update body, or null when it's fine. Fields that are
 * missing are left to Better Auth (an update may change only some fields; sign-up requires them).
 */
export function profileProblem(body: unknown): ProfileProblem | null {
	if (!body || typeof body !== 'object') return null;
	const { name, email } = body as { name?: unknown; email?: unknown };
	if (typeof name === 'string' && (name.trim().length === 0 || name.length > MAX_NAME_LENGTH))
		return {
			code: 'INVALID_NAME',
			message: `Enter your name (up to ${MAX_NAME_LENGTH} characters)`
		};
	if (typeof email === 'string' && email.length > MAX_EMAIL_LENGTH)
		return { code: 'INVALID_EMAIL', message: 'That email address is too long' };
	return null;
}
