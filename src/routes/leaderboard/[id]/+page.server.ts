import { db } from '$lib/server/db';
import { predictions as predictionsTable, fixtures } from '$lib/server/db/schema';
import { user } from '$lib/server/db/auth/auth-schema';
import { eq, and, gte, desc, isNull, or } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { CURRENT_SEASON } from '$lib/server/config/season';

export const load = (async ({ params, locals }) => {
	// Check for authentication
	if (!locals.session) {
		throw redirect(303, '/auth/login');
	}

	const userId = params.id;
	const currentDate = new Date();
	const leaderboardUser = await db.query.user.findFirst({
		where: and(eq(user.id, userId), or(eq(user.banned, false), isNull(user.banned))),
		columns: { id: true }
	});

	if (!leaderboardUser) {
		throw error(404, 'User not found');
	}

	// First try to find the current week with upcoming or in-play fixtures
	const upcomingWeek = await db
		.selectDistinct({ weekId: fixtures.weekId })
		.from(fixtures)
		.innerJoin(predictionsTable, eq(predictionsTable.fixtureId, fixtures.id))
		.where(
			and(
				eq(predictionsTable.userId, userId),
				eq(fixtures.season, CURRENT_SEASON),
				gte(fixtures.matchDate, currentDate)
			)
		)
		.orderBy(fixtures.weekId)
		.limit(1)
		.then((rows) => rows[0]?.weekId);

	if (upcomingWeek) {
		throw redirect(302, `/leaderboard/${userId}/${upcomingWeek}`);
	}

	// If no upcoming fixtures, get the most recent week with predictions
	const recentWeek = await db
		.selectDistinct({ weekId: fixtures.weekId })
		.from(fixtures)
		.innerJoin(predictionsTable, eq(predictionsTable.fixtureId, fixtures.id))
		.where(and(eq(predictionsTable.userId, userId), eq(fixtures.season, CURRENT_SEASON)))
		.orderBy(desc(fixtures.weekId))
		.limit(1)
		.then((rows) => rows[0]?.weekId);

	if (recentWeek) {
		throw redirect(302, `/leaderboard/${userId}/${recentWeek}`);
	}

	// If no weeks with predictions found, get the earliest week available
	const firstWeek = await db
		.selectDistinct({ weekId: fixtures.weekId })
		.from(fixtures)
		.where(eq(fixtures.season, CURRENT_SEASON))
		.orderBy(fixtures.weekId)
		.limit(1)
		.then((rows) => rows[0]?.weekId);

	if (firstWeek) {
		throw redirect(302, `/leaderboard/${userId}/${firstWeek}`);
	}

	// Fallback to week 1 if nothing else was found
	throw redirect(302, `/leaderboard/${userId}/1`);
}) satisfies PageServerLoad;
