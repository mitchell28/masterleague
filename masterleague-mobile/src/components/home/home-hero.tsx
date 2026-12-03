/**
 * The top of Home. It shows what's useful right now:
 *  Live       while matches are on: each live score next to your pick and what it's earning
 *  Kick-off   while matches are open: the Kick-off card (kickoff-card.tsx), with a way into Predict
 *             when some still need a score
 *  My week    once the gameweek's matches are done: this gameweek's points and hits
 * In the welcome screen's language: uppercase display type, white with white-70% secondary text,
 * mint as the only accent, Liquid Glass surfaces.
 */
import { format } from 'date-fns';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Eyebrow, GlassBox, short, useNow } from '@/components/home/hero-kit';
import { KickoffCardHero } from '@/components/home/kickoff-card';
import { LiveDot } from '@/components/home/section-header';
import { Text } from '@/components/ui/text';
import type { MatchFixture, Prediction } from '@/lib/fixtures';
import { brand, useInk } from '@/lib/theme';

type HeroVariant = 'kickoff' | 'week' | 'live';

export type HeroProps = {
	week: number | null;
	/** Open matches (still predictable), in kick-off order. */
	open: MatchFixture[];
	predicted: number;
	liveCount: number;
	nextLock: Date | null;
	pick: (id: string) => Prediction | null;
	/** Every fixture this gameweek, whatever its state. */
	fixtures: MatchFixture[];
	/** Points the server has awarded for each of your picks (null until the match is scored). */
	pointsById: Record<string, number | null>;
	/** Changes a pick (undefined once the match has locked). */
	edit: (f: MatchFixture) => ((p: Prediction) => void) | undefined;
};

/** Which hero fits the gameweek's state right now. */
function heroFor({ open, fixtures }: Pick<HeroProps, 'open' | 'fixtures'>): HeroVariant {
	if (fixtures.some((f) => f.status === 'IN_PLAY')) return 'live';
	if (open.length > 0) return 'kickoff';
	return 'week';
}

export function HomeHero(props: HeroProps) {
	const variant = heroFor(props);
	if (props.open.length === 0 && variant === 'kickoff') return <NothingOpen week={props.week} liveCount={props.liveCount} />;
	switch (variant) {
		case 'kickoff':
			return <KickoffCardHero {...props} />;
		case 'week':
			return <MyWeekHero {...props} />;
		case 'live':
			return <LiveHero {...props} />;
	}
}

function NothingOpen({ week, liveCount }: { week: number | null; liveCount: number }) {
	return (
		<View className="gap-2 py-6">
			<Eyebrow>{week ? `Gameweek ${week}` : 'This week'}</Eyebrow>
			<Text className="font-display-regular text-[32px] leading-[37px] tracking-[-0.2px] text-foreground uppercase">
				{liveCount ? 'Matches under way' : 'Nothing to predict yet'}
			</Text>
			<Text className="text-[16px] leading-6 text-muted-foreground">
				{liveCount ? `${liveCount} live now. Your picks are locked in.` : 'Fixtures appear here as soon as they’re out.'}
			</Text>
		</View>
	);
}

/* ---------- shared bits ---------- */

/** The game's scoring: 3 for the exact score, 1 for the right result, times the match multiplier. */
function pointsFor(pick: Prediction, home: number, away: number, multiplier: number) {
	if (pick.home === home && pick.away === away) return 3 * multiplier;
	return Math.sign(pick.home - pick.away) === Math.sign(home - away) ? multiplier : 0;
}

function OutcomePill({ pick, home, away, multiplier }: { pick: Prediction | null; home: number; away: number; multiplier: number }) {
	if (!pick) return <Pill tone="none">No pick</Pill>;
	const pts = pointsFor(pick, home, away, multiplier);
	if (pick.home === home && pick.away === away) return <Pill tone="exact">Exact +{pts}</Pill>;
	if (pts > 0) return <Pill tone="result">Result +{pts}</Pill>;
	return <Pill tone="none">0 pts</Pill>;
}

function Pill({ children, tone }: { children: React.ReactNode; tone: 'exact' | 'result' | 'none' }) {
	const c = useInk();
	const style =
		tone === 'exact'
			? { backgroundColor: brand.mint, color: brand.mintInk }
			: tone === 'result'
				? { backgroundColor: c.accentSoft, color: c.accent }
				: { backgroundColor: c.chip, color: c.soft };
	return (
		<View className="h-7 items-center justify-center rounded-full px-2.5" style={{ backgroundColor: style.backgroundColor }}>
			<Text className="font-body-semibold text-[12px]" style={{ color: style.color, fontVariant: ['tabular-nums'] }}>
				{children}
			</Text>
		</View>
	);
}

/* ---------- My week ---------- */

