import { json } from '@sveltejs/kit';
import { getCurrentWeek } from '$lib/server/engine/data/fixtures/index';
import { getFixturesWithPredictions } from '$lib/server/engine/data/predictions/userPredictions';
import { toAppFixture, type AppFixture } from '$lib/server/app-api/gameweek';
import type { RequestHandler } from './$types';

/** Stands in for a user id when nobody is signed in: it matches no predictions and no league. */
const GUEST = 'guest';

/**
 * GET /api/app/first-pick
 * The match a new player calls on the phone app's welcome screen, before they have an account:
 * the open match that locks soonest this gameweek (or next, if this one is done). Public on
 * purpose, and fixtures only: no predictions, no players.
 */
export const GET: RequestHandler = async ({ setHeaders }) => {
	const currentWeek = await getCurrentWeek();
	let fixture: AppFixture | null = null;
	for (const week of [currentWeek, currentWeek + 1]) {
		const data = await getFixturesWithPredictions(GUEST, week, currentWeek);
		const open = data.fixturesWithPrediction
			.map((f) => toAppFixture(f, data.teamsMap, {}))
			.filter((f) => f.canPredict)
			.sort((a, b) => a.closesAt.localeCompare(b.closesAt));
		fixture = open[0] ?? null;
		if (fixture) break;
	}
	setHeaders({ 'cache-control': 'public, max-age=60' });
	return json({ fixture });
};
