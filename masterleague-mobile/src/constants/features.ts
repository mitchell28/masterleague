/**
 * Features that are built but switched off for the first App Store release, because App Review
 * rejects anything visible that doesn't work yet (Guideline 2.1).
 *
 * - socialSignIn: "Continue with Apple / Google" need the server's Apple and Google providers set
 *   up first. Ship both together: offering Google means offering Sign in with Apple (Guideline 4.8).
 * - leaguePro: starting your own league and the paywall need real in-app purchases (RevenueCat +
 *   App Store Connect products, Guideline 3.1.1) and a create-league API.
 */
export const FEATURES = {
	socialSignIn: false,
	leaguePro: false,
} as const;