function MyWeekHero({ week, fixtures, pointsById, pick, open, predicted, nextLock }: HeroProps) {
	const now = useNow(30_000);
	const scored = fixtures.filter((f) => pointsById[f.id] != null);
	const points = scored.reduce((sum, f) => sum + (pointsById[f.id] ?? 0), 0);
	const exact = scored.filter((f) => {
		const p = pick(f.id);
		return p && p.home === f.homeScore && p.away === f.awayScore;
	}).length;
	const results = scored.filter((f) => (pointsById[f.id] ?? 0) > 0).length - exact;
	const left = open.length - predicted;
	return (
		<View className="gap-4 pt-2">
			<View className="gap-1">
				<Eyebrow mint>{week ? `Gameweek ${week} so far` : 'This week so far'}</Eyebrow>
				<View className="flex-row items-baseline gap-2">
					<Text className="font-display-bold text-[72px] leading-[76px] tracking-[-2px] text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
						{points}
					</Text>
					<Text className="font-display-regular text-[24px] text-muted-foreground uppercase">pts</Text>
				</View>
			</View>
			<View className="flex-row flex-wrap gap-2">
				<Pill tone="exact">{`${exact} exact`}</Pill>
				<Pill tone="result">{`${results} results`}</Pill>
				<Pill tone="none">{`${scored.length} of ${fixtures.length} played`}</Pill>
			</View>
			{left > 0 && nextLock ? (
				<Text className="text-[15px] text-muted-foreground">
					{left} still to predict · next locks in {short(nextLock, now)}
				</Text>
			) : null}
		</View>
	);
}

/* ---------- Live ---------- */

function LiveHero({ fixtures, pick }: HeroProps) {
	const now = useNow(30_000);
	const c = useInk();
	const live = fixtures.filter((f) => f.status === 'IN_PLAY');
	const upcoming = fixtures
		.filter((f) => f.status === 'TIMED' && f.kickoff.getTime() > now.getTime())
		.sort((a, b) => a.kickoff.getTime() - b.kickoff.getTime())
		.slice(0, 3);
	const rows = live.length ? live : upcoming;
	const livePoints = live.reduce((sum, f) => {
		const p = pick(f.id);
		return p && f.homeScore != null && f.awayScore != null ? sum + pointsFor(p, f.homeScore, f.awayScore, f.pointsMultiplier) : sum;
	}, 0);
	return (
		<View className="gap-4 pt-2">
			<View className="flex-row items-end justify-between">
				<View className="gap-1">
					<View className="flex-row items-center gap-2">
						{live.length ? <LiveDot /> : null}
						<Eyebrow mint={!live.length}>{live.length ? `${live.length} live now` : 'Nothing live yet'}</Eyebrow>
					</View>
					<Text className="font-display-regular text-[28px] leading-[33px] tracking-[-0.2px] text-foreground uppercase">
						{live.length ? 'Your picks live' : 'Next up'}
					</Text>
				</View>
				{live.length ? (
					<Text className="font-display-bold text-highlight pb-1 text-[28px]" style={{ fontVariant: ['tabular-nums'] }}>
						+{livePoints} pts
					</Text>
				) : null}
			</View>
			{rows.length ? (
				<GlassBox radius={22} className="px-4 py-2">
					{rows.map((f, i) => {
						const p = pick(f.id);
						return (
							<View
								key={f.id}
								className="flex-row items-center gap-3 py-3"
								style={i > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.divider } : undefined}
							>
								<View className="flex-row items-center gap-2">
									<Image source={{ uri: f.home.crest }} style={{ width: 26, height: 26 }} contentFit="contain" />
									<Text className="font-display-bold w-14 text-center text-[18px] text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
										{live.length ? `${f.homeScore ?? 0}–${f.awayScore ?? 0}` : format(f.kickoff, 'H:mm')}
									</Text>
									<Image source={{ uri: f.away.crest }} style={{ width: 26, height: 26 }} contentFit="contain" />
								</View>
								<View className="flex-1">
									<Text className="text-[13px] text-muted-foreground">{live.length ? (f.minute ? `${f.minute}'` : 'Live') : format(f.kickoff, 'EEE d MMM')}</Text>
									<Text className="font-body-semibold text-[14px] text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
										{p ? `Your pick ${p.home}–${p.away}` : 'No pick'}
									</Text>
								</View>
								{live.length ? (
									<OutcomePill pick={p} home={f.homeScore ?? 0} away={f.awayScore ?? 0} multiplier={f.pointsMultiplier} />
								) : p ? (
									<Pill tone="result">Picked</Pill>
								) : (
									<Pill tone="none">To pick</Pill>
								)}
							</View>
						);
					})}
				</GlassBox>
			) : (
				<Text className="text-[15px] text-muted-foreground">No more matches this gameweek.</Text>
			)}
		</View>
	);
}
