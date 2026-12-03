/**
 * TanStack Query over the backend's `/api/app/*` routes. One key per route; a mutation invalidates
 * exactly the keys it changes.
 */
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import type { AppCrowd, AppFirstPick, AppFixture, AppGameweek, AppHallOfFame, AppInvite, AppLeagueTable, AppMe, LeagueView, SavePredictionsBody } from '@/lib/api-types';
import type { Prediction } from '@/lib/fixtures';

export const keys = {
	me: ['me'] as const,
	/** `null` is "the current gameweek", which the server works out. */
	gameweek: (week: number | null) => ['gameweek', week] as const,
	league: (id: string, view: LeagueView) => ['league', id, view] as const,
	crowd: (fixtureId: string) => ['crowd', fixtureId] as const,
	firstPick: ['first-pick'] as const,
	guestCrowd: (fixtureId: string, home: number, away: number) => ['guest-crowd', fixtureId, home, away] as const,
	invite: (id: string) => ['invite', id] as const,
	hallOfFame: ['hall-of-fame'] as const,
};

/** Before sign-up: the open match that locks soonest, for the welcome screen's first pick. */
export function useFirstPick() {
	return useQuery({ queryKey: keys.firstPick, queryFn: () => api<AppFirstPick>('/api/app/first-pick') });
}

/** Before sign-up: how everyone called a match, counting the guest's held (unsaved) pick. */
export function useGuestCrowd(fixtureId: string | null, pick: Prediction | null) {
	return useQuery({
		queryKey: keys.guestCrowd(fixtureId ?? '', pick?.home ?? 0, pick?.away ?? 0),
		queryFn: () => api<AppCrowd>(`/api/app/fixtures/${encodeURIComponent(fixtureId ?? '')}/crowd?home=${pick?.home}&away=${pick?.away}`),
		enabled: !!fixtureId && !!pick,
		// Changing the score after locking in asks again; keep the last answer up meanwhile so the bar
		// slides to the new numbers instead of emptying out.
		placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === fixtureId ? previous : undefined),
	});
}

/** A league invite by its id (the token in masterleague.app/join/<id>); public, so it works before sign-up. */
export function useInvite(id: string | null) {
	return useQuery({
		queryKey: keys.invite(id ?? ''),
		queryFn: () => api<AppInvite>(`/api/app/invites/${encodeURIComponent(id ?? '')}`),
		enabled: !!id,
		retry: false,
	});
}

/** Joins the invite's league. Needs the account the invite was sent to. */
export function acceptInvite(id: string) {
	return api<{ leagueId: string }>(`/api/app/invites/${encodeURIComponent(id)}/accept`, { method: 'POST' });
}

/**
 * The invite id from whatever the player pasted: a masterleague.app/join/<id> link, an app link
 * (masterleague://join/<id>), the website's emailed accept link, or the bare id. Null if it isn't one.
 */
export function inviteIdFrom(text: string): string | null {
	const value = text.trim();
	const fromLink = value.match(/(?:join|accept-invitation)\/([A-Za-z0-9_-]{8,})/);
	if (fromLink) return fromLink[1]!;
	return /^[A-Za-z0-9_-]{8,}$/.test(value) ? value : null;
}

/** The roll of champions. It changes once a season, so it's kept for a day. */
export function useHallOfFame() {
	return useQuery({ queryKey: keys.hallOfFame, queryFn: () => api<AppHallOfFame>('/api/app/hall-of-fame'), staleTime: 24 * 60 * 60 * 1000 });
}

export function useMe() {
	return useQuery({ queryKey: keys.me, queryFn: () => api<AppMe>('/api/app/me') });
}

const leagueQuery = (id: string, view: LeagueView = 'season') => ({
	queryKey: keys.league(id, view),
	queryFn: () => api<AppLeagueTable>(`/api/app/leagues/${encodeURIComponent(id)}?view=${view}`),
});

/** A league's table, by the season or by the latest gameweek. The last view stays on screen while the next loads. */
export function useLeague(id: string, view: LeagueView = 'season', enabled = true) {
	return useQuery({ ...leagueQuery(id, view), enabled: enabled && id.length > 0, placeholderData: (previous) => (previous?.id === id ? previous : undefined) });
}

/** Loads league tables ahead of a tap, so opening one is instant (and works offline later). */
export function prefetchLeagues(queryClient: QueryClient, ids: string[]) {
	for (const id of ids) void queryClient.prefetchQuery(leagueQuery(id));
}

/** How everyone called one match; fetched only once you've locked in your own pick. */
export function useCrowd(fixtureId: string | null) {
	return useQuery({
		queryKey: keys.crowd(fixtureId ?? ''),
		queryFn: () => api<AppCrowd>(`/api/app/fixtures/${encodeURIComponent(fixtureId ?? '')}/crowd`),
		enabled: !!fixtureId,
	});
}

export function useGameweek(week: number | null = null) {
	return useQuery({
		queryKey: keys.gameweek(week),
		queryFn: () => api<AppGameweek>(week === null ? '/api/app/gameweek' : `/api/app/gameweek?week=${week}`),
		// Live scores move; refresh every minute while a match is on, otherwise leave it.
		refetchInterval: (query) =>
			query.state.data?.fixtures.some((f) => f.status === 'IN_PLAY' || f.status === 'PAUSED') ? 60_000 : false,
	});
}

export function useSavePredictions() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (body: SavePredictionsBody) =>
			api<{ saved: number }>('/api/app/predictions', { method: 'PUT', body: JSON.stringify(body) }),
		// Send even when TanStack thinks we're offline. Callers check the connection themselves; an
		// 'online' mutation would pause until reconnect, and an awaited save would never settle.
		networkMode: 'always',
		// Refetch on failure too: saves run one by one, so some may have landed before the error.
		onSettled: () => queryClient.invalidateQueries({ queryKey: ['gameweek'] }),
	});
}

/**
 * Writes picks into every cached gameweek, as if the server had answered with them. Used once a
 * save lands (so the old score never flashes back while the refetch is on its way) and before it
 * lands (so a tap shows at once). Returns an undo that takes those picks back out: it touches only
 * the picks it wrote, and only where they're still there, so newer data from a refetch is kept.
 */
export function writePicksToCache(queryClient: QueryClient, picks: Record<string, Prediction>) {
	const before = new Map<string, AppFixture['prediction']>();
	const written = new Map<string, NonNullable<AppFixture['prediction']>>();
	queryClient.setQueriesData<AppGameweek>({ queryKey: ['gameweek'] }, (old) =>
		old
			? {
					...old,
					fixtures: old.fixtures.map((f) => {
						const pick = picks[f.id];
						if (!pick) return f;
						if (!before.has(f.id)) before.set(f.id, f.prediction);
						const prediction = { home: pick.home, away: pick.away, points: f.prediction?.points ?? null };
						written.set(f.id, prediction);
						return { ...f, prediction };
					}),
				}
			: old
	);
	return () => {
		queryClient.setQueriesData<AppGameweek>({ queryKey: ['gameweek'] }, (old) =>
			old
				? {
						...old,
						fixtures: old.fixtures.map((f) => {
							const ours = written.get(f.id);
							const still = ours && f.prediction?.home === ours.home && f.prediction?.away === ours.away;
							return still ? { ...f, prediction: before.get(f.id) ?? null } : f;
						}),
					}
				: old
		);
	};
}
