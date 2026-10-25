import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db/index.js';
import { fixtures, type Fixture } from '$lib/server/db/schema.js';
import { cache, CacheKeys, CacheHelpers } from '$lib/server/cache/simple-cache.js';
import { eq, and, isNull, or, inArray, gt, lt } from 'drizzle-orm';
import {
	processPredictionsForFixture,
	recalculateAllLeaderboards
} from '$lib/server/engine/shared/index.js';
import { CURRENT_SEASON } from '$lib/server/config/season';
import type { RequestHandler } from './$types.js';

// Statuses that mean the match hasn't reached a final state yet
const UNFINISHED_STATUSES = ['SCHEDULED', 'TIMED', 'IN_PLAY', 'PAUSED', 'SUSPENDED'];

// A PL match is over ~2h after kickoff - anything still unfinished after this is stuck
const STUCK_AFTER_MS = 2 * 60 * 60 * 1000;

// How far back to look for stuck fixtures (covers a missed weekend of crons)
const STUCK_LOOKBACK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * POST /api/cron/finished-fixtures-checker
 * Safety net that reconciles fixtures with the football API:
 * 1. FINISHED fixtures that are missing scores (last 6 hours)
 * 2. Stuck fixtures - kicked off 2h+ ago but still not FINISHED (last 7 days).
 *    The API can report a match as TIMED while it's being played, so the live updater
 *    can lose track of it - this catches those.
 * Any fixture that becomes FINISHED here has its predictions scored and leaderboards recalculated.
 */
