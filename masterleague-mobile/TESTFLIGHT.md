# TestFlight checklist: Master League iOS

Audit run on 3 Dec 2026 (NZDT). Bundle ID `app.masterleague.mobile`, EAS project `@mitchell28/masterleague`.

Internal testing (up to 100 App Store Connect users) has no Apple review. External testing (public link or
email invites) goes through Beta App Review, so the items marked **(external)** only block that.

## Done

- [x] Typecheck, lint and all 121 Jest tests pass.
- [x] `expo-doctor` passes 20/20. Updated `@expo/ui` to 58.1.0, `expo` to 58.1.1, `expo-notifications`, `expo-router`, and added `@expo/metro-runtime` as a direct dependency.
- [x] Export compliance: `ios.config.usesNonExemptEncryption: false` in `app.json`, so App Store Connect stops asking about encryption on every build.
- [x] EAS project linked (`owner` + `projectId` in `app.json`) and `eas.json` set up with `appVersionSource: remote` and `autoIncrement`.
- [x] Release builds use `https://masterleague.app` (see `src/lib/auth-client.ts`). `.env.local` is git-ignored, so EAS cloud builds never contain the dev test account.

## Blockers: fix before the first build

- [x] **App icon.** Built from the website's crown mark on the app navy: `assets/images/icon.png` (1024, opaque, now also the iOS icon), splash and Android icons. The template `assets/expo.icon` is gone. `assets/brand/make-icons.py` regenerates them. Swap in designer artwork whenever you have it.
- [ ] **Deploy the backend first.** The release app talks to production. It now also needs `DELETE /api/app/me` (account deletion) and the `/privacy` and `/terms` pages. Push and confirm the Vercel deploy.
- [ ] **Commit the mobile work** so the EAS build contains it. EAS uploads the git working tree.
- [x] **Apple and Google buttons** are hidden behind `FEATURES.socialSignIn` in `src/constants/features.ts`. Turn them back on once the server has both providers (Google needs Sign in with Apple too, Guideline 4.8).
- [x] **Paywall and "Start a league"** are hidden behind `FEATURES.leaguePro`: no Pro row in Settings, no "Start a league" choice in onboarding, and `/paywall` redirects home. Turn it on once RevenueCat, App Store products and a create-league API exist (Guideline 3.1.1).
- [x] **Privacy Policy and Terms** are at `masterleague.app/privacy` and `/terms` (live once deployed), written for players worldwide (GDPR/UK, US state laws incl. CCPA, Canada, Australia/NZ, Brazil) with Apple's required EULA terms. Linked from the website footer, the sign-in screen and Settings → About. Before release: set `OPERATOR` (your legal name or company) and check `CONTACT_EMAIL` in `LegalPage.svelte`; make the nightly backup emails auto-delete after 90 days (the policy promises it); have a lawyer review if you can.

## App Store Connect and Apple Developer (your accounts)

- [ ] Confirm the Apple Developer Program membership is active.
- [ ] In App Store Connect, create the app: name "Master League", bundle ID `app.masterleague.mobile`, SKU, primary language English.
- [ ] Build: `npx eas-cli@latest build -p ios --profile production`. Let EAS create and manage the distribution certificate and provisioning profile.
- [ ] Submit: `npx eas-cli@latest submit -p ios --latest`. Or build and submit in one go with `--auto-submit`. Let EAS create the App Store Connect API key when it asks.
- [ ] Wait for processing (about 5–30 min). The build then shows under TestFlight.
- [ ] **Test Information:** beta app description, feedback email, privacy policy URL **(external)**, marketing URL (optional).
- [ ] **Beta App Review sign-in (external):** create a production account that is already verified and has a password, and enter it under "Sign-in required". Reviewers can't receive our email code, so don't make them sign up.
- [ ] "What to test" notes for each build.
- [ ] Add yourself to an **internal** group first. Once that build looks right, set up an external group or public link.

## Test on a real phone before inviting anyone

Run on the TestFlight build itself, against production.

- [ ] Fresh install → onboarding → sign up → OTP email arrives (check spam) → verify → lands on Home.
- [ ] Sign out → sign in with email and password. Reset password opens the web page.
- [ ] Predict: change scores, kill the app, reopen. Picks were saved (check on the website too).
- [ ] Offline: flight mode → the banner shows, picks queue → reconnect → they send.
- [ ] A match that locks while you're on the screen stops taking picks.
- [ ] League table opens from Home and from Settings.
- [ ] Deadline reminder: allow notifications, then confirm one is scheduled and fires.
- [ ] Light and dark mode on every screen. Dynamic Type at the largest size on key screens.
- [ ] Smallest supported phone (iPhone SE / 13 mini size) and a Pro Max.
- [ ] Settings → Version shows the right version.
- [ ] Run the Maestro flows (`.maestro/app-flow.yaml`, `.maestro/auth-validation.yaml`) against a `preview` build.

## Worth doing before external testers (not blockers)

- [ ] Crash reporting: add Sentry (the `sentry-react-native-sdk` skill is installed). TestFlight's own crash logs are thin and slow.
- [ ] Show the build number next to the version in Settings (`expo-application`'s `nativeBuildVersion`), so tester reports name the build.
- [ ] OTA updates: add `expo-updates` and EAS channels, if you want to push JS fixes to testers without a new build.
- [ ] `eas.json`: optionally pin `"pnpm": "10.29.3"` in the build profiles to match the repo's `packageManager`.
- [ ] `expo-apple-authentication` is installed but unused. Add its config plugin when Sign in with Apple is built, or remove it.

## Before App Store release (not needed for TestFlight)

- [x] **Account deletion in the app** (Guideline 5.1.1(v)): Settings → Delete account calls `DELETE /api/app/me`, which deletes predictions, table rows, invites and solo leagues, hands owned leagues to another member, and deletes the Stripe customer.
- [ ] App Privacy answers (nutrition labels) in App Store Connect: email, name, user ID, predictions.
- [ ] Screenshots (6.9" and 6.5"), description, keywords, support URL, age rating.
- [ ] Real in-app purchases (RevenueCat) and a working "Restore purchases".
