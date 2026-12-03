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

- [ ] **App icon is still the Expo template.** Replace `assets/expo.icon` (Icon Composer file, used on iOS) and `assets/images/icon.png` (1024×1024). The brand mark is in `assets/brand/masterleague.svg`. Also check the Android icons in `assets/images/android-icon-*`.
- [ ] **Deploy the backend first.** The release app talks to production. These backend changes are uncommitted: `PUT /api/app/predictions` returns `fixtureIds` on 404/409, `/api/app/gameweek` returns 404 for unknown weeks, and the profile limits. Autosave depends on the `fixtureIds` responses. Commit, push (`main` is also 2 commits ahead of `origin`) and confirm the Vercel deploy.
- [ ] **Commit the mobile work** (offline layer, tests, Maestro flows) so the EAS build contains it. EAS uploads the git working tree.
- [ ] **Apple and Google buttons are placeholders.** On the sign-in screen they only show "sign-in is coming". **(external)** Beta App Review rejects visible features that don't work (Guideline 2.1). Hide both for now, or build them. If Google ships, Sign in with Apple must ship too (Guideline 4.8).
- [ ] **The paywall is a mock.** It shows $19.99/month and $199.99/year, but the trial button just moves on and "Restore purchases · Terms · Privacy" are plain text. It opens from the reminders onboarding step and from Settings. **(external)** Hide it, or wire up RevenueCat and App Store in-app purchases (Guideline 3.1.1).
- [ ] **No Privacy Policy or Terms pages.** `masterleague.app/privacy` and `/terms` both return 404. **(external)** TestFlight's Test Information requires a privacy policy URL. Publish both pages, then make the sign-in footer (`src/app/(onboarding)/sign-in.tsx:304`) link to them.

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

- [ ] **Account deletion in the app** (Guideline 5.1.1(v)). Settings has sign out only. Needs a backend endpoint as well as the UI.
- [ ] App Privacy answers (nutrition labels) in App Store Connect: email, name, user ID, predictions.
- [ ] Screenshots (6.9" and 6.5"), description, keywords, support URL, age rating.
- [ ] Real in-app purchases (RevenueCat) and a working "Restore purchases".