export const POST: RequestHandler = async ({ request }) => {
	try {
		const { force, debug } = await request.json().catch(() => ({}));

		// Check if we ran recently (10 minutes default) - unless forced
		if (!force && CacheHelpers.cronRanRecently('finished-fixtures-checker', 10)) {
			const lastRunMinutesAgo = cache.getAge(CacheKeys.cronJob('finished-fixtures-checker'));
			return json({
				success: true,
				message: 'Finished fixtures check ran recently, skipping',
				last_run_minutes_ago: lastRunMinutesAgo
			});
		}

		// Get API key from environment
		const apiKey = process.env.FOOTBALL_DATA_API_KEY;
		if (!apiKey) {
			throw new Error('FOOTBALL_DATA_API_KEY environment variable is required');
		}

		console.log('🏁 Starting finished fixtures check...');
		const startTime = Date.now();

		// Smart date range - check ALL fixtures in debug mode, recent only in normal mode
		const now = new Date();
		const hoursBack = debug ? null : 6; // null = ALL in debug mode, 6 hours normally
		const timeAgo = hoursBack ? new Date(now.getTime() - hoursBack * 60 * 60 * 1000) : null;
		const stuckBefore = new Date(now.getTime() - STUCK_AFTER_MS);
		const stuckSince = new Date(now.getTime() - STUCK_LOOKBACK_MS);

		if (debug) {
			console.log(`🔍 Debug mode: checking ALL finished fixtures (no time limit)`);
		} else {
			console.log(
				`📅 Normal mode: checking fixtures from ${timeAgo?.toISOString()} to ${now.toISOString()}`
			);
		}

		// 1. FINISHED fixtures without scores
		const missingScoreConditions = [
			eq(fixtures.status, 'FINISHED'),
			or(isNull(fixtures.homeScore), isNull(fixtures.awayScore))
		];
		if (!debug && timeAgo) {
			missingScoreConditions.push(gt(fixtures.matchDate, timeAgo));
		}

		const finishedWithoutScores = await db
			.select()
			.from(fixtures)
			.where(and(...missingScoreConditions))
			.limit(debug ? 100 : 20);

		// 2. Stuck fixtures - should have finished by now but haven't been marked FINISHED
		const stuckFixtures = await db
			.select()
			.from(fixtures)
			.where(
				and(
					eq(fixtures.season, CURRENT_SEASON),
					inArray(fixtures.status, UNFINISHED_STATUSES),
					lt(fixtures.matchDate, stuckBefore),
					gt(fixtures.matchDate, stuckSince)
				)
			)
			.limit(20);

		const fixturesToCheck = new Map<string, Fixture>();
		for (const fixture of [...finishedWithoutScores, ...stuckFixtures]) {
			fixturesToCheck.set(fixture.matchId, fixture);
		}

		if (fixturesToCheck.size === 0) {
			const timeMsg = debug ? 'ever' : `in last ${hoursBack} hours`;
			console.log(`✅ No finished fixtures missing scores ${timeMsg} and no stuck fixtures`);
			CacheHelpers.markCronCompleted('finished-fixtures-checker');
			return json({
				success: true,
				checked: 0,
				updated: 0,
				message: 'No finished fixtures missing scores and no stuck fixtures',
				execution_time: Date.now() - startTime
			});
		}

		console.log(
			`📋 Found ${finishedWithoutScores.length} finished fixtures missing scores, ${stuckFixtures.length} stuck fixtures`
		);
		for (const fixture of fixturesToCheck.values()) {
			console.log(
				`🔍 Fixture ${fixture.id}: ${fixture.homeScore}-${fixture.awayScore}, status=${fixture.status}, kickoff=${fixture.matchDate.toISOString()}`
			);
		}

		// Batch API call with all matchIds
		const matchIdsParam = [...fixturesToCheck.keys()].join(',');
		const MATCHES_API_URL = `https://api.football-data.org/v4/matches?ids=${matchIdsParam}`;
		const response = await fetch(MATCHES_API_URL, {
			headers: {
				'X-Auth-Token': apiKey
			}
		});

		if (!response.ok) {
			if (response.status === 429) {
				console.warn('⚠️ Rate limited - will retry later');
				return json(
					{
						success: false,
						error: 'Rate limited',
						retry_after: 300 // 5 minutes
					},
					{ status: 429 }
				);
			}
			throw new Error(`API request failed with status ${response.status}`);
		}

		const data = await response.json();
		const apiMatches = data.matches || [];

		let updatedCount = 0;
		const updates: any[] = [];
		const newlyFinished: Array<{ id: string; homeScore: number; awayScore: number }> = [];

		for (const apiMatch of apiMatches) {
			const dbFixture = fixturesToCheck.get(apiMatch.id.toString());
			if (!dbFixture) {
				console.log(`⚠️ API match ${apiMatch.id} not found in our database fixtures`);
				continue;
			}

			const newHomeScore: number | null = apiMatch.score?.fullTime?.home ?? null;
			const newAwayScore: number | null = apiMatch.score?.fullTime?.away ?? null;
			const isFinishedWithScores =
				apiMatch.status === 'FINISHED' && newHomeScore !== null && newAwayScore !== null;

			const statusChanged = dbFixture.status !== apiMatch.status;
			const scoreChanged =
				(newHomeScore !== null && newHomeScore !== dbFixture.homeScore) ||
				(newAwayScore !== null && newAwayScore !== dbFixture.awayScore);

			// Never mark a fixture FINISHED without both scores
			if (apiMatch.status === 'FINISHED' && !isFinishedWithScores) {
				console.log(`⚠️ API match ${apiMatch.id} is FINISHED but has no scores yet`);
				continue;
			}

			if (!statusChanged && !scoreChanged) {
				console.log(`ℹ️ Fixture ${dbFixture.id} unchanged (API status: ${apiMatch.status})`);
				continue;
			}

			await db
				.update(fixtures)
				.set({
					status: apiMatch.status,
					homeScore: newHomeScore ?? dbFixture.homeScore,
					awayScore: newAwayScore ?? dbFixture.awayScore,
					lastUpdated: new Date()
				})
				.where(eq(fixtures.id, dbFixture.id));

			updatedCount++;
			updates.push({
				fixture_id: dbFixture.id,
				match_id: apiMatch.id,
				old_status: dbFixture.status,
				new_status: apiMatch.status,
				old_score: `${dbFixture.homeScore ?? 'null'}-${dbFixture.awayScore ?? 'null'}`,
				new_score: `${newHomeScore ?? 'null'}-${newAwayScore ?? 'null'}`
			});

			console.log(
				`✅ Updated fixture ${dbFixture.id}: ${dbFixture.status} ${dbFixture.homeScore ?? 'null'}-${dbFixture.awayScore ?? 'null'} → ${apiMatch.status} ${newHomeScore}-${newAwayScore}`
			);

			if (isFinishedWithScores) {
				newlyFinished.push({ id: dbFixture.id, homeScore: newHomeScore, awayScore: newAwayScore });
			}
		}

		// Mark job as completed
		CacheHelpers.markCronCompleted('finished-fixtures-checker');

		// Score predictions for fixtures that just finished, then refresh leaderboards
		let predictionsProcessed = 0;
		let pointsAwarded = 0;
		let leaderboardResult = null;

		if (newlyFinished.length > 0) {
			try {
				for (const fixture of newlyFinished) {
					const result = await processPredictionsForFixture(
						fixture.id,
						fixture.homeScore,
						fixture.awayScore
					);
					predictionsProcessed += result.processed;
					pointsAwarded += result.pointsAllocated;
				}

				console.log(
					`✅ Predictions processed: ${predictionsProcessed} predictions, ${pointsAwarded} points across ${newlyFinished.length} fixtures`
				);

				if (predictionsProcessed > 0) {
					// Force - points just changed, so cached leaderboards are stale
					leaderboardResult = await recalculateAllLeaderboards(CURRENT_SEASON, true);
					CacheHelpers.markCronCompleted('leaderboards');
					console.log(`✅ Leaderboards recalculated: ${leaderboardResult.length} updated`);
				}
			} catch (updateError) {
				console.error('⚠️ Failed to update predictions/leaderboards:', updateError);
				// Don't fail the main job - prediction-safety-check will retry scoring
			}
		}

		const executionTime = Date.now() - startTime;
		console.log(
			`🏁 Finished fixtures check completed: ${fixturesToCheck.size} checked, ${updatedCount} updated in ${executionTime}ms`
		);

		return json({
			success: true,
			checked: fixturesToCheck.size,
			updated: updatedCount,
			updates,
			execution_time: executionTime,
			message: `Checked ${fixturesToCheck.size} fixtures, updated ${updatedCount}`,
			prediction_update: {
				fixtures_finished: newlyFinished.length,
				predictions_processed: predictionsProcessed,
				points_awarded: pointsAwarded
			},
			leaderboard_update: {
				leaderboards_updated: leaderboardResult?.length ?? 0
			}
		});
	} catch (error) {
		console.error('❌ Finished fixtures check failed:', error);

		return json(
			{
				success: false,
				error: error instanceof Error ? error.message : 'Unknown error',
				timestamp: new Date().toISOString()
			},
			{ status: 500 }
		);
	}
};
