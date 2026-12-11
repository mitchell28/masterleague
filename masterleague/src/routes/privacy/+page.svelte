<script lang="ts">
	import LegalPage, { CONTACT_EMAIL } from '$lib/components/legal/LegalPage.svelte';
</script>

<LegalPage
	title="Privacy Policy"
	description="What Master League collects when you play, why, who helps us run it, and how to get your data or delete your account."
>
	<p>
		Master League is a free Premier League score prediction game, on the website at
		masterleague.app and in the Master League app. This policy explains what we collect when you
		play, why we collect it, and what you can do about it. We keep it short because we collect very
		little.
	</p>

	<h2>What we collect</h2>
	<ul>
		<li>
			<strong>Your account:</strong> your name, email address and password. We store the password
			only as a secure hash, so we can't read it.
		</li>
		<li>
			<strong>Your game:</strong> your score predictions, your points and positions, and the leagues
			you're in.
		</li>
		<li>
			<strong>Invites:</strong> when you invite a mate to a league, the email address you invite.
		</li>
		<li>
			<strong>Sign-in records:</strong> the IP address and device or browser type of each signed-in
			session, which we use to keep you signed in and to stop abuse such as password guessing.
		</li>
		<li>
			<strong>Payments:</strong> if you pay for a private league on the website, our payment
			provider Stripe handles your card. We never see or store card numbers. We keep only a Stripe
			customer reference.
		</li>
	</ul>
	<p>
		The app keeps some settings on your phone only: your club, rivals, theme and reminder choices.
		Deadline reminders are scheduled on your phone; we don't receive a push token. We don't use
		advertising, ad tracking or third-party analytics, and we don't track you across other apps or
		websites.
	</p>

	<h2>Why we use it</h2>
	<ul>
		<li>To run your account and sign you in, including emailing you verification codes and password resets.</li>
		<li>To score your predictions and show league tables. Other players in your leagues see your name, points and position.</li>
		<li>To send league invites you ask us to send, and reminders you turn on.</li>
		<li>To keep the game fair and secure.</li>
	</ul>
	<p>We don't sell your personal information, and we don't share it for advertising.</p>

	<h2>Who helps us run Master League</h2>
	<p>
		These companies process data for us, only to provide their service: our website and database
		hosting providers, Cloudflare (sending emails), Stripe (payments) and Trigger.dev (scheduled
		background jobs such as scoring). Match fixtures and results come from football-data.org; we
		send them nothing about you. Some of these providers store data outside your country, including
		in the United States.
	</p>

	<h2>How long we keep it</h2>
	<p>
		We keep your account and game history while you have an account, so past seasons and the Hall
		of Fame stay accurate. When you delete your account, we delete your account, predictions,
		league table rows, sessions and invites straight away. Leagues that only you were in are deleted
		too; a league you ran with others is handed to another member. Copies in our backups are
		overwritten within 30 days.
	</p>

	<h2>Your choices and rights</h2>
	<ul>
		<li>
			<strong>Delete your account:</strong> in the app, go to Settings, then Delete account. You can
			also email us and we'll do it for you.
		</li>
		<li>
			<strong>See or correct your data:</strong> email us and we'll send you a copy or fix what's
			wrong.
		</li>
		<li>
			<strong>Notifications:</strong> turn deadline reminders off at any time in your phone's
			settings.
		</li>
	</ul>
	<p>
		Depending on where you live, privacy law (such as the New Zealand Privacy Act 2020 or the GDPR)
		may give you further rights. If you have a concern we haven't resolved, you can complain to
		your local privacy regulator.
	</p>

	<h2>Children</h2>
	<p>
		Master League isn't directed at children under 13, and we don't knowingly collect their
		information. If you think a child under 13 has an account, email us and we'll delete it.
	</p>

	<h2>Changes</h2>
	<p>
		If we change this policy in a way that matters, we'll update the date above and tell players
		on the site or in the app.
	</p>

	<h2>Contact</h2>
	<p>
		Questions or requests: <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.
	</p>
</LegalPage>
