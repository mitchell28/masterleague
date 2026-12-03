/**
 * The one way the app calls the backend's `/api/app/*` routes. Sends the Better Auth session as a
 * Cookie header (React Native has no cookie jar we control), and turns a failure into an `ApiError`
 * carrying the server's own message, so screens can show it as-is.
 */
import { API_URL, authClient } from '@/lib/auth-client';

export class ApiError extends Error {
	constructor(
		readonly status: number,
		message: string,
		/** Matches the server named in the error (PUT /predictions: unknown 404 or closed 409), if any. */
		readonly fixtureIds: string[] = []
	) {
		super(message);
		this.name = 'ApiError';
	}
}

export async function api<T>(path: `/api/app/${string}`, init: RequestInit = {}): Promise<T> {
	let response: Response;
	try {
		response = await fetch(`${API_URL}${path}`, {
			...init,
			// The session goes in the Cookie header below; don't let the native cookie store add another.
			credentials: 'omit',
			headers: {
				Accept: 'application/json',
				...(init.body ? { 'Content-Type': 'application/json' } : {}),
				Cookie: authClient.getCookie(),
				...init.headers,
			},
		});
	} catch {
		throw new ApiError(0, 'Can’t reach Master League. Check your connection and try again.');
	}

	if (!response.ok) {
		const body = (await response.json().catch(() => null)) as { message?: string; fixtureIds?: unknown } | null;
		const fixtureIds = Array.isArray(body?.fixtureIds) ? body.fixtureIds.filter((id): id is string => typeof id === 'string') : [];
		throw new ApiError(response.status, body?.message ?? 'Something went wrong. Please try again.', fixtureIds);
	}
	return (await response.json()) as T;
}
