import { and, eq, inArray, ne, or } from 'drizzle-orm';
import Stripe from 'stripe';
import {
	db,
	invitation,
	leagueTable,
	member,
	organization,
	predictions,
	user
} from '$lib/server/db';
import { leaderboardMeta, subscriptions } from '$lib/server/db/schema';
import { getEnvVar } from '$lib/server/utils/env';

/** The main league every player is in. Leaving it is all deletion does to it. */
const MAIN_LEAGUE_SLUG = 'master-league';

export interface Membership {
	organizationId: string;
	slug: string;
	role: string;
	/** Everyone else in the league, oldest member first. */
	others: { userId: string; role: string }[];
}

export interface LeaguePlan {
	/** Leagues only this player was in: they go with the account. */
	deleteLeagues: string[];
	/** Leagues this player owned that carry on: the longest-standing admin (else member) takes over. */
	newOwners: { organizationId: string; userId: string }[];
}

/**
 * What happens to each of a player's leagues when they delete their account. Pure, so it's tested
 * without a database. The player's own membership rows go anyway (cascade on the user row).
 */
export function planLeagues(memberships: Membership[]): LeaguePlan {
	const plan: LeaguePlan = { deleteLeagues: [], newOwners: [] };
	for (const league of memberships) {
		if (league.slug === MAIN_LEAGUE_SLUG) continue;
		if (!league.others.length) {
			plan.deleteLeagues.push(league.organizationId);
			continue;
		}
		if (league.role !== 'owner' || league.others.some((m) => m.role === 'owner')) continue;
		const heir = league.others.find((m) => m.role === 'admin') ?? league.others[0];
		plan.newOwners.push({ organizationId: league.organizationId, userId: heir.userId });
	}
	return plan;
}

/**
 * Deletes a player's account and everything that is theirs: predictions, league table rows,
 * invitations they sent or were sent, sessions, sign-in accounts, memberships, leagues only they were
 * in, and their Stripe customer (which also cancels any subscription it pays for). Apple requires
 * this in the app (App Store Review Guideline 5.1.1(v)).
 */
export async function deleteAccount(userId: string): Promise<void> {
	const [me] = await db.select().from(user).where(eq(user.id, userId)).limit(1);
	if (!me) return;

	await db.transaction(async (tx) => {
		const mine = await tx
			.select({ organizationId: member.organizationId, role: member.role, slug: organization.slug })
			.from(member)
			.innerJoin(organization, eq(member.organizationId, organization.id))
			.where(eq(member.userId, userId));

		const orgIds = mine.map((m) => m.organizationId);
		const others = orgIds.length
			? await tx
					.select({
						organizationId: member.organizationId,
						userId: member.userId,
						role: member.role
					})
					.from(member)
					.where(and(inArray(member.organizationId, orgIds), ne(member.userId, userId)))
					.orderBy(member.createdAt)
			: [];

		const plan = planLeagues(
			mine.map((m) => ({
				organizationId: m.organizationId,
				slug: m.slug,
				role: m.role,
				others: others.filter((o) => o.organizationId === m.organizationId)
			}))
		);

		for (const { organizationId, userId: heir } of plan.newOwners) {
			await tx
				.update(member)
				.set({ role: 'owner' })
				.where(and(eq(member.organizationId, organizationId), eq(member.userId, heir)));
		}

		if (plan.deleteLeagues.length) {
			const gone = plan.deleteLeagues;
			await tx.delete(predictions).where(inArray(predictions.organizationId, gone));
			await tx.delete(leagueTable).where(inArray(leagueTable.organizationId, gone));
			await tx.delete(leaderboardMeta).where(inArray(leaderboardMeta.organizationId, gone));
			await tx.delete(subscriptions).where(inArray(subscriptions.referenceId, gone));
			// Members and invitations cascade with the league.
			await tx.delete(organization).where(inArray(organization.id, gone));
		}

		await tx.delete(predictions).where(eq(predictions.userId, userId));
		await tx.delete(leagueTable).where(eq(leagueTable.userId, userId));
		await tx
			.delete(invitation)
			.where(or(eq(invitation.inviterId, userId), eq(invitation.email, me.email)));
		// Sessions, sign-in accounts and memberships cascade with the user.
		await tx.delete(user).where(eq(user.id, userId));
	});

	// After the commit: the account is already gone, so a Stripe hiccup is logged, not shown.
	if (me.stripeCustomerId) {
		try {
			const stripe = new Stripe(getEnvVar('STRIPE_SECRET_KEY')!, {
				apiVersion: '2025-08-27.basil'
			});
			await stripe.customers.del(me.stripeCustomerId);
		} catch (error) {
			console.error(
				`[Delete account] Couldn't delete Stripe customer ${me.stripeCustomerId}:`,
				error
			);
		}
	}
}
