/** The email-code screen (src/app/(onboarding)/verify.tsx), with Better Auth replaced by spies. */
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { toast } from 'sonner-native';

import { doubleTapBeforeRender } from '@/__tests__/helpers';
import VerifyScreen from '@/app/(onboarding)/verify';
import { authClient } from '@/lib/auth-client';
import { pendingAccount } from '@/lib/pending-account';
import { useAppStore } from '@/stores/app';

// (babel-jest hoists these jest.mock calls above the imports.)
jest.mock('better-auth/react', () => ({
	createAuthClient: () => ({
		signIn: { email: jest.fn() },
		emailOtp: { sendVerificationOtp: jest.fn(), verifyEmail: jest.fn() },
	}),
}));
jest.mock('better-auth/client/plugins', () => ({ emailOTPClient: () => ({}) }));
jest.mock('@better-auth/expo/client', () => ({ expoClient: () => ({}) }));

const verifyEmail = authClient.emailOtp.verifyEmail as unknown as jest.Mock;
const signIn = authClient.signIn.email as unknown as jest.Mock;

const EMAIL = 'player@masterleague.app';
const codeField = () => screen.getByLabelText(/^Code/);
const verifyButton = () => screen.getByRole('button', { name: /^(Verify email|Checking…)$/ });

beforeEach(() => {
	(useLocalSearchParams as jest.Mock).mockReturnValue({ email: EMAIL });
	useAppStore.setState({ hasOnboarded: false });
	pendingAccount.take(''); // forget anything a previous test held
});

describe('code entry', () => {
	test('non-digits are dropped as you type', async () => {
		const user = userEvent.setup();
		await render(<VerifyScreen />);
		await user.type(codeField(), '1a2-b 3');
		expect(codeField()).toHaveDisplayValue('123');
		expect(verifyEmail).not.toHaveBeenCalled();
	});

	test('a pasted or autofilled code is cleaned and capped at 6 digits, then sent once', async () => {
		verifyEmail.mockResolvedValue({ data: {}, error: { code: 'INVALID_OTP' } });
		await render(<VerifyScreen />);
		// iOS one-time-code autofill and pasting go straight to onChangeText (maxLength doesn't apply).
		await fireEvent.changeText(codeField(), ' 123 456 789 ');
		expect(codeField()).toHaveDisplayValue('123456');
		expect(verifyEmail).toHaveBeenCalledTimes(1);
		expect(verifyEmail).toHaveBeenCalledWith({ email: EMAIL, otp: '123456' });
	});

	test('the field caps typing at 6 characters', async () => {
		await render(<VerifyScreen />);
		expect(codeField()).toHaveProp('maxLength', 6);
	});

	test('a short code is not sent and asks for all six digits', async () => {
		const user = userEvent.setup();
		await render(<VerifyScreen />);
		await user.type(codeField(), '1234');
		await user.press(verifyButton());
		expect(await screen.findByText('Enter the 6-digit code from the email.')).toBeOnTheScreen();
		expect(verifyEmail).not.toHaveBeenCalled();
	});

	test('a wrong code shows the error state, then clears it on the next edit', async () => {
		const user = userEvent.setup();
		verifyEmail.mockResolvedValue({ data: null, error: { code: 'INVALID_OTP', message: 'Invalid OTP', status: 400 } });
		await render(<VerifyScreen />);
		await user.type(codeField(), '000000');

		const message = 'That code isn’t right. Check the email and try again.';
		expect(await screen.findByText(message)).toBeOnTheScreen();
		expect(codeField()).toHaveAccessibleName(`Code, error: ${message}`);
		// Not stuck busy: the button can be pressed again.
		expect(verifyButton()).toHaveTextContent('Verify email');
		expect(verifyButton()).toBeEnabled();
		expect(signIn).not.toHaveBeenCalled();

		await user.clear(codeField());
		expect(screen.queryByText(message)).not.toBeOnTheScreen();
	});

	test('two taps on Verify before the re-render send the code once', async () => {
		// A second request with a code the server has just used would come back "isn't right" and show an
		// error over a successful verify.
		verifyEmail.mockResolvedValueOnce({ data: null, error: { code: 'INVALID_OTP' } });
		await render(<VerifyScreen />);
		await fireEvent.changeText(codeField(), '123456');
		expect(await screen.findByText('That code isn’t right. Check the email and try again.')).toBeOnTheScreen();
		expect(verifyEmail).toHaveBeenCalledTimes(1);

		let finish!: (value: unknown) => void;
		verifyEmail.mockReturnValueOnce(new Promise((r) => (finish = r)));
		await doubleTapBeforeRender(verifyButton());
		expect(verifyEmail).toHaveBeenCalledTimes(2);
		finish({ data: null, error: { code: 'OTP_EXPIRED' } });
		expect(await screen.findByText('That code has expired. Send a new one.')).toBeOnTheScreen();
	});

	test('an expired code says so', async () => {
		const user = userEvent.setup();
		verifyEmail.mockResolvedValue({ data: null, error: { code: 'OTP_EXPIRED', status: 400 } });
		await render(<VerifyScreen />);
		await user.type(codeField(), '123456');
		expect(await screen.findByText('That code has expired. Send a new one.')).toBeOnTheScreen();
	});
});

describe('after a correct code', () => {
	test('a new player is signed in with the held password and moves on to setup', async () => {
		const user = userEvent.setup();
		pendingAccount.set({ email: EMAIL, password: 'hunter22', returning: false });
		verifyEmail.mockResolvedValue({ data: {}, error: null });
		signIn.mockResolvedValue({ data: {}, error: null });
		await render(<VerifyScreen />);
		await user.type(codeField(), '123456');

		expect(signIn).toHaveBeenCalledWith({ email: EMAIL, password: 'hunter22', rememberMe: true });
		expect(router.dismissAll).toHaveBeenCalled();
		expect(useAppStore.getState().hasOnboarded).toBe(false);
	});

	test('with no held password (app restarted) it asks the player to sign in', async () => {
		const user = userEvent.setup();
		verifyEmail.mockResolvedValue({ data: {}, error: null });
		await render(<VerifyScreen />);
		await user.type(codeField(), '123456');

		expect(signIn).not.toHaveBeenCalled();
		expect(toast.success).toHaveBeenCalledWith('Email verified', expect.anything());
		expect(router.replace).toHaveBeenCalledWith({ pathname: '/sign-in', params: { mode: 'returning' } });
	});

	test('a failed sign-in after verifying shows an error toast and goes to sign-in', async () => {
		const user = userEvent.setup();
		pendingAccount.set({ email: EMAIL, password: 'hunter22', returning: true });
		verifyEmail.mockResolvedValue({ data: {}, error: null });
		signIn.mockResolvedValue({ data: null, error: { code: 'NETWORK_ERROR' } });
		await render(<VerifyScreen />);
		await user.type(codeField(), '123456');

		expect(toast.error).toHaveBeenCalledWith('Email verified, but signing in failed', {
			description: 'Can’t reach Master League. Check your connection and try again.',
		});
		expect(router.replace).toHaveBeenCalledWith({ pathname: '/sign-in', params: { mode: 'returning' } });
		expect(useAppStore.getState().hasOnboarded).toBe(false);
	});
});
