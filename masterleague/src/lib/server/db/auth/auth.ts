import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { betterAuthOptions } from './betterauth-options';
import { assignUserToDefaultOrganization } from './organization-utils';
import { addUserToLeagueTable } from '$lib/server/utils/league-utils';
import { areSignupsEnabled } from '$lib/server/site-settings';
import { profileProblem } from './profile-limits';

// Create and export the auth instance with hooks
export const auth = betterAuth({
	...betterAuthOptions,

	hooks: {
		// The admin "sign-ups closed" switch has to hold for every caller of Better Auth's sign-up
		// endpoint (the website's form action, the phone app, or a direct POST), not just the web form.
		before: createAuthMiddleware(async (ctx) => {
			if (ctx.path === '/sign-up/email' && !(await areSignupsEnabled())) {
				throw new APIError('FORBIDDEN', {
					code: 'SIGNUPS_CLOSED',
					message: 'Sign-ups are currently closed. Please try again later.'
				});
			}
			if (ctx.path === '/sign-up/email' || ctx.path === '/update-user') {
				const problem = profileProblem(ctx.body);
				if (problem) throw new APIError('BAD_REQUEST', problem);
			}
		}),

		after: createAuthMiddleware(async (ctx) => {
			// Handle email verification completion - add to organization and league table
			if (ctx.path.includes('/email-otp/verify-email')) {
				// Get user from session or newSession
				const user = (ctx.context as any).newSession?.user || (ctx.context as any).returned?.user;

				if (!user) {
					return;
				}

				// Only proceed if email is now verified
				if (!user.emailVerified) {
					return;
				}

				try {
					// Assign user to default organization
					await assignUserToDefaultOrganization(user.id);

					// Get the default organization to add user to league table
					const { db } = await import('../index');
					const { organization } = await import('./auth-schema');
					const { eq } = await import('drizzle-orm');

					const defaultOrg = await db
						.select()
						.from(organization)
						.where(eq(organization.slug, 'master-league'))
						.limit(1);

					if (!defaultOrg[0]) {
						throw new Error('Default organization not found');
					}

					// Add user to league table
					await addUserToLeagueTable(user.id, defaultOrg[0].id);
				} catch (error) {
					// Re-throw with context for upstream error handling
					throw new Error(
						`Failed to complete user setup after email verification for user ${user.id}: ${
							error instanceof Error ? error.message : 'Unknown error'
						}`
					);
				}
			}
		})
	}
});

// Export types
export type Auth = typeof auth;

export default auth;
