import { error, json } from '@sveltejs/kit';
import { inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { fixtures } from '$lib/server/db/schema';
import { submitPrediction } from '$lib/server/engine/data/predictions';
import { clearFixtureCache } from '$lib/server/engine/data/predictions/userPredictions';
import { requireAppUser } from '$lib/server/app-api/guard';
import { savePredictionsSchema } from '$lib/server/app-api/gameweek';
import type { RequestHandler } from './$types';

/**
 * PUT /api/app/predictions  { predictions: [{ fixtureId, home, away }] }
 * Saves the phone app's predictions through the same engine call as the website's
 * submitPredictions action, so the kick-off cutoff and league scoping are the server's.
 */
export const PUT: RequestHandler = async ({ request, locals }) => {
	const user = requireAppUser(locals);

	const parsed = savePredictionsSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) error(400, parsed.error.issues[0]?.message ?? 'Invalid predictions');
	const list = parsed.data.predictions;
	const fixtureIds = list.map((p) => p.fixtureId);

	try {
		await submitPrediction(
			user.id,
			list.map((p) => ({ fixtureId: p.fixtureId, homeScore: p.home, awayScore: p.away }))
		);
	} catch (err) {
		const message = err instanceof Error ? err.message : '';
		if (message.includes('cutoff time has passed'))
			error(409, 'Predictions have closed for one or more of these matches');
		if (message.includes('not found')) error(404, 'One or more of these matches no longer exists');
		if (message.includes('member of an organization')) error(403, 'Join a league to make predictions');
		throw err;
	} finally {
		// Saves happen one by one, so a late failure can leave earlier ones saved: always drop this
		// user's cached weeks so the app's refetch shows what was actually stored.
		const weeks = await db
			.selectDistinct({ weekId: fixtures.weekId })
			.from(fixtures)
			.where(inArray(fixtures.id, fixtureIds));
		for (const { weekId } of weeks) clearFixtureCache(weekId, user.id);
	}

	return json({ saved: list.length });
};
