/**
 * TanStack Query over the backend's `/api/app/*` routes. One key per route; a mutation invalidates
 * exactly the keys it changes.
 */
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import type { AppCrowd, AppFixture, AppGameweek, AppLeagueTable, AppMe, SavePredictionsBody } from '@/lib/api-types';
import type { Prediction } from '@/lib/fixtures';

export const keys = {
	me: ['me'] as const,
	/** `null` is "the current gameweek", which the server works out. */
	gameweek: (week: number | null) => ['gameweek', week] as const,
	league: (id: string) => ['league', id] as const,
	crowd: (fixtureId: string) => ['crowd', fixtureId] as const,
};

export function useMe() {
	return useQuery({ queryKey: keys.me, queryFn: () => api<AppMe>('/api/app/me') });
}

const leagueQuery = (id: string) => ({
	queryKey: keys.league(id),
	queryFn: () => api<AppLeagueTable>(`/api/app/leagues/${encodeURIComponent(id)}`),
});

export function useLeague(id: string, enabled = true) {
	return useQuery({ ...leagueQuery(id), enabled: enabled && id.length > 0 });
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
