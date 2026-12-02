import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendEmail } from './email';

describe('sendEmail', () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
	});

	it('sends the Cloudflare Email Service REST payload', async () => {
		vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', 'account-id');
		vi.stubEnv('CLOUDFLARE_EMAIL_API_TOKEN', 'api-token');
		const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
			new Response(
				JSON.stringify({
					success: true,
					errors: [],
					result: {
						delivered: ['player@example.com'],
						message_id: '<test-message-id@mail.masterleague.app>',
						permanent_bounces: [],
						queued: []
					}
				}),
				{ status: 200, headers: { 'Content-Type': 'application/json' } }
			)
		);

		const result = await sendEmail({
			to: 'player@example.com',
			from: { address: 'noreply@mail.masterleague.app', name: 'Master League' },
			subject: 'Test',
			text: 'Hello'
		});

		expect(result.delivered).toEqual(['player@example.com']);
		expect(result.message_id).toBe('<test-message-id@mail.masterleague.app>');
		expect(fetchMock).toHaveBeenCalledWith(
			'https://api.cloudflare.com/client/v4/accounts/account-id/email/sending/send',
			expect.objectContaining({
				method: 'POST',
				headers: {
					Authorization: 'Bearer api-token',
					'Content-Type': 'application/json'
				}
			})
		);
	});

	it('prints instead of sending when EMAIL_TRANSPORT=console', async () => {
		vi.stubEnv('EMAIL_TRANSPORT', 'console');
		vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', 'account-id');
		vi.stubEnv('CLOUDFLARE_EMAIL_API_TOKEN', 'api-token');
		const fetchMock = vi.spyOn(globalThis, 'fetch');
		const log = vi.spyOn(console, 'log').mockImplementation(() => {});

		const result = await sendEmail({
			to: [{ address: 'player@example.com', name: 'Player' }],
			from: 'noreply@mail.masterleague.app',
			subject: 'Verify your Master League email',
			text: 'Your Master League verification code is: 123456.'
		});

		expect(fetchMock).not.toHaveBeenCalled();
		expect(result.delivered).toEqual(['player@example.com']);
		expect(log.mock.calls[0]?.[0]).toContain('123456');
	});

	it('throws a normalized error when Cloudflare rejects the request', async () => {
		vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', 'account-id');
		vi.stubEnv('CLOUDFLARE_EMAIL_API_TOKEN', 'api-token');
		vi.spyOn(globalThis, 'fetch').mockResolvedValue(
			new Response(
				JSON.stringify({
					success: false,
					errors: [{ code: 10102, message: 'email.sending.error.authentication.forbidden' }],
					result: null
				}),
				{ status: 403, headers: { 'Content-Type': 'application/json' } }
			)
		);

		await expect(
			sendEmail({
				to: 'player@example.com',
				from: 'noreply@mail.masterleague.app',
				subject: 'Test',
				text: 'Hello'
			})
		).rejects.toMatchObject({
			name: 'CloudflareEmailError',
			status: 403,
			message: 'email.sending.error.authentication.forbidden'
		});
	});
});
