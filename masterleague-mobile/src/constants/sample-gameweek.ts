/**
 * SAMPLE DATA for designing the home and predict screens before they're wired to the API.
 * Kick-offs are real instants (UTC), shown in the phone's own time zone, like the website.
 * Replace with the fixtures endpoint in the API step.
 */
import { CLUBS, clubById, type Club } from '@/constants/clubs';

export type FixtureStatus = 'TIMED' | 'IN_PLAY' | 'FINISHED';

export type SampleFixture = {
	id: string;
	home: Club;
	away: Club;
	kickoff: Date;
	status: FixtureStatus;
	homeScore: number | null;
	awayScore: number | null;
	minute?: number;
	pointsMultiplier: 1 | 2 | 3;
};

export const SAMPLE_GAMEWEEK = 12;

/** Next Saturday 15:00 UTC (a 3pm UK kick-off in winter). */
function nextSaturdayUtc(hourUtc: number, dayOffset = 0): Date {
	const now = new Date();
	const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hourUtc));
	const untilSat = (6 - d.getUTCDay() + 7) % 7 || 7;
	d.setUTCDate(d.getUTCDate() + untilSat + dayOffset);
	return d;
}

const pick = (id: string, fallback: number): Club => clubById(id) ?? CLUBS[fallback]!;

/** Puts the user's club and first rival in the headline fixture when they picked them. */
export function buildSampleGameweek(clubId: string | null, rivalId: string | null): SampleFixture[] {
	const headlineHome = clubId ? pick(clubId, 0) : pick('ars', 0);
	const headlineAway = rivalId ? pick(rivalId, 19) : headlineHome.id === 'tot' ? pick('ars', 0) : pick('tot', 19);
	const used = new Set([headlineHome.id, headlineAway.id]);
	const rest = CLUBS.filter((c) => !used.has(c.id));
	const pair = (i: number): [Club, Club] => [rest[i * 2]!, rest[i * 2 + 1]!];

	const live = pair(0);
	return [
		{
			id: 'f-live',
			home: live[0],
			away: live[1],
			kickoff: new Date(Date.now() - 62 * 60_000),
			status: 'IN_PLAY',
			homeScore: 1,
			awayScore: 1,
			minute: 62,
			pointsMultiplier: 1,
		},
		{
			id: 'f-headline',
			home: headlineHome,
			away: headlineAway,
			kickoff: nextSaturdayUtc(17, 0),
			status: 'TIMED',
			homeScore: null,
			awayScore: null,
			pointsMultiplier: 3,
		},
		...[1, 2, 3, 4, 5].map((i): SampleFixture => {
			const [home, away] = pair(i);
			return {
				id: `f-${i}`,
				home,
				away,
				kickoff: nextSaturdayUtc(i < 3 ? 15 : 14, i < 3 ? 0 : 1),
				status: 'TIMED',
				homeScore: null,
				awayScore: null,
				pointsMultiplier: i === 2 ? 2 : 1,
			};
		}),
	];
}
