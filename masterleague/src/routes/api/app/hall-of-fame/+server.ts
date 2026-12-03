import { json } from '@sveltejs/kit';
import { rollOfHonour } from '$lib/hall-of-fame';
import { requireAppUser } from '$lib/server/app-api/guard';
import { toAppHallOfFame } from '$lib/server/app-api/hall-of-fame';
import type { RequestHandler } from './$types';

/**
 * GET /api/app/hall-of-fame
 * The phone app's Hall of Fame: every champion, the all-time title count and the longest streak,
 * from the same roll as the website's /hall-of-fame page.
 */
export const GET: RequestHandler = async ({ locals }) => {
	requireAppUser(locals);
	return json(toAppHallOfFame(rollOfHonour));
};
