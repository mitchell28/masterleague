/**
 * The account screen (src/app/(onboarding)/sign-in.tsx). Kept out of src/app because every file in
 * there becomes a route. Better Auth is replaced by spies; `authErrorMessage` is the real one.
 */
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { deferred, doubleTapBeforeRender } from '@/__tests__/helpers';
import AccountScreen from '@/app/(onboarding)/sign-in';
import { authClient } from '@/lib/auth-client';
import { useAppStore } from '@/stores/app';

// (babel-jest hoists these jest.mock calls above the imports.)
jest.mock('better-auth/react', () => ({
	createAuthClient: () => ({
		signUp: { email: jest.fn() },
		signIn: { email: jest.fn() },
		emailOtp: { sendVerificationOtp: jest.fn(), verifyEmail: jest.fn() },
	}),
}));
jest.mock('better-auth/client/plugins', () => ({ emailOTPClient: () => ({}) }));
jest.mock('@better-auth/expo/client', () => ({ expoClient: () => ({}) }));

const signIn = authClient.signIn.email as unknown as jest.Mock;
const signUp = authClient.signUp.email as unknown as jest.Mock;
const sendOtp = authClient.emailOtp.sendVerificationOtp as unknown as jest.Mock;

const field = (label: string) => screen.getByLabelText(new RegExp(`^${label}`));
const submitButton = (name: 'Create account' | 'Sign in') => screen.getByRole('button', { name });

beforeEach(() => {
	useAppStore.setState({ hasOnboarded: false });
});

describe('sign up (default mode)', () => {
	beforeEach(() => {
		(useLocalSearchParams as jest.Mock).mockReturnValue({});
	});

	test('submitting the empty form shows every field error and calls nothing', async () => {
		const user = userEvent.setup();
		await render(<AccountScreen />);
		await user.press(submitButton('Create account'));

		expect(await screen.findByText('First name must be at least 2 characters')).toBeOnTheScreen();
		expect(screen.getByText('Last name must be at least 2 characters')).toBeOnTheScreen();
		expect(screen.getByText('Please enter a valid email address')).toBeOnTheScreen();
		expect(screen.getByText('Password must be at least 8 characters')).toBeOnTheScreen();
		// The error is part of the field's accessible name, so VoiceOver reads it.
		expect(field('Email')).toHaveAccessibleName('Email, error: Please enter a valid email address');
		expect(signUp).not.toHaveBeenCalled();
	});

	test('names that are only one letter after trimming are rejected', async () => {
		const user = userEvent.setup();
		await render(<AccountScreen />);
		await user.type(field('First name'), ' A ');
		await user.type(field('Last name'), 'Bo');
		await user.type(field('Email'), 'a@b.co');
		await user.type(field('Password'), '12345678');
		await user.press(submitButton('Create account'));

		expect(await screen.findByText('First name must be at least 2 characters')).toBeOnTheScreen();
		expect(screen.queryByText('Last name must be at least 2 characters')).not.toBeOnTheScreen();
		expect(signUp).not.toHaveBeenCalled();
	});

	test('a valid form creates the account with trimmed values, emails a code and opens the code screen', async () => {
		const user = userEvent.setup();
		signUp.mockResolvedValue({ data: {}, error: null });
		sendOtp.mockResolvedValue({ data: {}, error: null });
		await render(<AccountScreen />);
		await user.type(field('First name'), '  Zoë ');
		await user.type(field('Last name'), 'Ñúñez ');
		await user.type(field('Email'), '  player@masterleague.app ');
		await user.type(field('Password'), 'hunter22');
		await user.press(submitButton('Create account'));

		expect(signUp).toHaveBeenCalledTimes(1);
		expect(signUp).toHaveBeenCalledWith({ name: 'Zoë Ñúñez', email: 'player@masterleague.app', password: 'hunter22' });
		expect(sendOtp).toHaveBeenCalledWith({ email: 'player@masterleague.app', type: 'email-verification' });
		// `fresh` marks a new sign-up, so the code screen shows the onboarding progress bar.
		expect(router.push).toHaveBeenCalledWith({ pathname: '/verify', params: { email: 'player@masterleague.app', fresh: '1' } });
	});

	test('a server validation error shows its words without the [field] prefix and stays on the screen', async () => {
		// (An existing email doesn't error: with email verification on, Better Auth answers as if new and
		// the app goes on to the code screen. Validation errors are what sign-up really returns.)
		const user = userEvent.setup();
		signUp.mockResolvedValue({ data: null, error: { code: 'VALIDATION_ERROR', message: '[body.email] Invalid email address', status: 400 } });
		await render(<AccountScreen />);
		await user.type(field('First name'), 'Al');
		await user.type(field('Last name'), 'Bo');
		await user.type(field('Email'), 'a@b.co');
		await user.type(field('Password'), '12345678');
		await user.press(submitButton('Create account'));

		expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email address', { exact: true });
		expect(sendOtp).not.toHaveBeenCalled();
		expect(router.push).not.toHaveBeenCalled();
	});

	test('a name the server refuses (over 100 characters) gets the friendly message', async () => {
		const user = userEvent.setup();
		signUp.mockResolvedValue({ data: null, error: { code: 'INVALID_NAME', message: 'Invalid name', status: 400 } });
		await render(<AccountScreen />);
		await fireEvent.changeText(field('First name'), 'A'.repeat(60));
		await fireEvent.changeText(field('Last name'), 'B'.repeat(60));
		await user.type(field('Email'), 'a@b.co');
		await user.type(field('Password'), '12345678');
		await user.press(submitButton('Create account'));

		expect(await screen.findByRole('alert')).toHaveTextContent('Your name needs to be between 1 and 100 characters.');
	});
});

