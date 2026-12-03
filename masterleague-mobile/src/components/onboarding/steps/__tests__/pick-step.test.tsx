/**
 * Onboarding's first pick. Real TanStack Query hooks (lib/queries.ts) over a mocked `api`. Locking
 * in answers on the tap; the save runs behind it.
 */
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { toast } from 'sonner-native';

import { deferred, doubleTapBeforeRender } from '@/__tests__/helpers';
import { PickStep } from '@/components/onboarding/steps/pick-step';
import { api, ApiError } from '@/lib/api';
import type { AppCrowd, AppFixture, AppGameweek } from '@/lib/api-types';
import { useOnboardingFx } from '@/stores/onboarding';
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

/** Matches lock on the phone's clock too, so test fixtures are always days ahead. */
const inDays = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const team = (id: string, name: string) => ({ id, name, shortName: name, logo: null });
const appFixture = (over: Partial<AppFixture>): AppFixture => ({
	id: 'f1',
	week: 15,
	kickoff: inDays(7),
	closesAt: inDays(6.9),
	status: 'TIMED',
	homeScore: null,
	awayScore: null,
	pointsMultiplier: 1,
	canPredict: true,
	home: team('ars', 'Arsenal'),
	away: team('che', 'Chelsea'),
	prediction: null,
	...over,
});

const gameweek = (fixtures: AppFixture[]): AppGameweek => ({ week: 15, currentWeek: 15, weeks: [15], fixtures });
const crowd: AppCrowd = { fixtureId: 'soon', total: 10, homeWin: 50, draw: 30, awayWin: 20, sameAsYou: 2 };

/** Routes the mocked backend: the gameweek, the crowd, and PUT /predictions via `save`. */
function backend(week: AppGameweek, save: (body: unknown) => Promise<unknown> = () => Promise.resolve({ saved: 1 })) {
	apiMock.mockImplementation((path: string, init?: RequestInit) => {
		if (path === '/api/app/gameweek') return Promise.resolve(week);
		if (path.endsWith('/crowd')) return Promise.resolve(crowd);
		if (path === '/api/app/predictions') return save(JSON.parse(String(init?.body)));
		return Promise.reject(new Error(`unexpected ${path}`));
	});
}
const saves = () => apiMock.mock.calls.filter(([path]) => path === '/api/app/predictions');

function QueryProvider({ children }: { children: ReactNode }) {
	// No retries, and no garbage-collection timers (a settled mutation's default 5-minute timer keeps Jest from exiting).
	const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });
	return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const lockIn = () => screen.getByRole('button', { name: 'Lock in my pick' });
const crowdCalls = () => apiMock.mock.calls.filter(([path]) => String(path).endsWith('/crowd'));

// Let the outbox's first load from storage finish first, so it can't land mid-test.
beforeAll(() => usePredictions.persist.rehydrate());

beforeEach(() => {
	usePredictions.setState({ drafts: {}, status: 'idle' });
	useOnboardingFx.setState({ rolls: 0 });
});
afterEach(() => {
	onlineManager.setOnline(true);
});

// The match that closes soonest is the one offered, whatever the order from the server.
const twoOpen = gameweek([
	appFixture({ id: 'later', closesAt: inDays(8), home: team('liv', 'Liverpool'), away: team('mun', 'Man United') }),
	appFixture({ id: 'soon', closesAt: inDays(6.9) }),
]);

test('lock-in is disabled until a score is set', async () => {
	const user = userEvent.setup();
	backend(twoOpen);
	await render(<PickStep />, { wrapper: QueryProvider });

	expect(await screen.findByText('Tap + and − to set the score.')).toBeOnTheScreen();
	expect(lockIn()).toBeDisabled();
	await user.press(lockIn());
	expect(saves()).toHaveLength(0);

	await user.press(screen.getByRole('button', { name: 'More ARS goals' }));
	expect(lockIn()).toBeEnabled();
	expect(screen.getByLabelText('If it ends 1–0, you get 3 points')).toBeOnTheScreen();
});

