import { error, json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db, member, organization } from '$lib/server/db';
import { CURRENT_SEASON } from '$lib/server/config/season';
import { getLeaderboard } from '$lib/server/engine/shared/index';
import { requireAppUser } from '$lib/server/app-api/guard';
import type { AppLeague, AppMe } from '$lib/server/app-api/me';
import { deleteAccount } from '$lib/server/app-api/delete-account';
import type { RequestHandler } from './$types';

/**
 * GET /api/app/me
 * Who's signed in and where they stand in each league, ranked exactly as the website's leaderboard
 * (same `getLeaderboard()`, so ties and banned users are handled the same way).
 */
export const GET: RequestHandler = async ({ locals }) => {
	const user = requireAppUser(locals);

	const memberships = await db
		.select({
			id: organization.id,
			name: organization.name,
			slug: organization.slug,
			role: member.role
		})
		.from(member)
		.innerJoin(organization, eq(member.organizationId, organization.id))
		.where(eq(member.userId, user.id));

	const leagues = await Promise.all(
		memberships.map(async (league): Promise<AppLeague> => {
			const table = await getLeaderboard(league.id, CURRENT_SEASON);
			const mine = table.find((entry) => entry.userId === user.id);
			return {
				id: league.id,
				name: league.name,
				slug: league.slug ?? '',
				isMain: league.slug === 'master-league',
				role: league.role,
				players: table.length,
				position: mine?.position ?? null,
				points: mine?.points ?? 0,
				exact: mine?.correctScorelines ?? 0
			};
		})
	);
	// Main league first, then the rest by name.
	leagues.sort((a, b) => Number(b.isMain) - Number(a.isMain) || a.name.localeCompare(b.name));

	const body: AppMe = {
		user: { id: user.id, name: user.name, email: user.email, image: user.image ?? null },
		leagues
	};
	return json(body);
};

/**
 * DELETE /api/app/me
 * Deletes the signed-in player's account and their data, from Settings → Delete account. Apple
 * requires account deletion inside the app (Guideline 5.1.1(v)). Signed in is enough: an unverified
 * account can be deleted too, so this doesn't use requireAppUser's verified-email rule.
 */
export const DELETE: RequestHandler = async ({ locals }) => {
	const userId = locals.user?.id;
	if (!userId) error(401, 'Sign in to continue');
	await deleteAccount(userId);
	return json({ deleted: true });
};
