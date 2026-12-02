import { getEnvVar } from '$lib/server/utils/env';

type EmailAddress = string | { address: string; name?: string };

interface EmailAttachment {
	content: string;
	filename: string;
	type: string;
	disposition: 'attachment' | 'inline';
	content_id?: string;
}

export interface SendEmailMessage {
	to: EmailAddress | EmailAddress[];
	from: EmailAddress;
	subject: string;
	html?: string;
	text?: string;
	cc?: EmailAddress | EmailAddress[];
	bcc?: EmailAddress | EmailAddress[];
	reply_to?: EmailAddress;
	attachments?: EmailAttachment[];
	headers?: Record<string, string>;
}

interface CloudflareApiError {
	code: number;
	message: string;
}

interface CloudflareEmailResponse {
	success: boolean;
	errors: CloudflareApiError[];
	result: {
		delivered: string[];
		message_id: string;
		permanent_bounces: string[];
		queued: string[];
	} | null;
}

export class CloudflareEmailError extends Error {
	constructor(
		message: string,
		readonly status: number,
		readonly errors: CloudflareApiError[] = []
	) {
		super(message);
		this.name = 'CloudflareEmailError';
	}
}

const addresses = (value: EmailAddress | EmailAddress[]) =>
	(Array.isArray(value) ? value : [value]).map((a) => (typeof a === 'string' ? a : a.address));

export async function sendEmail(message: SendEmailMessage) {
	// Local development against a local database: print the email instead of sending it, so test
	// sign-ups never reach a real inbox. Opt-in only; nothing sets it in production.
	if (getEnvVar('EMAIL_TRANSPORT') === 'console') {
		const to = addresses(message.to);
		console.log(
			`📧 [Email:console] To: ${to.join(', ')} | Subject: ${message.subject}\n${message.text ?? message.html ?? ''}`
		);
		return { delivered: to, message_id: 'console', permanent_bounces: [], queued: [] };
	}

	const accountId = getEnvVar('CLOUDFLARE_ACCOUNT_ID');
	const apiToken = getEnvVar('CLOUDFLARE_EMAIL_API_TOKEN');

	if (!accountId || !apiToken) {
		throw new CloudflareEmailError(
			'Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_EMAIL_API_TOKEN',
			500
		);
	}

	const response = await fetch(
		`https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`,
		{
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiToken}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(message)
		}
	);

	let body: CloudflareEmailResponse | null = null;
	try {
		body = (await response.json()) as CloudflareEmailResponse;
	} catch {
		throw new CloudflareEmailError(
			`Cloudflare Email Service returned an invalid response (${response.status})`,
			response.status
		);
	}

	if (!response.ok || !body.success || !body.result) {
		const detail = body.errors.map((error) => error.message).join(', ');
		throw new CloudflareEmailError(
			detail || `Cloudflare Email Service request failed (${response.status})`,
			response.status,
			body.errors
		);
	}

	if (
		body.result.permanent_bounces.length > 0 &&
		body.result.delivered.length === 0 &&
		body.result.queued.length === 0
	) {
		throw new CloudflareEmailError(
			`Email permanently bounced: ${body.result.permanent_bounces.join(', ')}`,
			422
		);
	}

	return body.result;
}
