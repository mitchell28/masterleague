import { error, json } from '@sveltejs/kit';
import auth from '$lib/server/db/auth/auth';
import { requireAppUser } from '$lib/server/app-api/guard';
import { addUserToLeagueTable } from '$lib/server/utils/league-utils';
import type { RequestHandler } from './$types';

/**
 * POST /api/app/invites/[id]/accept
 * Joins the league the invite is for, as the website's join page does (Better Auth checks the
 * invite is for this account's email), and puts the player in its table.
 */
export const POST: RequestHandler = async ({ params, locals, request }) => {
	const user = requireAppUser(locals);
	let organizationId: string;
	try {
		const result = await auth.api.acceptInvitation({ body: { invitationId: params.id }, headers: request.headers });
		organizationId = result?.invitation.organizationId ?? '';
	} catch (e) {
		const message = e instanceof Error ? e.message : 'That invite couldn’t be accepted.';
		error(400, message);
	}
	if (organizationId) await addUserToLeagueTable(user.id, organizationId);
	return json({ leagueId: organizationId });
};