describe('sign in (mode=returning)', () => {
	beforeEach(() => {
		(useLocalSearchParams as jest.Mock).mockReturnValue({ mode: 'returning' });
	});

	test('sign-in mode asks only for email and password', async () => {
		await render(<AccountScreen />);
		expect(screen.getByText('Sign in to your account')).toBeOnTheScreen();
		expect(screen.queryByLabelText(/^First name/)).not.toBeOnTheScreen();
	});

	test('an invalid email shows its message and never calls the server', async () => {
		const user = userEvent.setup();
		await render(<AccountScreen />);
		await user.type(field('Email'), 'player@');
		await user.type(field('Password'), '12345678');
		await user.press(submitButton('Sign in'));

		expect(await screen.findByText('Please enter a valid email address')).toBeOnTheScreen();
		expect(screen.queryByText('Password must be at least 8 characters')).not.toBeOnTheScreen();
		expect(signIn).not.toHaveBeenCalled();
	});

	test('a 7-character password is rejected before the server', async () => {
		const user = userEvent.setup();
		await render(<AccountScreen />);
		await user.type(field('Email'), 'player@masterleague.app');
		await user.type(field('Password'), '1234567');
		await user.press(submitButton('Sign in'));

		expect(await screen.findByText('Password must be at least 8 characters')).toBeOnTheScreen();
		expect(signIn).not.toHaveBeenCalled();
	});

	test('errors update live after the first submit', async () => {
		const user = userEvent.setup();
		await render(<AccountScreen />);
		await user.type(field('Email'), 'player@');
		await user.press(submitButton('Sign in'));
		expect(await screen.findByText('Please enter a valid email address')).toBeOnTheScreen();

		await user.type(field('Email'), 'masterleague.app');
		expect(screen.queryByText('Please enter a valid email address')).not.toBeOnTheScreen();
	});

	test.each([
		[{ code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password', status: 401 }, 'That email and password don’t match.'],
		[{ code: 'NETWORK_ERROR', message: 'x', status: 503 }, 'Can’t reach Master League. Check your connection and try again.'],
		[{ code: 'WHATEVER', message: 'Account suspended', status: 403 }, 'Account suspended'],
		[{ status: 429 }, 'Too many attempts. Wait a minute and try again.'],
	])('server error %o shows "%s"', async (error, message) => {
		const user = userEvent.setup();
		signIn.mockResolvedValue({ data: null, error });
		await render(<AccountScreen />);
		await user.type(field('Email'), 'player@masterleague.app');
		await user.type(field('Password'), '12345678');
		await user.press(submitButton('Sign in'));

		expect(await screen.findByRole('alert')).toHaveTextContent(message);
		expect(useAppStore.getState().hasOnboarded).toBe(false);
	});

	test('an unverified account is sent to the code screen', async () => {
		const user = userEvent.setup();
		signIn.mockResolvedValue({ data: null, error: { code: 'EMAIL_NOT_VERIFIED', status: 403 } });
		sendOtp.mockResolvedValue({ data: {}, error: null });
		await render(<AccountScreen />);
		await user.type(field('Email'), 'Player@masterleague.app');
		await user.type(field('Password'), '12345678');
		await user.press(submitButton('Sign in'));

		expect(router.push).toHaveBeenCalledWith({ pathname: '/verify', params: { email: 'Player@masterleague.app' } });
		expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
	});

	test('a successful sign-in finishes onboarding', async () => {
		const user = userEvent.setup();
		signIn.mockResolvedValue({ data: {}, error: null });
		await render(<AccountScreen />);
		await user.type(field('Email'), 'player@masterleague.app');
		await user.type(field('Password'), '12345678');
		await user.press(submitButton('Sign in'));

		expect(signIn).toHaveBeenCalledWith({ email: 'player@masterleague.app', password: '12345678', rememberMe: true });
		expect(useAppStore.getState().hasOnboarded).toBe(true);
	});

	test('double-tapping submit sends one request; the button shows progress and is disabled', async () => {
		const user = userEvent.setup();
		const pending = deferred<{ data: unknown; error: null }>();
		signIn.mockReturnValue(pending.promise);
		await render(<AccountScreen />);
		await user.type(field('Email'), 'player@masterleague.app');
		await user.type(field('Password'), '12345678');

		const button = submitButton('Sign in');
		await user.press(button);
		await user.press(button);
		expect(signIn).toHaveBeenCalledTimes(1);
		expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled();

		pending.resolve({ data: {}, error: null });
		expect(await screen.findByRole('button', { name: 'Sign in' })).toBeEnabled();
		expect(signIn).toHaveBeenCalledTimes(1);
	});

	test('two taps landing before the screen re-renders still send one request', async () => {
		const pending = deferred<{ data: unknown; error: null }>();
		signIn.mockReturnValue(pending.promise);
		const user = userEvent.setup();
		await render(<AccountScreen />);
		await user.type(field('Email'), 'player@masterleague.app');
		await user.type(field('Password'), '12345678');

		await doubleTapBeforeRender(submitButton('Sign in'));
		expect(await screen.findByRole('button', { name: 'Signing in…' })).toBeOnTheScreen();
		expect(signIn).toHaveBeenCalledTimes(1);
		pending.resolve({ data: {}, error: null });
		expect(await screen.findByRole('button', { name: 'Sign in' })).toBeOnTheScreen();
	});
});
