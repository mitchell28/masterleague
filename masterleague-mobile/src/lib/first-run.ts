/**
 * What a new player chose before they had an account, carried over the moment they have one: the
 * score called on the welcome screen, and the invite they're joining. Runs once, right after the
 * first sign-in (verify, or signing in by hand if the app restarted mid sign-up). Never blocks
 * getting in: a pick that can't be sent waits in the outbox for the autosaver, and an invite that
 * can't be accepted is reported with a toast.
 */
import { toast } from 'sonner-native';

import { api, ApiError } from '@/lib/api';
import { acceptInvite } from '@/lib/queries';
import { useAppStore } from '@/stores/app';
import { usePredictions } from '@/stores/predictions';

export async function carryOverFirstRun() {
	const { answers, setAnswer } = useAppStore.getState();

	const pick = answers.firstPick;
	if (pick) {
		const prediction = { home: pick.home, away: pick.away };
		try {
			await api('/api/app/predictions', {
				method: 'PUT',
				body: JSON.stringify({ predictions: [{ fixtureId: pick.fixtureId, ...prediction }] }),
			});
		} catch (error) {
			// No signal: send it later. A match that has closed since can't take it; let it go.
			if (error instanceof ApiError && error.status === 0) usePredictions.getState().set(pick.fixtureId, prediction);
			else if (error instanceof ApiError && (error.status === 409 || error.status === 404)) {
				toast('Your first pick didn’t count', { description: 'That match locked while you were signing up.' });
			}
		}
	}

	if (answers.leagueChoice === 'invite' && answers.inviteToken) {
		try {
			await acceptInvite(answers.inviteToken);
			toast.success('You’re in the league');
			setAnswer('inviteToken', null);
		} catch (error) {
			toast.error('Couldn’t join that league', {
				description: error instanceof Error ? error.message : 'Ask for a new invite and try again.',
			});
		}
	}
}
