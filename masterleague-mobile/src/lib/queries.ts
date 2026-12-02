/**
 * TanStack Query over the backend's `/api/app/*` routes. One key per route; a mutation invalidates
 * exactly the keys it changes.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import type { AppGameweek, AppLeagueTable, AppMe, SavePredictionsBody } from '@/lib/api-types';

export const keys = {
	me: ['me'] as const,
	/** `null` is "the current gameweek", which the server works out. */
	gameweek: (week: number | null) => ['gameweek', week] as const,
	league: (id: string) => ['league', id] as const,
};

export function useMe() {
	return useQuery({ queryKey: keys.me, queryFn: () => api<AppMe>('/api/app/me') });
}

export function useLeague(id: string) {
	return useQuery({
		queryKey: keys.league(id),
		queryFn: () => api<AppLeagueTable>(`/api/app/leagues/${encodeURIComponent(id)}`),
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
		// Refetch on failure too: saves run one by one, so some may have landed before the error.
		onSettled: () => queryClient.invalidateQueries({ queryKey: ['gameweek'] }),
	});
}
