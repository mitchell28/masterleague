import { error, json } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db, member, organization } from '$lib/server/db';
import { CURRENT_SEASON } from '$lib/server/config/season';
import { getLeaderboard } from '$lib/server/engine/shared/index';
import { requireAppUser } from '$lib/server/app-api/guard';
import { toLeagueTable } from '$lib/server/app-api/league';
import type { RequestHandler } from './$types';

/**
 * GET /api/app/leagues/[id]
 * One league's table for the phone app, ranked by the website's `getLeaderboard()`. Members only:
 * anyone else gets the same 404 as a league that doesn't exist, so ids can't be probed.
 */
export const GET: RequestHandler = async ({ params, locals }) => {
	const user = requireAppUser(locals);

	const [league] = await db
		.select({ id: organization.id, name: organization.name, slug: organization.slug })
		.from(member)
		.innerJoin(organization, eq(member.organizationId, organization.id))
		.where(and(eq(member.organizationId, params.id), eq(member.userId, user.id)))
		.limit(1);
	if (!league) error(404, 'League not found');

	const entries = await getLeaderboard(league.id, CURRENT_SEASON);
	return json(toLeagueTable(league, entries, user.id));
};
