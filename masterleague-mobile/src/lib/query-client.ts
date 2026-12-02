import { QueryCache, QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api';
import { authClient } from '@/lib/auth-client';

export const queryClient = new QueryClient({
	queryCache: new QueryCache({
		onError: (error) => {
			// The server no longer knows this session (expired or signed out elsewhere): sign out here
			// too, and the root layout's guard takes the player back to the welcome screen.
			if (error instanceof ApiError && error.status === 401) void authClient.signOut().then(() => queryClient.clear());
		},
	}),
	defaultOptions: {
		queries: {
			staleTime: 60_000,
			// Retry once for network and server errors; a 4xx won't change on a retry.
			retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 1,
		},
	},
});
