import { authClient, authErrorMessage } from '@/lib/auth-client';

// (babel-jest hoists these jest.mock calls above the imports.)
// The Better Auth client itself talks to the network; only its config and our error wording are under test.
jest.mock('better-auth/react', () => ({ createAuthClient: jest.fn((options: unknown) => ({ options })) }));
jest.mock('better-auth/client/plugins', () => ({ emailOTPClient: () => ({ id: 'email-otp' }) }));
jest.mock('@better-auth/expo/client', () => ({ expoClient: () => ({ id: 'expo' }) }));

const NETWORK = 'Can’t reach Master League. Check your connection and try again.';
const FALLBACK = 'Something went wrong. Please try again.';

describe('authErrorMessage', () => {
	test.each([
		['INVALID_EMAIL_OR_PASSWORD', 'That email and password don’t match.'],
		['USER_ALREADY_EXISTS', 'There’s already an account with that email. Try signing in.'],
		['USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL', 'There’s already an account with that email. Try signing in.'],
		['INVALID_OTP', 'That code isn’t right. Check the email and try again.'],
		['OTP_EXPIRED', 'That code has expired. Send a new one.'],
		['TOO_MANY_ATTEMPTS', 'Too many wrong codes. Send a new one.'],
		['NETWORK_ERROR', NETWORK],
		['INVALID_EMAIL', 'Please enter a valid email address.'],
		['PASSWORD_TOO_SHORT', 'Password must be at least 8 characters.'],
		['PASSWORD_TOO_LONG', 'That password is too long. Try a shorter one.'],
		['INVALID_NAME', 'Your name needs to be between 1 and 100 characters.'],
		['EMAIL_NOT_VERIFIED', 'Your email isn’t verified yet. Enter the code we emailed you.'],
	])('%s has its own sentence', (code, message) => {
		expect(authErrorMessage({ code, message: 'server words' })).toBe(message);
	});

	test('EMAIL_NOT_VERIFIED is mapped with the server’s 403 too', () => {
		expect(authErrorMessage({ code: 'EMAIL_NOT_VERIFIED', message: 'Email not verified', status: 403 })).toBe(
			'Your email isn’t verified yet. Enter the code we emailed you.'
		);
	});

	test('VALIDATION_ERROR shows the server words without the [field] prefix', () => {
		expect(authErrorMessage({ code: 'VALIDATION_ERROR', message: '[body.email] Invalid email address', status: 400 })).toBe('Invalid email address');
		expect(authErrorMessage({ code: 'VALIDATION_ERROR', message: '[body.name] Too long; [body.password] Too short' })).toBe('Too long; Too short');
		expect(authErrorMessage({ code: 'VALIDATION_ERROR', message: 'Invalid body' })).toBe('Invalid body');
		// Nothing left after the prefix (or no message): the generic sentence, never "[body.email]".
		expect(authErrorMessage({ code: 'VALIDATION_ERROR', message: '[body.email]' })).toBe(FALLBACK);
		expect(authErrorMessage({ code: 'VALIDATION_ERROR' })).toBe(FALLBACK);
	});

	test('codes without their own sentence use the server message', () => {
		expect(authErrorMessage({ code: 'SIGNUPS_CLOSED', message: 'Sign-ups are closed.' })).toBe('Sign-ups are closed.');
	});

	test('an unknown code falls back to the server message', () => {
		expect(authErrorMessage({ code: 'SOMETHING_NEW', message: 'Brand new failure' })).toBe('Brand new failure');
	});

	test('an unknown code with no message (or an empty one) gets the generic sentence', () => {
		expect(authErrorMessage({ code: 'SOMETHING_NEW' })).toBe(FALLBACK);
		expect(authErrorMessage({ code: 'SOMETHING_NEW', message: '' })).toBe(FALLBACK);
		expect(authErrorMessage({})).toBe(FALLBACK);
	});

	test('no error at all gets the generic sentence', () => {
		expect(authErrorMessage(null)).toBe(FALLBACK);
		expect(authErrorMessage(undefined)).toBe(FALLBACK);
	});

	test('HTTP 429 wins over any code', () => {
		expect(authErrorMessage({ status: 429, code: 'INVALID_OTP' })).toBe('Too many attempts. Wait a minute and try again.');
	});
});

describe('authClient fetch', () => {
	type Options = { fetchOptions: { customFetchImpl: typeof fetch } };
	const customFetch = (authClient as unknown as { options: Options }).options.fetchOptions.customFetchImpl;
	const realFetch = globalThis.fetch;
	afterEach(() => {
		globalThis.fetch = realFetch;
	});

	test('an unreachable server becomes a NETWORK_ERROR answer instead of a rejection', async () => {
		globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
		const response = await customFetch('https://example.test/api/auth/sign-in/email');
		expect(response.status).toBe(503);
		await expect(response.json()).resolves.toEqual({ code: 'NETWORK_ERROR', message: NETWORK });
	});

	test('a real server answer passes through untouched', async () => {
		const answer = new Response('{}', { status: 401 });
		globalThis.fetch = jest.fn(() => Promise.resolve(answer));
		await expect(customFetch('https://example.test')).resolves.toBe(answer);
	});
});
