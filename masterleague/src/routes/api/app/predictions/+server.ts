import { error, json } from '@sveltejs/kit';
import { inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { fixtures } from '$lib/server/db/schema';
import { submitPrediction } from '$lib/server/engine/data/predictions';
import {
	canPredictFixture,
	clearFixtureCache
} from '$lib/server/engine/data/predictions/userPredictions';
import { requireAppUser } from '$lib/server/app-api/guard';
import { savePredictionsSchema, unsavableFixtures } from '$lib/server/app-api/gameweek';
import type { RequestHandler } from './$types';

/**
 * PUT /api/app/predictions  { predictions: [{ fixtureId, home, away }] }
 * Saves the phone app's predictions through the same engine call as the website's
 * submitPredictions action, so the kick-off cutoff and league scoping are the server's.
 *
 * All or nothing: if any match is unknown (404) or closed (409), nothing is saved, and the answer
 * lists those matches as `fixtureIds` so the app can drop them.
 */
export const PUT: RequestHandler = async ({ request, locals }) => {
	const user = requireAppUser(locals);

	const body = await request.json().catch(() => undefined);
	if (body === undefined) error(400, 'Invalid JSON body');
	const parsed = savePredictionsSchema.safeParse(body);
	if (!parsed.success) error(400, parsed.error.issues[0]?.message ?? 'Invalid predictions');
	const list = parsed.data.predictions;
	const fixtureIds = list.map((p) => p.fixtureId);

	// The engine saves one by one and stops at the first bad match, which would leave the earlier
	// ones saved behind a 409. Check them all first, with the engine's own cutoff rule.
	const rows = await db
		.select({
			id: fixtures.id,
			weekId: fixtures.weekId,
			matchDate: fixtures.matchDate,
			status: fixtures.status
		})
		.from(fixtures)
		.where(inArray(fixtures.id, fixtureIds));
	const { missing, closed } = unsavableFixtures(fixtureIds, rows, canPredictFixture);
	if (missing.length)
		return json(
			{ message: 'One or more of these matches no longer exists', fixtureIds: missing },
			{ status: 404 }
		);
	if (closed.length)
		return json(
			{ message: 'Predictions have closed for one or more of these matches', fixtureIds: closed },
			{ status: 409 }
		);

	try {
		await submitPrediction(
			user.id,
			list.map((p) => ({ fixtureId: p.fixtureId, homeScore: p.home, awayScore: p.away }))
		);
	} catch (err) {
		// Still possible when a match crosses its cutoff between the check above and the save.
		const message = err instanceof Error ? err.message : '';
		if (message.includes('cutoff time has passed'))
			error(409, 'Predictions have closed for one or more of these matches');
		if (message.includes('not found')) error(404, 'One or more of these matches no longer exists');
		if (message.includes('member of an organization'))
			error(403, 'Join a league to make predictions');
		throw err;
	} finally {
		// Saves happen one by one, so a late failure can leave earlier ones saved: always drop this
		// user's cached weeks so the app's refetch shows what was actually stored.
		for (const weekId of new Set(rows.map((r) => r.weekId))) clearFixtureCache(weekId, user.id);
	}

	return json({ saved: list.length });
};
