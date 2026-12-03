/**
 * Fills the LOCAL dev database with made-up players, so leaderboards, the crowd and movement have
 * something to show. Refuses to run against anything but localhost.
 *
 *   pnpm db:seed-local      (then `pnpm dev:local` to serve the app from that database)
 *
 * What it makes, the same every run (seeded random numbers), replacing its own rows each time:
 * - 40 players (`seed-…` ids, @example.com emails, no passwords) in the Master League, each with
 *   their own skill, a picks-rate and some joining a few weeks late, with picks for every
 *   finished match (points scored the same way as the real engine) and most of the next gameweek.
 * - "Sunday League Legends", a mates league: the first local account, 5 of the Master League
 *   players and 9 players who only play there. A pick counts in every league its player is in.
 * - Picks for the first local account (test.player1) too, so it sits mid-table.
 */
import postgres from 'postgres';
import { calculatePredictionPoints } from '../server/engine/shared/utils';

const url = process.env.DATABASE_URL ?? 'postgresql://postgres@localhost:5433/masterleague_dev';
const host = new URL(url).hostname;
if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
	console.error(`Refusing to seed ${host}: this script only writes to a local database.`);
	process.exit(1);
}
const sql = postgres(url, { max: 1, prepare: false });

const NAMES = [
	'Jamie Hargreaves', 'Priya Nair', 'Tom Whitfield', 'Aroha Ngata', 'Callum Reid', 'Sophie Delaney',
	'Marcus Okafor', 'Ellie Brennan', 'Liam Te Rangi', 'Hannah Moss', 'Dan Kowalski', 'Grace Fielding',
	'Ollie Sutherland', 'Mia Tran', 'Ben Ashworth', 'Zara Malik', 'Josh Pennington', 'Ruby Calloway',
	'Kieran Doyle', 'Isla McKenzie', 'Sam Okonkwo', 'Freya Lindqvist', 'Harry Blackwood', 'Ana Silva',
	'Nathan Price', 'Chloe Whitaker', 'Ethan Rawiri', 'Lucy Hartley', 'Ryan Gallagher', 'Maya Patel',
	'Connor Walsh', 'Jess Thornton', 'Alfie Morgan', 'Tia Henare', 'Will Ashby', 'Niamh Kearney',
	'Max Fairbairn', 'Leah Robertson', 'Jack Duffy', 'Emma Vaughan'
];
/** Only in the mates league (their picks are made there). */
const MATES_NAMES = ['Dave Pickering', 'Tama Wihongi', 'Rob Fenwick', 'Georgia Lamb', 'Steve Mulholland', 'Kat Pereira', 'Andy Bristow', 'Mere Tapsell', 'Pete Langford'];
const MATES = 'seed-org-mates';

