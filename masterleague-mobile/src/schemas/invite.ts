import { z } from 'zod';

/**
 * Invites are Better Auth invitation ids, shared as links like https://masterleague.app/join/<id>.
 * Accepts the full link (any host) or the bare id, and returns the id.
 */
const INVITE_ID = /^[A-Za-z0-9_-]{16,64}$/;

export const inviteLinkSchema = z
	.string()
	.trim()
	.min(1, 'Paste the invite link')
	.transform((value, ctx) => {
		const fromLink = value.match(/\/join\/([A-Za-z0-9_-]+)/)?.[1];
		const id = fromLink ?? value;
		if (!INVITE_ID.test(id)) {
			ctx.addIssue({ code: 'custom', message: "That doesn't look like a Master League invite link" });
			return z.NEVER;
		}
		return id;
	});
