import { error, json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { fixtures } from '$lib/server/db/schema';
import { CURRENT_SEASON } from '$lib/server/config/season';
import { getCurrentWeek } from '$lib/server/engine/data/fixtures/index';
import { getFixturesWithPredictions } from '$lib/server/engine/data/predictions/userPredictions';
import { requireAppUser } from '$lib/server/app-api/guard';
import { parseWeekParam, toAppFixture, type AppGameweek } from '$lib/server/app-api/gameweek';
import type { RequestHandler } from './$types';

/**
 * GET /api/app/gameweek?week=12 (week defaults to the current one)
 * The phone app's Home and Predict screens: a gameweek's fixtures with the signed-in user's
 * predictions, from the same engine call as the website's /predictions/[week] page.
 */
export const GET: RequestHandler = async ({ url, locals }) => {
	const user = requireAppUser(locals);

	const param = url.searchParams.get('week');
	const asked = param === null ? null : parseWeekParam(param);
	if (param !== null && asked === null) error(400, 'Invalid week');

	const [currentWeek, weekRows] = await Promise.all([
		getCurrentWeek(),
		db
			.selectDistinct({ weekId: fixtures.weekId })
			.from(fixtures)
			.where(eq(fixtures.season, CURRENT_SEASON))
			.orderBy(fixtures.weekId)
	]);
	const weeks = weekRows.map((row) => row.weekId);
	// A week the season doesn't have is a 404, not an empty week (and not a cache entry per guess).
	if (asked !== null && !weeks.includes(asked)) error(404, 'No such week this season');
	const week = asked ?? currentWeek;

	const data = await getFixturesWithPredictions(user.id, week, currentWeek);

	const body: AppGameweek = {
		week,
		currentWeek,
		weeks,
		fixtures: data.fixturesWithPrediction.map((fixture) =>
			toAppFixture(fixture, data.teamsMap, data.predictionsMap)
		)
	};
	return json(body);
};