test('locking in saves the soonest match once, then shows the crowd and Continue', async () => {
	const user = userEvent.setup();
	backend(twoOpen);
	await render(<PickStep />, { wrapper: QueryProvider });

	await user.press(await screen.findByRole('button', { name: 'More ARS goals' }));
	await user.press(screen.getByRole('button', { name: 'More ARS goals' }));
	await user.press(screen.getByRole('button', { name: 'More CHE goals' }));
	await user.press(lockIn());

	expect(await screen.findByRole('button', { name: 'Continue' })).toBeEnabled();
	expect(saves()).toHaveLength(1);
	expect(JSON.parse(String(saves()[0][1].body))).toEqual({ predictions: [{ fixtureId: 'soon', home: 2, away: 1 }] });
	expect(useOnboardingFx.getState().rolls).toBe(1);
	// The card is read-only now and shows ✓ Predicted.
	expect(screen.queryByRole('button', { name: 'More ARS goals' })).not.toBeOnTheScreen();
	expect(screen.getByText('Predicted')).toBeOnTheScreen();
	expect(await screen.findByText('2 of 9 others went 2–1 like you.')).toBeOnTheScreen();

	await user.press(screen.getByRole('button', { name: 'Continue' }));
	expect(router.push).toHaveBeenCalledWith({ pathname: '/[step]', params: { step: 'reminders' } });
});

test('the tap locks it at once; the crowd waits for the save to land', async () => {
	const user = userEvent.setup();
	const pending = deferred<unknown>();
	backend(twoOpen, () => pending.promise);
	await render(<PickStep />, { wrapper: QueryProvider });

	await user.press(await screen.findByRole('button', { name: 'More ARS goals' }));
	await user.press(lockIn());
	// Locked before the server has answered.
	expect(await screen.findByRole('button', { name: 'Continue' })).toBeEnabled();
	expect(screen.getByText('Predicted')).toBeOnTheScreen();
	expect(useOnboardingFx.getState().rolls).toBe(1);
	expect(saves()).toHaveLength(1);
	expect(crowdCalls()).toHaveLength(0);

	pending.resolve({ saved: 1 });
	expect(await screen.findByText('2 of 9 others went 1–0 like you.')).toBeOnTheScreen();
	expect(crowdCalls()).toHaveLength(1);
});

test('two taps before the re-render save once', async () => {
	const user = userEvent.setup();
	const pending = deferred<unknown>();
	backend(twoOpen, () => pending.promise);
	await render(<PickStep />, { wrapper: QueryProvider });

	await user.press(await screen.findByRole('button', { name: 'More ARS goals' }));
	await doubleTapBeforeRender(lockIn());
	expect(saves()).toHaveLength(1);

	pending.resolve({ saved: 1 });
	expect(await screen.findByRole('button', { name: 'Continue' })).toBeOnTheScreen();
	expect(useOnboardingFx.getState().rolls).toBe(1);
});

test('a refused save undoes the lock, shows the error toast and lets you try again', async () => {
	const user = userEvent.setup();
	backend(twoOpen, () => Promise.reject(new ApiError(500, 'Something went wrong. Please try again.')));
	await render(<PickStep />, { wrapper: QueryProvider });

	await user.press(await screen.findByRole('button', { name: 'More ARS goals' }));
	await user.press(lockIn());

	expect(await screen.findByRole('button', { name: 'Lock in my pick' })).toBeEnabled();
	expect(toast.error).toHaveBeenCalledTimes(1);
	expect(toast.error).toHaveBeenCalledWith('Your pick didn’t save', { description: 'Something went wrong. Please try again.' });
	// Still editable, still not locked, nothing queued.
	expect(screen.getByRole('button', { name: 'More ARS goals' })).toBeOnTheScreen();
	expect(screen.queryByRole('button', { name: 'Continue' })).not.toBeOnTheScreen();
	expect(usePredictions.getState().drafts).toEqual({});
	expect(crowdCalls()).toHaveLength(0);
});

