import { error, json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { fixtures } from '$lib/server/db/schema';
import { CURRENT_SEASON } from '$lib/server/config/season';
import { getCurrentWeek } from '$lib/server/engine/data/fixtures/index';
import { getFixturesWithPredictions } from '$lib/server/engine/data/predictions/userPredictions';
import { requireAppUser } from '$lib/server/app-api/guard';
import { toAppFixture, type AppGameweek } from '$lib/server/app-api/gameweek';
import type { RequestHandler } from './$types';

/**
 * GET /api/app/gameweek?week=12 (week defaults to the current one)
 * The phone app's Home and Predict screens: a gameweek's fixtures with the signed-in user's
 * predictions, from the same engine call as the website's /predictions/[week] page.
 */
export const GET: RequestHandler = async ({ url, locals }) => {
	const user = requireAppUser(locals);

	const currentWeek = await getCurrentWeek();
	const param = url.searchParams.get('week');
	const week = param === null ? currentWeek : Number(param);
	if (!Number.isInteger(week) || week < 1) error(400, 'Invalid week');

	const [weekRows, data] = await Promise.all([
		db
			.selectDistinct({ weekId: fixtures.weekId })
			.from(fixtures)
			.where(eq(fixtures.season, CURRENT_SEASON))
			.orderBy(fixtures.weekId),
		getFixturesWithPredictions(user.id, week, currentWeek)
	]);

	const body: AppGameweek = {
		week,
		currentWeek,
		weeks: weekRows.map((row) => row.weekId),
		fixtures: data.fixturesWithPrediction.map((fixture) =>
			toAppFixture(fixture, data.teamsMap, data.predictionsMap)
		)
	};
	return json(body);
};
