import { authClient } from '@/lib/auth-client';
import { queryClient } from '@/lib/query-client';
import { usePredictions } from '@/stores/predictions';

/**
 * Ends the session on the server and forgets this player's data on the phone. The root layout's
 * guard then shows the welcome screen. Club, rivals and theme stay: they belong to the phone.
 */
export async function signOut() {
	await authClient.signOut();
	usePredictions.getState().clear();
	queryClient.clear();
}
