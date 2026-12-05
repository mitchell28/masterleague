/**
 * The pick autosaver (lib/autosave.ts) against a small in-memory backend: real TanStack Query and the
 * real predictions store, fake timers for the quiet period.
 */
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { toast } from 'sonner-native';

import { deferred } from '@/__tests__/helpers';
import { api, ApiError } from '@/lib/api';
import type { AppFixture, AppGameweek } from '@/lib/api-types';
import { RETRY_MS, usePredictionAutosave } from '@/lib/autosave';
import { usePredictions } from '@/stores/predictions';

// (babel-jest hoists these jest.mock calls above the imports.)
jest.mock('@/lib/api', () => {
	// Same shape as the real ApiError, without pulling in the auth client.
	class ApiError extends Error {
		status: number;
		fixtureIds: string[];
		constructor(httpStatus: number, message: string, ids: string[] = []) {
			super(message);
			this.status = httpStatus;
			this.fixtureIds = ids;
		}
	}
	return { api: jest.fn(), ApiError };
});

const apiMock = api as jest.Mock;
const QUIET_MS = 700;

const fixture = (id: string, prediction: AppFixture['prediction'] = null): AppFixture => ({
	id,
	week: 15,
	kickoff: '2026-12-12T15:00:00Z',
	closesAt: '2026-12-12T14:00:00Z',
	status: 'TIMED',
	homeScore: null,
	awayScore: null,
	pointsMultiplier: 1,
	canPredict: true,
	home: { id: 'ars', name: 'Arsenal', shortName: 'Arsenal', logo: null },
	away: { id: 'che', name: 'Chelsea', shortName: 'Chelsea', logo: null },
	prediction,
});

type Pick = { fixtureId: string; home: number; away: number };
/**
 * The server: a gameweek with saved picks. `onSave` can hold or refuse a PUT; by default it saves.
 * Returns the list of PUT bodies received.
 */
function backend(fixtures: AppFixture[], onSave?: (picks: Pick[]) => Promise<unknown> | undefined) {
	const saved = new Map(fixtures.filter((f) => f.prediction).map((f) => [f.id, f.prediction!]));
	const puts: Pick[][] = [];
	apiMock.mockImplementation(async (path: string, init?: RequestInit) => {
		if (path === '/api/app/gameweek') {
			const week: AppGameweek = { week: 15, currentWeek: 15, weeks: [15], fixtures: fixtures.map((f) => ({ ...f, prediction: saved.get(f.id) ?? null })) };
			return week;
		}
		if (path === '/api/app/predictions') {
			const picks = (JSON.parse(String(init?.body)) as { predictions: Pick[] }).predictions;
			puts.push(picks);
			await onSave?.(picks);
			for (const p of picks) saved.set(p.fixtureId, { home: p.home, away: p.away, points: null });
			return { saved: picks.length };
		}
		throw new Error(`unexpected ${path}`);
	});
	return puts;
}

function QueryProvider({ children }: { children: ReactNode }) {
	// No retries and no garbage-collection timers, so fake time only runs the autosaver's own timer.
	const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });
	return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
const draft = (id: string, home: number, away: number) => act(() => usePredictions.getState().set(id, { home, away }));
const drafts = () => usePredictions.getState().drafts;
const tapSave = () => act(() => usePredictions.getState().requestSave());

async function mount() {
	const hook = await renderHook(() => usePredictionAutosave(), { wrapper: QueryProvider });
	await advance(0); // the gameweek loads
	return hook;
}

// The outbox is kept on the phone: let its first load from storage finish before any test, so it
// can't land mid-test and put back drafts a test has cleared. (The app waits for it behind the splash.)
beforeAll(() => usePredictions.persist.rehydrate());

beforeEach(() => {
	jest.useFakeTimers();
	usePredictions.setState({ drafts: {}, status: 'idle', saveRequest: 0 });
});
afterEach(() => {
	onlineManager.setOnline(true);
	jest.useRealTimers();
});
const setOnline = (online: boolean) => act(() => onlineManager.setOnline(online));

test('waits for a quiet moment, then sends one save with the latest scores', async () => {
	const puts = backend([fixture('f1'), fixture('f2')]);
	await mount();

	await draft('f1', 1, 0);
	await advance(QUIET_MS - 100);
	await draft('f1', 2, 0);
	await advance(QUIET_MS - 100);
	await draft('f2', 0, 3);
	await advance(QUIET_MS - 100);
	expect(puts).toHaveLength(0);

	await advance(100);
	expect(puts).toEqual([
		[
			{ fixtureId: 'f1', home: 2, away: 0 },
			{ fixtureId: 'f2', home: 0, away: 3 },
		],
	]);
	expect(drafts()).toEqual({});
	expect(usePredictions.getState().status).toBe('saved');
	// Saving on its own stays quiet; only a tapped Save confirms.
	expect(toast.success).not.toHaveBeenCalled();
});

