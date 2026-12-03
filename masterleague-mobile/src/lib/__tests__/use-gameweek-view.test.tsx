/**
 * A match locks on the phone's clock, not only when the server says so: the gameweek on screen can
 * be stale, or restored offline.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { api } from '@/lib/api';
import type { AppFixture } from '@/lib/api-types';
import { useGameweekView } from '@/lib/use-gameweek-view';

jest.mock('@/lib/api', () => ({ api: jest.fn() }));
const apiMock = api as jest.Mock;

const fixture = (id: string, closesInMs: number): AppFixture => ({
	id,
	week: 15,
	kickoff: new Date(Date.now() + closesInMs + 30 * 60 * 1000).toISOString(),
	closesAt: new Date(Date.now() + closesInMs).toISOString(),
	status: 'TIMED',
	homeScore: null,
	awayScore: null,
	pointsMultiplier: 1,
	canPredict: true,
	home: { id: 'ars', name: 'Arsenal', shortName: 'Arsenal', logo: null },
	away: { id: 'che', name: 'Chelsea', shortName: 'Chelsea', logo: null },
	prediction: null,
});

function QueryProvider({ children }: { children: ReactNode }) {
	const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: Infinity } } });
	return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('a match stops taking picks when its lock time passes, with no refetch', async () => {
	const fixtures = [fixture('soon', 60_000), fixture('later', 3 * 60 * 60 * 1000)];
	apiMock.mockResolvedValue({ week: 15, currentWeek: 15, weeks: [15], fixtures });
	const { result } = await renderHook(() => useGameweekView(), { wrapper: QueryProvider });
	await act(() => jest.advanceTimersByTimeAsync(0));

	expect(result.current.open.map((f) => f.id)).toEqual(['soon', 'later']);
	const soon = () => result.current.fixtures.find((f) => f.id === 'soon')!;
	expect(result.current.edit(soon())).toBeInstanceOf(Function);

	await act(() => jest.advanceTimersByTimeAsync(60_000));
	expect(result.current.open.map((f) => f.id)).toEqual(['later']);
	expect(result.current.edit(soon())).toBeUndefined();
	expect(apiMock).toHaveBeenCalledTimes(1);

	// The later one locks on time too, through the hourly re-checks (an hour at a time, so each
	// re-check's effect runs before the next).
	for (let hour = 0; hour < 2; hour++) await act(() => jest.advanceTimersByTimeAsync(60 * 60 * 1000));
	expect(result.current.open.map((f) => f.id)).toEqual(['later']);
	await act(() => jest.advanceTimersByTimeAsync(60 * 60 * 1000));
	expect(result.current.open).toEqual([]);
});
