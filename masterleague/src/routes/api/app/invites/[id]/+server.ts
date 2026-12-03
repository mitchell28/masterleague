import { error, json } from '@sveltejs/kit';
import { and, count, eq } from 'drizzle-orm';
import { db, member, organization } from '$lib/server/db';
import { invitation, user as authUser } from '$lib/server/db/auth/auth-schema';
import type { RequestHandler } from './$types';

/** What the phone app shows for an invite link before the player has an account. */
export type AppInvite = {
	id: string;
	/** The invite only works for an account with this email, so the app fills it in. */
	email: string;
	league: { id: string; name: string; players: number };
	inviter: string | null;
	expiresAt: string;
};

/**
 * GET /api/app/invites/[id]
 * Public preview of a league invite (the id is the token in masterleague.app/join/<id>), like the
 * website's join page shows before sign-in. A used, cancelled or expired invite is a 410 with a
 * message the app shows as is.
 */
export const GET: RequestHandler = async ({ params }) => {
	const [invite] = await db
		.select({
			id: invitation.id,
			email: invitation.email,
			status: invitation.status,
			expiresAt: invitation.expiresAt,
			orgId: invitation.organizationId,
			inviterId: invitation.inviterId
		})
		.from(invitation)
		.where(eq(invitation.id, params.id))
		.limit(1);

	if (!invite) error(404, 'That invite doesn’t exist. Check the link with whoever sent it.');
	if (invite.status === 'accepted') error(410, 'This invite has already been used.');
	if (invite.status !== 'pending') error(410, 'This invite was cancelled.');
	if (new Date(invite.expiresAt) < new Date()) error(410, 'This invite has expired. Ask for a new one.');

	const [[org], [inviter], [players]] = await Promise.all([
		db.select({ id: organization.id, name: organization.name }).from(organization).where(eq(organization.id, invite.orgId)).limit(1),
		db.select({ name: authUser.name }).from(authUser).where(eq(authUser.id, invite.inviterId)).limit(1),
		db.select({ n: count() }).from(member).where(and(eq(member.organizationId, invite.orgId)))
	]);
	if (!org) error(410, 'This league no longer exists.');

	const body: AppInvite = {
		id: invite.id,
		email: invite.email,
		league: { id: org.id, name: org.name, players: players?.n ?? 0 },
		inviter: inviter?.name ?? null,
		expiresAt: new Date(invite.expiresAt).toISOString()
	};
	return json(body);
};
