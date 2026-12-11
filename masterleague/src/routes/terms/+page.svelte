<script lang="ts">
	import LegalPage, {
		CONTACT_EMAIL,
		OPERATOR,
		OPERATOR_COUNTRY
	} from '$lib/components/legal/LegalPage.svelte';

	const sections = [
		['agreement', 'Agreeing to these terms'],
		['eligibility', 'Who can play'],
		['the-game', 'The game'],
		['your-account', 'Your account'],
		['fair-play', 'Playing fair'],
		['your-content', 'Your content'],
		['our-content', 'Our content and your licence'],
		['results', 'Scores and results'],
		['payments', 'Private leagues and payments'],
		['ending', 'Ending your account'],
		['changes', 'Changes to the service and these terms'],
		['disclaimers', 'Disclaimers'],
		['liability', 'Our liability'],
		['consumer-rights', 'Your consumer rights'],
		['disputes', 'Law and disputes'],
		['apple', 'Apple App Store terms'],
		['google', 'Google Play'],
		['general', 'General'],
		['contact', 'Contact us']
	];
</script>

<LegalPage
	title="Terms of Service"
	description="The rules for playing Master League, on the website and in the app, wherever you are."
>
	<p>
		These terms are an agreement between you and {OPERATOR}, based in {OPERATOR_COUNTRY}
		("Master League", "we", "us"). They cover the website at masterleague.app and the Master League
		apps (together, the "service"). Please read them with our
		<a href="/privacy">Privacy Policy</a>, which explains how we handle your information.
	</p>

	<nav class="toc" aria-label="Contents">
		<strong>Contents</strong>
		<ol>
			{#each sections as [id, label] (id)}
				<li><a href="#{id}">{label}</a></li>
			{/each}
		</ol>
	</nav>

	<h2 id="agreement">1. Agreeing to these terms</h2>
	<p>
		By creating an account or using the service, you agree to these terms. If you don't agree,
		please don't use the service. Nothing in these terms takes away rights you have under consumer
		law that can't be excluded where you live (see section 14).
	</p>

	<h2 id="eligibility">2. Who can play</h2>
	<ul>
		<li>
			You must be at least 13, or older if your country requires it to agree to these terms yourself.
			If you're under the age of adulthood where you live, your parent or guardian must agree to
			these terms for you.
		</li>
		<li>
			You can't use the service if the law where you live forbids it, or if you're barred by
			sanctions or export laws (for example, if you're on a US, UN, EU or UK sanctions list).
		</li>
	</ul>

	<h2 id="the-game">3. The game</h2>
	<p>
		Master League is a free-to-play game of skill. You predict Premier League scores and earn points
		for how close you get. <strong>It isn't betting or gambling:</strong> you can't stake money or
		anything of value, and we don't award cash prizes. If members of a private league arrange
		anything between themselves, that's up to them and the laws where they live, and we're not
		involved.
	</p>
	<p>
		Master League is an independent fan game. It isn't affiliated with, endorsed by or sponsored by
		the Premier League, any football club, or Apple or Google. Club names and crests belong to their
		owners and are used only to identify the teams.
	</p>

	<h2 id="your-account">4. Your account</h2>
	<ul>
		<li>Give accurate details and keep your email address up to date.</li>
		<li>One account per person. Use a name your league will recognise.</li>
		<li>
			Keep your password secret. You're responsible for activity on your account unless it happens
			because of our failure. Tell us straight away if you think someone else has used it.
		</li>
	</ul>

	<h2 id="fair-play">5. Playing fair</h2>
	<p>You agree not to:</p>
	<ul>
		<li>run more than one account, play on someone else's, or sell or transfer your account;</li>
		<li>
			try to change predictions after a match locks, see other players' hidden predictions, or tamper
			with scores or tables;
		</li>
		<li>
			use bots or scripts, scrape the service, overload or attack it, probe it for weaknesses, or
			reverse-engineer it, except where the law lets you;
		</li>
		<li>
			use offensive, misleading or unlawful names or league names, impersonate anyone, or harass,
			threaten or abuse other players;
		</li>
		<li>use the service for anything unlawful, or to help anyone else break these terms.</li>
	</ul>
	<p>
		If you find a security problem, please email us rather than exploit it.
	</p>

	<h2 id="your-content">6. Your content</h2>
	<p>
		You keep ownership of what you add to the service, such as your name, league names and
		predictions. You give us a worldwide, non-exclusive, royalty-free licence to store, display and
		use it to run the service, including showing it to other players as described in the Privacy
		Policy and, for season champions, in the Hall of Fame. This licence ends when you delete your
		account, except for content that's part of other players' or the game's history (such as past
		tables) and backups kept for a short time. You're responsible for making sure what you add
		doesn't break the law or anyone's rights. We may remove content that breaks these terms.
	</p>

	<h2 id="our-content">7. Our content and your licence</h2>
	<p>
		The service, including its software, design, text, graphics and the Master League name and
		logo, belongs to us or our licensors. We give you a personal, non-exclusive, non-transferable,
		revocable licence to use the service for your own non-commercial enjoyment, in line with these
		terms. Don't copy, sell or build on it without our written permission. If you send us
		suggestions, we can use them without owing you anything.
	</p>

	<h2 id="results">8. Scores and results</h2>
	<p>
		Fixtures, kick-off times and results come from a third-party data provider. We work to keep them
		accurate and on time, but they can be late, wrong or changed. We may recalculate points when a
		result is corrected, a match is postponed or abandoned, or we find an error, and we may adjust
		tables to deal with cheating or errors. Our decisions about scoring and tables are final, as far
		as the law allows.
	</p>

	<h2 id="payments">9. Private leagues and payments</h2>
	<ul>
		<li>
			Playing is free. Running a private league may be a paid subscription. Prices, taxes, any free
			trial, and how renewal and cancellation work are shown before you pay.
		</li>
		<li>
			<strong>Subscriptions renew automatically</strong> at the end of each period until you cancel.
			Cancelling stops the next renewal; you keep access until the end of the period you've paid
			for. If you don't cancel before a free trial ends, the subscription starts and you'll be
			charged.
		</li>
		<li>
			<strong>On the website,</strong> payments are taken by Stripe, and you can cancel in your
			league's settings.
		</li>
		<li>
			<strong>In the app,</strong> purchases are made through Apple's App Store or Google Play and
			follow their terms. Manage or cancel them in your App Store or Google Play account settings;
			refunds are handled by Apple or Google under their policies.
		</li>
		<li>
			<strong>Refunds:</strong> except where the law gives you a right to one, payments aren't
			refundable. If you're a consumer in the EU, the UK or another country with a cooling-off
			right, you have 14 days to cancel a new subscription. Because the service starts as soon as
			you subscribe, you ask us to start it straight away and agree that, if you cancel within those
			14 days, you may pay for the time you've used, where the law allows.
		</li>
		<li>
			We may change prices with reasonable advance notice. A change applies from your next renewal,
			and you can cancel before it takes effect.
		</li>
	</ul>

	<h2 id="ending">10. Ending your account</h2>
	<p>
		You can stop playing and delete your account at any time: in the app (Settings, then Delete
		account) or by emailing us. Deleting your account doesn't cancel a subscription bought through
		Apple or Google, so cancel that in your store account too.
	</p>
	<p>
		We may suspend or close your account if you seriously or repeatedly break these terms, if the
		law requires it, or to protect other players or the service. Where it's reasonable, we'll warn
		you first and tell you why. If we close your account without good reason, we'll refund any
		unused part of a subscription you paid us for directly.
	</p>

	<h2 id="changes">11. Changes to the service and these terms</h2>
	<p>
		We're always improving Master League, so features may change, and we may stop offering the
		service. If we stop it entirely, we'll give reasonable notice and refund any unused paid period
		you bought from us directly. We may update these terms. If a change matters, we'll tell you on
		the site or in the app at least 14 days before it takes effect, unless it's needed sooner for
		legal or security reasons. If you keep playing after it takes effect, the new terms apply; if you
		don't agree, you can delete your account.
	</p>

	<h2 id="disclaimers">12. Disclaimers</h2>
	<p>
		We provide the service with reasonable care and skill, but it's a free game run "as is" and "as
		available". As far as the law allows, we don't promise that it will always be available,
		uninterrupted, error-free or accurate, or that it will meet your needs. This doesn't affect
		guarantees you have under consumer law that can't be excluded.
	</p>

	<h2 id="liability">13. Our liability</h2>
	<p>
		As far as the law allows, we're not liable for: losses that weren't reasonably foreseeable;
		indirect or consequential losses; lost profits, revenue, data or goodwill; or losses caused by
		events outside our reasonable control, such as outages, data provider errors or match changes.
		Our total liability to you for all claims relating to the service is limited to the greater of
		the amount you paid us in the 12 months before the claim, or NZ$100 (or the equivalent in your
		currency).
	</p>
	<p>
		Nothing in these terms limits or excludes liability for death or personal injury caused by
		negligence, for fraud or fraudulent misrepresentation, for gross negligence or wilful
		misconduct, or for anything else that can't be limited or excluded by law.
	</p>

	<h2 id="consumer-rights">14. Your consumer rights</h2>
	<p>
		If you use the service as a consumer, you have rights under the law where you live that these
		terms can't override, for example under the EU and UK consumer protection laws, the Australian
		Consumer Law, or the New Zealand Consumer Guarantees Act. Where these terms conflict with those
		rights, those rights win. In Australia, our services come with guarantees that cannot be excluded
		under the Australian Consumer Law. If you're a consumer in the EU or the UK, we're responsible
		for foreseeable loss caused by our breach of these terms or our failure to use reasonable care
		and skill.
	</p>

	<h2 id="disputes">15. Law and disputes</h2>
	<p>
		If you have a problem, please email us first: most things can be sorted out quickly. If not:
	</p>
	<ul>
		<li>
			These terms are governed by the laws of {OPERATOR_COUNTRY}, and its courts can hear any
			dispute.
		</li>
		<li>
			If you're a consumer, you also keep the protection of the mandatory laws of the country where
			you live, and you can bring a claim in your local courts. If you live in the EU, you can also
			use your local consumer dispute resolution body.
		</li>
	</ul>
	<p>
		We don't require arbitration, and we don't ask you to give up taking part in a class action
		where your law allows one.
	</p>

	<h2 id="apple">16. Apple App Store terms</h2>
	<p>If you downloaded the app from Apple's App Store, these extra terms apply:</p>
	<ul>
		<li>
			These terms are between you and us, not Apple. We, not Apple, are solely responsible for the
			app and its content.
		</li>
		<li>
			Your licence to use the app is limited to Apple-branded devices you own or control, as allowed
			by the Usage Rules in Apple's Media Services Terms and Conditions, except that the app may be
			used by other accounts associated with you through Family Sharing or volume purchasing.
		</li>
		<li>
			We, not Apple, are responsible for providing maintenance and support. Apple has no obligation
			to provide any.
		</li>
		<li>
			If the app fails to conform to any applicable warranty, you can notify Apple, and Apple will
			refund the purchase price (if any). To the maximum extent the law allows, Apple has no other
			warranty obligation for the app, and any other claims, losses, liabilities, damages, costs or
			expenses from a failure to conform to a warranty are our responsibility, to the extent these
			terms don't exclude them.
		</li>
		<li>
			We, not Apple, are responsible for addressing any claims by you or a third party about the app
			or your use of it, including product liability claims, claims that the app fails to meet legal
			or regulatory requirements, and claims under consumer protection, privacy or similar laws.
		</li>
		<li>
			If a third party claims the app or your use of it infringes their intellectual property, we,
			not Apple, are responsible for investigating, defending, settling and discharging the claim.
		</li>
		<li>
			You confirm that you're not located in a country subject to a US Government embargo or
			designated as a "terrorist supporting" country, and that you're not on any US Government list
			of prohibited or restricted parties.
		</li>
		<li>
			You must follow any third-party terms that apply when using the app, such as your mobile
			carrier's terms.
		</li>
		<li>
			Apple and its subsidiaries are third-party beneficiaries of these terms, and once you accept
			them, Apple can enforce them against you as a third-party beneficiary.
		</li>
		<li>
			Questions, complaints or claims about the app go to us at
			<a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.
		</li>
	</ul>

	<h2 id="google">17. Google Play</h2>
	<p>
		If you downloaded the app from Google Play, Google Play's terms of service also apply to your
		download and any purchases. These terms are between you and us, not Google.
	</p>

	<h2 id="general">18. General</h2>
	<ul>
		<li>
			These terms, the Privacy Policy and any terms shown when you buy something are the whole
			agreement between you and us about the service.
		</li>
		<li>
			If a court finds part of these terms unenforceable, the rest still applies, and that part
			applies as far as the law allows.
		</li>
		<li>If we don't enforce a term straight away, we can still enforce it later.</li>
		<li>
			You can't transfer your rights under these terms. We may transfer ours to someone who takes
			over the service, and we'll tell you if we do; it won't reduce your rights.
		</li>
		<li>
			These terms are written in English. If we provide a translation and it conflicts with the
			English, the English version applies, unless your local law says otherwise.
		</li>
	</ul>

	<h2 id="contact">19. Contact us</h2>
	<p>
		{OPERATOR}, {OPERATOR_COUNTRY}.<br />
		Email: <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.
	</p>
</LegalPage>
