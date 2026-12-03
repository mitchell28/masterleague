import { error, json } from '@sveltejs/kit';
import { desc, eq } from 'drizzle-orm';
import { db, fixtures, predictions } from '$lib/server/db';
import { requireAppUser } from '$lib/server/app-api/guard';
import { parseScore } from '$lib/server/app-api/crowd';
import { toCrowd, type ScoreCount } from '$lib/server/app-api/crowd';
import type { RequestHandler } from './$types';

/**
 * GET /api/app/fixtures/[id]/crowd
 * How everyone called one match (home win / draw / away win shares, and how many picked your
 * score), for the phone app's first-pick reveal. Counts only, never who picked what.
 *
 * A pick is saved to the player's active league, so the same player can have one per league:
 * each player counts once, with their latest pick.
 *
 * Before sign-up (the welcome screen's first pick) a guest may ask with `?home=2&away=1`: their
 * pick isn't saved yet, so it's counted here as if it were, and "same as you" excludes it as usual.
 */
export const GET: RequestHandler = async ({ params, locals, url }) => {
	const guestPick = locals.user?.id ? null : parseScore(url.searchParams.get('home'), url.searchParams.get('away'));
	const user = guestPick ? null : requireAppUser(locals);

	const rows = await db
		.select({ userId: predictions.userId, home: predictions.predictedHomeScore, away: predictions.predictedAwayScore })
		.from(predictions)
		.where(eq(predictions.fixtureId, params.id))
		.orderBy(desc(predictions.createdAt));

	// No picks yet is normal; a match that doesn't exist is a 404, like an unknown league.
	if (!rows.length || guestPick) {
		const [fixture] = await db.select({ id: fixtures.id }).from(fixtures).where(eq(fixtures.id, params.id)).limit(1);
		if (!fixture) error(404, 'Match not found');
	}

	const latest = new Map<string, { home: number; away: number }>();
	for (const r of rows) if (!latest.has(r.userId)) latest.set(r.userId, { home: r.home, away: r.away });
	if (guestPick) latest.set('guest', guestPick);

	const byScore = new Map<string, ScoreCount>();
	for (const p of latest.values()) {
		const key = `${p.home}-${p.away}`;
		const entry = byScore.get(key) ?? { home: p.home, away: p.away, count: 0 };
		entry.count++;
		byScore.set(key, entry);
	}

	return json(toCrowd(params.id, [...byScore.values()], guestPick ?? latest.get(user!.id) ?? null));
};