test('tapping Save sends straight away, without waiting for the quiet period, and confirms', async () => {
	const puts = backend([fixture('f1'), fixture('f2')]);
	await mount();

	await draft('f1', 1, 0);
	await draft('f2', 2, 2);
	await tapSave();
	await advance(0);
	expect(puts).toEqual([
		[
			{ fixtureId: 'f1', home: 1, away: 0 },
			{ fixtureId: 'f2', home: 2, away: 2 },
		],
	]);
	expect(drafts()).toEqual({});
	expect(usePredictions.getState().status).toBe('saved');
	expect(toast.success).toHaveBeenCalledWith('2 predictions saved');

	// The quiet-period save it replaced doesn't go out as well.
	await advance(QUIET_MS * 3);
	expect(puts).toHaveLength(1);
});

test('tapping Save after a failed save tries again at once', async () => {
	let refuse = true;
	const puts = backend([fixture('f1')], () => (refuse ? Promise.reject(new ApiError(400, 'Scores go up to 20.')) : undefined));
	await mount();

	await draft('f1', 1, 0);
	await advance(QUIET_MS);
	expect(usePredictions.getState().status).toBe('error');

	refuse = false;
	await tapSave();
	await advance(0);
	expect(puts).toHaveLength(2);
	expect(drafts()).toEqual({});
	expect(toast.success).toHaveBeenCalledWith('Prediction saved');
});

test('tapping Save offline keeps the picks on the phone and says so', async () => {
	const puts = backend([fixture('f1')]);
	await mount();
	await setOnline(false);

	await draft('f1', 1, 0);
	await tapSave();
	await advance(0);
	expect(puts).toHaveLength(0);
	expect(usePredictions.getState().status).toBe('queued');
	expect(toast).toHaveBeenCalledWith('No connection', expect.objectContaining({ description: expect.any(String) }));
	expect(drafts()).toEqual({ f1: { home: 1, away: 0 } });
});

test('a draft that already matches the server is cleared without a request', async () => {
	const puts = backend([fixture('f1', { home: 1, away: 1, points: null })]);
	await mount();

	await draft('f1', 1, 1);
	await advance(QUIET_MS);
	expect(puts).toHaveLength(0);
	expect(drafts()).toEqual({});
});

test('a pick changed while its save is in flight keeps the new value and is sent next', async () => {
	const held = deferred<void>();
	let first = true;
	const puts = backend([fixture('f1'), fixture('f2')], () => {
		if (!first) return undefined;
		first = false;
		return held.promise;
	});
	await mount();

	await draft('f1', 1, 0);
	await draft('f2', 2, 2);
	await advance(QUIET_MS);
	expect(puts).toHaveLength(1);

	await draft('f1', 3, 0); // changed while the first save is on its way
	await act(async () => held.resolve());
	await advance(0);
	// f2 landed unchanged and is cleared; f1's newer draft stays.
	expect(drafts()).toEqual({ f1: { home: 3, away: 0 } });

	await advance(QUIET_MS);
	expect(puts).toHaveLength(2);
	expect(puts[1]).toEqual([{ fixtureId: 'f1', home: 3, away: 0 }]);
	expect(drafts()).toEqual({});
});

test('a refused save (4xx) keeps the drafts, says so once and waits for the next change', async () => {
	const puts = backend([fixture('f1')], () => Promise.reject(new ApiError(400, 'Scores go up to 20.')));
	await mount();

	await draft('f1', 1, 0);
	await advance(QUIET_MS);
	expect(puts).toHaveLength(1);
	expect(drafts()).toEqual({ f1: { home: 1, away: 0 } });
	expect(usePredictions.getState().status).toBe('error');
	expect(toast.error).toHaveBeenCalledTimes(1);
	expect(toast.error).toHaveBeenCalledWith('Your picks didn’t save', { description: 'Scores go up to 20.' });

	// It won't change on a retry, so there's no retry loop.
	await advance(RETRY_MS.at(-1)! * 3);
	expect(puts).toHaveLength(1);
});

