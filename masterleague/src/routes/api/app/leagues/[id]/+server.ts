import { error, json } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db, member, organization } from '$lib/server/db';
import { CURRENT_SEASON } from '$lib/server/config/season';
import { getLeaderboard } from '$lib/server/engine/shared/index';
import { getWeeklyPointsByOrganization } from '$lib/server/engine/analytics/weekly-points';
import { requireAppUser } from '$lib/server/app-api/guard';
import { latestWeekForm, toLeagueTable, type LeagueView } from '$lib/server/app-api/league';
import type { RequestHandler } from './$types';

/** Per-week points only change when a match is scored; a short cache spares the big league's sum. */
const WEEKS_TTL = 2 * 60_000;
const weeksCache = new Map<string, { at: number; rows: Awaited<ReturnType<typeof getWeeklyPointsByOrganization>> }>();

async function weeklyRows(leagueId: string) {
	const key = `${leagueId}:${CURRENT_SEASON}`;
	const hit = weeksCache.get(key);
	if (hit && Date.now() - hit.at < WEEKS_TTL) return hit.rows;
	const rows = await getWeeklyPointsByOrganization(leagueId, CURRENT_SEASON);
	weeksCache.set(key, { at: Date.now(), rows });
	return rows;
}

/**
 * GET /api/app/leagues/[id]?view=season|week
 * One league's table for the phone app, ranked by the website's `getLeaderboard()`, with each
 * player's latest gameweek and how many places it moved them. `view=week` ranks by that gameweek
 * instead. Members only: anyone else gets the same 404 as a league that doesn't exist, so ids
 * can't be probed.
 */
export const GET: RequestHandler = async ({ params, locals, url }) => {
	const user = requireAppUser(locals);
	const view: LeagueView = url.searchParams.get('view') === 'week' ? 'week' : 'season';

	const [league] = await db
		.select({ id: organization.id, name: organization.name, slug: organization.slug })
		.from(member)
		.innerJoin(organization, eq(member.organizationId, organization.id))
		.where(and(eq(member.organizationId, params.id), eq(member.userId, user.id)))
		.limit(1);
	if (!league) error(404, 'League not found');

	const [entries, weeks] = await Promise.all([getLeaderboard(league.id, CURRENT_SEASON), weeklyRows(league.id)]);
	const { gameweek, form } = latestWeekForm(weeks);
	return json(toLeagueTable(league, entries, user.id, { view, gameweek, form }));
};