test('a failure that isn’t an Error still gets a description', async () => {
	const user = userEvent.setup();
	backend(twoOpen, () => Promise.reject('boom'));
	await render(<PickStep />, { wrapper: QueryProvider });

	await user.press(await screen.findByRole('button', { name: 'More ARS goals' }));
	await user.press(lockIn());
	expect(await screen.findByRole('button', { name: 'Lock in my pick' })).toBeEnabled();
	expect(toast.error).toHaveBeenCalledWith('Your pick didn’t save', { description: 'Please try again.' });
});

test('if the match has just closed, the lock is undone and the next match is offered', async () => {
	const user = userEvent.setup();
	let closed = false;
	apiMock.mockImplementation((path: string) => {
		if (path === '/api/app/gameweek') {
			// After the refused save, the refetch has 'soon' closed.
			return Promise.resolve(closed ? gameweek([appFixture({ ...twoOpen.fixtures[1]!, canPredict: false }), twoOpen.fixtures[0]!]) : twoOpen);
		}
		if (path === '/api/app/predictions') {
			closed = true;
			return Promise.reject(new ApiError(409, 'Predictions have closed', ['soon']));
		}
		return Promise.reject(new Error(`unexpected ${path}`));
	});
	await render(<PickStep />, { wrapper: QueryProvider });

	await user.press(await screen.findByRole('button', { name: 'More ARS goals' }));
	await user.press(lockIn());

	expect(await screen.findByRole('button', { name: 'More LIV goals' })).toBeOnTheScreen();
	expect(toast.error).toHaveBeenCalledWith('That match just closed', expect.objectContaining({ description: expect.any(String) }));
	// The next match starts fresh, not with the closed match's score.
	expect(screen.getByText('Tap + and − to set the score.')).toBeOnTheScreen();
	expect(lockIn()).toBeDisabled();
});

test('with no signal mid-save the pick stays locked and waits in the outbox', async () => {
	const user = userEvent.setup();
	backend(twoOpen, () => Promise.reject(new ApiError(0, 'Can’t reach Master League.')));
	await render(<PickStep />, { wrapper: QueryProvider });

	await user.press(await screen.findByRole('button', { name: 'More ARS goals' }));
	await user.press(lockIn());

	expect(await screen.findByText(/The crowd shows up once you’re back online/)).toBeOnTheScreen();
	expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
	expect(usePredictions.getState().drafts).toEqual({ soon: { home: 1, away: 0 } });
	expect(toast.error).not.toHaveBeenCalled();
	expect(crowdCalls()).toHaveLength(0);
});

test('offline, locking in sends nothing and queues the pick', async () => {
	const user = userEvent.setup();
	backend(twoOpen);
	await render(<PickStep />, { wrapper: QueryProvider });

	await user.press(await screen.findByRole('button', { name: 'More ARS goals' }));
	onlineManager.setOnline(false);
	await user.press(lockIn());

	expect(await screen.findByText(/The crowd shows up once you’re back online/)).toBeOnTheScreen();
	expect(saves()).toHaveLength(0);
	expect(usePredictions.getState().drafts).toEqual({ soon: { home: 1, away: 0 } });
});

test('a saved pick from before starts the card on it, so lock-in is ready', async () => {
	backend(gameweek([appFixture({ id: 'soon', prediction: { home: 3, away: 3, points: null } })]));
	await render(<PickStep />, { wrapper: QueryProvider });
	expect(await screen.findByLabelText('If it ends 3–3, you get 3 points')).toBeOnTheScreen();
	expect(lockIn()).toBeEnabled();
});

test('with no open match it offers Continue to reminders', async () => {
	const user = userEvent.setup();
	backend(gameweek([appFixture({ id: 'done', status: 'FINISHED', canPredict: false, homeScore: 1, awayScore: 0 })]));
	await render(<PickStep />, { wrapper: QueryProvider });
	await user.press(await screen.findByRole('button', { name: 'Continue' }));
	expect(router.push).toHaveBeenCalledWith({ pathname: '/[step]', params: { step: 'reminders' } });
	expect(saves()).toHaveLength(0);
});