test('offline, picks wait on the phone with no request and no toast, then go out when the connection is back', async () => {
	const puts = backend([fixture('f1'), fixture('f2')]);
	await mount();
	await setOnline(false);

	await draft('f1', 1, 0);
	await advance(QUIET_MS);
	await draft('f2', 2, 2);
	await advance(QUIET_MS * 10);
	expect(puts).toHaveLength(0);
	expect(usePredictions.getState().status).toBe('queued');
	expect(toast.error).not.toHaveBeenCalled();

	await setOnline(true);
	await advance(0);
	expect(puts).toEqual([
		[
			{ fixtureId: 'f1', home: 1, away: 0 },
			{ fixtureId: 'f2', home: 2, away: 2 },
		],
	]);
	expect(drafts()).toEqual({});
	expect(usePredictions.getState().status).toBe('saved');
});

test('a save that can’t reach the server is queued quietly and retried on its own, with a growing pause', async () => {
	let failing = 2;
	const puts = backend([fixture('f1')], () => (failing-- > 0 ? Promise.reject(new ApiError(0, 'Can’t reach Master League.')) : undefined));
	await mount();

	await draft('f1', 1, 0);
	await advance(QUIET_MS);
	expect(puts).toHaveLength(1);
	expect(usePredictions.getState().status).toBe('queued');

	await advance(RETRY_MS[0]! - 1);
	expect(puts).toHaveLength(1);
	await advance(1);
	expect(puts).toHaveLength(2);

	await advance(RETRY_MS[1]!);
	expect(puts).toHaveLength(3);
	expect(drafts()).toEqual({});
	expect(usePredictions.getState().status).toBe('saved');
	expect(toast.error).not.toHaveBeenCalled();
});

test('a server error is retried twice, then reported once', async () => {
	const puts = backend([fixture('f1')], () => Promise.reject(new ApiError(503, 'Master League is having a moment.')));
	await mount();

	await draft('f1', 1, 0);
	await advance(QUIET_MS);
	await advance(RETRY_MS[0]!);
	await advance(RETRY_MS[1]!);
	expect(puts).toHaveLength(3);
	expect(usePredictions.getState().status).toBe('error');
	expect(toast.error).toHaveBeenCalledTimes(1);
	expect(drafts()).toEqual({ f1: { home: 1, away: 0 } });

	await advance(RETRY_MS.at(-1)! * 3);
	expect(puts).toHaveLength(3);
});

test('picks left in the outbox from last time are sent when it starts', async () => {
	usePredictions.setState({ drafts: { f1: { home: 4, away: 1 } } });
	const puts = backend([fixture('f1')]);
	await mount();

	await advance(QUIET_MS);
	expect(puts).toEqual([[{ fixtureId: 'f1', home: 4, away: 1 }]]);
	expect(drafts()).toEqual({});
});

test.each([409, 404])('a %i naming matches drops just those drafts, toasts once and saves the rest', async (status) => {
	let calls = 0;
	const puts = backend([fixture('closed'), fixture('open')], (picks) => {
		calls += 1;
		// All or nothing: the first batch is refused because of the closed match.
		if (picks.some((p) => p.fixtureId === 'closed')) return Promise.reject(new ApiError(status, 'Predictions have closed', ['closed']));
		return undefined;
	});
	await mount();

	await draft('closed', 1, 0);
	await draft('open', 2, 1);
	await advance(QUIET_MS);
	expect(calls).toBe(1);
	expect(drafts()).toEqual({ open: { home: 2, away: 1 } });
	expect(toast.error).toHaveBeenCalledTimes(1);
	expect(toast.error).toHaveBeenCalledWith('That match has closed', expect.objectContaining({ description: expect.any(String) }));

	await advance(QUIET_MS);
	expect(puts[1]).toEqual([{ fixtureId: 'open', home: 2, away: 1 }]);
	expect(drafts()).toEqual({});
	expect(usePredictions.getState().status).toBe('saved');
	expect(toast.error).toHaveBeenCalledTimes(1);
});

test('a 409 without match ids is an ordinary failure (drafts kept)', async () => {
	const puts = backend([fixture('f1')], () => Promise.reject(new ApiError(409, 'Predictions have closed')));
	await mount();

	await draft('f1', 1, 0);
	await advance(QUIET_MS * 3);
	expect(puts).toHaveLength(1);
	expect(drafts()).toEqual({ f1: { home: 1, away: 0 } });
	expect(toast.error).toHaveBeenCalledWith('Your picks didn’t save', { description: 'Predictions have closed' });
});

test('more than 20 changed picks go out in batches of 20', async () => {
	const ids = Array.from({ length: 25 }, (_, i) => `f${i}`);
	const puts = backend(ids.map((id) => fixture(id)));
	await mount();

	await act(() => ids.forEach((id) => usePredictions.getState().set(id, { home: 1, away: 0 })));
	await advance(QUIET_MS);
	await advance(QUIET_MS);
	expect(puts.map((p) => p.length)).toEqual([20, 5]);
	expect(drafts()).toEqual({});
});
