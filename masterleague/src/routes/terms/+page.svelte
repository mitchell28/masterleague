<script lang="ts">
	import LegalPage, { CONTACT_EMAIL } from '$lib/components/legal/LegalPage.svelte';
</script>

<LegalPage
	title="Terms of Service"
	description="The rules for playing Master League, on the website and in the app."
>
	<p>
		These terms apply when you use Master League, on masterleague.app or in the Master League app.
		By creating an account or playing, you agree to them. Please also read our
		<a href="/privacy">Privacy Policy</a>.
	</p>

	<h2>The game</h2>
	<p>
		Master League is a free-to-play game. You predict Premier League scores and earn points for
		how close you get. There is no betting or gambling: you can't stake money, and you can't win
		money. Any prizes in a private league are up to that league's members and nothing to do with
		us.
	</p>
	<p>
		Master League is an independent fan game. It isn't affiliated with, endorsed by or sponsored by
		the Premier League or any football club. Club names and crests belong to their owners.
	</p>

	<h2>Your account</h2>
	<ul>
		<li>You must be at least 13 to create an account.</li>
		<li>Use your real name or a name your mates will recognise, and one account per person.</li>
		<li>Keep your password safe. You're responsible for what happens on your account.</li>
		<li>You can delete your account at any time from Settings in the app, or by emailing us.</li>
	</ul>

	<h2>Playing fair</h2>
	<p>Don't:</p>
	<ul>
		<li>run more than one account, or play on someone else's;</li>
		<li>try to change predictions after a match locks, or tamper with scores or tables;</li>
		<li>attack, overload, scrape or reverse-engineer the service;</li>
		<li>use offensive names or league names, or harass other players.</li>
	</ul>
	<p>
		We may correct scores and tables, remove content, and suspend or close accounts that break
		these rules.
	</p>

	<h2>Scores and results</h2>
	<p>
		Fixtures and results come from a third-party data provider. We work to keep them accurate and
		on time, but results can be late or wrong, and we may recalculate points when a result is
		corrected or a match is postponed. Our tables are final.
	</p>

	<h2>Private leagues and payments</h2>
	<p>
		Running a private league may be a paid feature. Prices, any free trial, and how renewal and
		cancellation work are shown before you pay. Subscriptions renew automatically until you cancel.
		Payments on the website are taken by Stripe; purchases in the app are taken by Apple under the
		App Store's terms. Except where the law requires, payments aren't refundable.
	</p>

	<h2>The service</h2>
	<p>
		We provide Master League as it is, and we may change, pause or stop features at any time. We
		aren't liable for any indirect loss, or for losses caused by outages, data errors or other
		things outside our reasonable control. Nothing in these terms limits rights you have under
		consumer law that can't be excluded, such as the New Zealand Consumer Guarantees Act where it
		applies.
	</p>

	<h2>App Store</h2>
	<p>
		If you use the iPhone app, these terms are between you and Master League, not Apple. Apple
		isn't responsible for the app or its support, but Apple and its subsidiaries may enforce these
		terms as third-party beneficiaries.
	</p>

	<h2>Changes and law</h2>
	<p>
		We may update these terms. If a change matters, we'll update the date above and tell players on
		the site or in the app. These terms are governed by the laws of New Zealand.
	</p>

	<h2>Contact</h2>
	<p>
		Questions: <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.
	</p>
</LegalPage>