/** Small seeded RNG (mulberry32), so every run builds the same table. */
let state = 20262027;
function rand() {
	state = (state + 0x6d2b79f5) | 0;
	let t = Math.imul(state ^ (state >>> 15), 1 | state);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pickOf = <T>(list: T[]) => list[Math.floor(rand() * list.length)]!;
const goals = () => pickOf([0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 4]);
const outcome = (h: number, a: number) => Math.sign(h - a);

/** A believable call: exact some of the time, the right result more often, otherwise a miss. */
function call(actual: { h: number; a: number }, skill: { exact: number; result: number }) {
	const r = rand();
	if (r < skill.exact) return { h: actual.h, a: actual.a };
	const wantSame = r < skill.exact + skill.result;
	for (let i = 0; i < 50; i++) {
		const h = goals();
		const a = goals();
		const same = outcome(h, a) === outcome(actual.h, actual.a);
		if (same === wantSame && !(h === actual.h && a === actual.a)) return { h, a };
	}
	return { h: actual.h + 1, a: actual.a };
}

type Fixture = { id: string; weekId: number; status: string; homeScore: number | null; awayScore: number | null; multiplier: number };

async function main() {
	const [ml] = await sql<{ id: string }[]>`select id from organization where slug = 'master-league'`;
	if (!ml) throw new Error('No Master League here: run pnpm db:setup-organization first.');
	const [{ season }] = await sql<{ season: string }[]>`select season from fixtures group by season order by count(*) desc limit 1`;
	const fixtures = await sql<Fixture[]>`
		select id, week_id as "weekId", status, home_score as "homeScore", away_score as "awayScore", points_multiplier as multiplier
		from fixtures where season = ${season} order by match_date`;
	const finished = fixtures.filter((f) => f.status === 'FINISHED' && f.homeScore !== null && f.awayScore !== null);
	// The gameweek still being played (or the next one): its matches not yet finished.
	const unplayed = fixtures.filter((f) => f.status !== 'FINISHED');
	const nextWeek = unplayed.length ? Math.min(...unplayed.map((f) => f.weekId)) : null;
	const upcoming = unplayed.filter((f) => f.weekId === nextWeek);
	const [me] = await sql<{ id: string; name: string }[]>`
		select u.id, u.name from "user" u join member m on m.user_id = u.id
		where m.organization_id = ${ml.id} and u.id not like 'seed-%' order by u.created_at limit 1`;

	await sql.begin(async (tx) => {
		// Clear what earlier runs made (and the local account's league rows, rebuilt below).
		await tx`delete from predictions where user_id like 'seed-%' or organization_id = ${MATES}`;
		await tx`delete from league_table where user_id like 'seed-%' or organization_id = ${MATES}`;
		await tx`delete from member where user_id like 'seed-%' or organization_id = ${MATES}`;
		// Made by the app when the mates league's table is opened; it blocks deleting the league
		await tx`delete from leaderboard_meta where organization_id = ${MATES}`;
		await tx`delete from organization where id = ${MATES}`;
		await tx`delete from "user" where id like 'seed-%'`;

		const now = new Date();
		await tx`insert into organization (id, name, slug, metadata, created_at, updated_at)
			values (${MATES}, 'Sunday League Legends', 'sunday-league-legends', null, ${now}, ${now})`;

		const players = [...NAMES, ...MATES_NAMES].map((name, i) => ({
			id: `seed-${String(i + 1).padStart(2, '0')}`,
			name,
			email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
			skill: { exact: 0.05 + rand() * 0.12, result: 0.35 + rand() * 0.25 },
			rate: 0.8 + rand() * 0.2,
			joinWeek: rand() < 0.2 ? 2 + Math.floor(rand() * 5) : 1,
			mates: i >= NAMES.length
		}));
		await tx`insert into "user" ${tx(
			players.map((p) => ({ id: p.id, name: p.name, email: p.email, email_verified: true, created_at: now, updated_at: now }))
		)}`;
		const members = players.map((p) => ({ id: `${p.id}-member`, user_id: p.id, organization_id: p.mates ? MATES : ml.id, role: 'member', created_at: now }));
		// Five Master League players are in the mates league too.
		for (const p of players.slice(0, 5)) members.push({ id: `${p.id}-mates`, user_id: p.id, organization_id: MATES, role: 'member', created_at: now });
		if (me) members.push({ id: `seed-owner-${me.id}`, user_id: me.id, organization_id: MATES, role: 'owner', created_at: now });
		await tx`insert into member ${tx(members)}`;

		// Picks: everyone for finished matches (scored) and most of the next gameweek (not yet).
		type Row = { id: string; user_id: string; organization_id: string; fixture_id: string; predicted_home_score: number; predicted_away_score: number; points: number; created_at: Date };
		const rows: Row[] = [];
		const add = (userId: string, org: string, f: Fixture, h: number, a: number) => {
			const points = f.status === 'FINISHED' ? calculatePredictionPoints(h, a, f.homeScore, f.awayScore, f.multiplier) : 0;
			rows.push({ id: crypto.randomUUID(), user_id: userId, organization_id: org, fixture_id: f.id, predicted_home_score: h, predicted_away_score: a, points, created_at: now });
		};
		for (const p of players) {
			const org = p.mates ? MATES : ml.id;
			for (const f of finished) {
				if (f.weekId < p.joinWeek || rand() > p.rate) continue;
				const c = call({ h: f.homeScore!, a: f.awayScore! }, p.skill);
				add(p.id, org, f, c.h, c.a);
			}
			for (const f of upcoming) if (rand() < 0.7) add(p.id, org, f, goals(), goals());
		}

		if (me) {
			// The local account: keep the picks it already has, fill in the rest at a middling level.
			const had = new Set((await tx<{ fixture_id: string }[]>`select fixture_id from predictions where user_id = ${me.id} and organization_id = ${ml.id}`).map((r) => r.fixture_id));
			for (const f of finished) {
				if (had.has(f.id) || rand() > 0.9) continue;
				const c = call({ h: f.homeScore!, a: f.awayScore! }, { exact: 0.1, result: 0.45 });
				add(me.id, ml.id, f, c.h, c.a);
			}
			// Score the picks it already had (made before their matches finished).
			const existing = await tx<{ fixture_id: string; h: number; a: number }[]>`
				select fixture_id, predicted_home_score as h, predicted_away_score as a from predictions where user_id = ${me.id}`;
			for (const e of existing) {
				const f = fixtures.find((x) => x.id === e.fixture_id);
				if (f?.status !== 'FINISHED') continue;
				const points = calculatePredictionPoints(e.h, e.a, f.homeScore, f.awayScore, f.multiplier);
				await tx`update predictions set points = ${points} where user_id = ${me.id} and fixture_id = ${f.id}`;
			}
		}
		for (let i = 0; i < rows.length; i += 1000) await tx`insert into predictions ${tx(rows.slice(i, i + 1000))}`;

		// League tables: each member's season over all their picks, whichever league they were made in.
		await tx`delete from league_table where organization_id in (${ml.id}, ${MATES}) and season = ${season}`;
		await tx`
			insert into league_table (id, user_id, organization_id, season, total_points, correct_scorelines, correct_outcomes, predicted_fixtures, completed_fixtures, last_updated)
			select gen_random_uuid()::text, m.user_id, m.organization_id, ${season},
				coalesce(sum(p.points) filter (where f.status = 'FINISHED'), 0),
				count(*) filter (where f.status = 'FINISHED' and p.points = 3 * f.points_multiplier),
				count(*) filter (where f.status = 'FINISHED' and p.points > 0 and p.points <> 3 * f.points_multiplier),
				count(p.id), count(*) filter (where f.status = 'FINISHED'), now()
			from member m
			left join predictions p on p.user_id = m.user_id
			left join fixtures f on f.id = p.fixture_id and f.season = ${season}
			where m.organization_id in (${ml.id}, ${MATES})
			group by m.user_id, m.organization_id`;

		console.log(`Seeded ${players.length} players and ${rows.length} picks over ${finished.length} finished matches (season ${season}),`);
		console.log(`plus ${upcoming.length} matches in gameweek ${nextWeek}, and the mates league "Sunday League Legends"${me ? ` with ${me.name}` : ''}.`);
	});

	const top = await sql`select u.name, lt.total_points from league_table lt join "user" u on u.id = lt.user_id
		where lt.organization_id = ${ml.id} and lt.season = ${season} order by lt.total_points desc limit 5`;
	console.table(top);
	await sql.end();
}

main().catch(async (err) => {
	console.error(err);
	await sql.end();
	process.exit(1);
});
