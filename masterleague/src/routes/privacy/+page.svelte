<script lang="ts">
	import LegalPage, {
		CONTACT_EMAIL,
		OPERATOR,
		OPERATOR_COUNTRY
	} from '$lib/components/legal/LegalPage.svelte';

	const sections = [
		['who-we-are', 'Who we are'],
		['summary', 'The short version'],
		['what-we-collect', 'What we collect'],
		['how-we-use-it', 'How we use it, and our legal bases'],
		['emails', 'Emails and notifications'],
		['who-sees-it', 'Who can see your information'],
		['service-providers', 'Who we share it with'],
		['transfers', 'International transfers'],
		['retention', 'How long we keep it'],
		['your-rights', 'Your rights'],
		['regional', 'Extra information for your region'],
		['children', 'Children'],
		['security', 'Security'],
		['cookies', 'Cookies and storage on your device'],
		['changes', 'Changes to this policy'],
		['contact', 'Contact us']
	];
</script>

<LegalPage
	title="Privacy Policy"
	description="What Master League collects when you play, why, who helps us run it, and your privacy rights wherever you live."
>
	<p>
		Master League is a free Premier League score prediction game, on the website at
		masterleague.app and in the Master League app for iPhone and Android ("Master League", "we",
		"us"). This policy explains what personal information we collect, why, who we share it with,
		and the rights you have, wherever in the world you play.
	</p>

	<nav class="toc" aria-label="Contents">
		<strong>Contents</strong>
		<ol>
			{#each sections as [id, label] (id)}
				<li><a href="#{id}">{label}</a></li>
			{/each}
		</ol>
	</nav>

	<h2 id="who-we-are">1. Who we are</h2>
	<p>
		Master League is run by {OPERATOR}, based in {OPERATOR_COUNTRY}. We are the "controller" (or
		"business", or "agency", depending on your local law) responsible for your personal
		information. You can reach us about anything in this policy at
		<a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.
	</p>

	<h2 id="summary">2. The short version</h2>
	<ul>
		<li>We collect only what we need to run the game: your name, email, password, predictions and leagues.</li>
		<li>We don't sell your personal information, and we don't share it for advertising.</li>
		<li>We don't show ads, and we don't use third-party analytics or tracking.</li>
		<li>Other players see your name, points, position and, once a match has kicked off, your prediction for it.</li>
		<li>You can delete your account at any time in the app (Settings, then Delete account) or by emailing us.</li>
	</ul>

	<h2 id="what-we-collect">3. What we collect</h2>
	<h3>Information you give us</h3>
	<ul>
		<li>
			<strong>Account details:</strong> your first and last name, email address and password. We store
			the password only as a one-way hash, so we can never read it.
		</li>
		<li>
			<strong>Predictions and leagues:</strong> the scores you predict, the leagues you join or run,
			and league names you choose.
		</li>
		<li>
			<strong>Invites:</strong> the email address of anyone you invite to a league.
		</li>
		<li>
			<strong>Messages:</strong> what you send us if you email us.
		</li>
	</ul>
	<h3>Information created as you play</h3>
	<ul>
		<li>Your points, positions, correct scores and history in each league and season.</li>
		<li>Whether you've verified your email, and when your account was created and updated.</li>
	</ul>
	<h3>Information collected automatically</h3>
	<ul>
		<li>
			<strong>Sign-in records:</strong> for each signed-in session, the IP address and the device or
			browser type (user agent), and when the session expires.
		</li>
		<li>
			<strong>Security records:</strong> counts of requests per IP address, kept briefly to stop
			password guessing and abuse.
		</li>
		<li>
			<strong>Server logs:</strong> our hosting provider records standard request logs (IP address,
			page requested, time, browser type) to run and protect the service.
		</li>
	</ul>
	<h3>Information from others</h3>
	<ul>
		<li>If a friend invites you to a league, they give us your email address.</li>
		<li>
			If you pay for a league on the website, Stripe tells us whether the payment and subscription
			are active. We never receive your full card number.
		</li>
	</ul>
	<p>
		We don't collect precise location, contacts, photos, health, financial account or other
		sensitive information, and we don't use your information for automated decisions that have
		legal or similarly significant effects on you. Scoring predictions is automatic, but it only
		decides game points.
	</p>

	<h2 id="how-we-use-it">4. How we use it, and our legal bases</h2>
	<p>
		Some laws, such as the GDPR in Europe and the UK, require a "legal basis" for each use. Here is
		each use and its basis:
	</p>
	<ul>
		<li>
			<strong>Running your account and the game</strong> (signing you in, saving and scoring
			predictions, league tables, invites you ask us to send, payments): necessary to provide the
			service you signed up for (performance of a contract).
		</li>
		<li>
			<strong>Service emails</strong> (verification codes, password resets, invites, and the
			messages described in section 5): performance of a contract, and our legitimate interest in
			helping you play.
		</li>
		<li>
			<strong>Deadline reminder notifications in the app:</strong> your consent, which you give or
			refuse in your phone's permission prompt and can withdraw at any time.
		</li>
		<li>
			<strong>Keeping the game secure and fair</strong> (preventing abuse, cheating and password
			guessing, fixing errors): our legitimate interest in a safe, fair game.
		</li>
		<li>
			<strong>Complying with the law</strong> and responding to lawful requests: legal obligation.
		</li>
		<li>
			<strong>Showing past champions in the Hall of Fame:</strong> our legitimate interest in
			keeping the game's history. You can object at any time (see section 10).
		</li>
	</ul>
	<p>
		Where we rely on legitimate interests, we've balanced them against your rights, and you can
		object. We don't use your information for advertising, profiling or marketing, and we don't use
		it to train AI models.
	</p>

	<h2 id="emails">5. Emails and notifications</h2>
	<p>
		We send emails that are part of the service: verification codes, password resets, league
		invites, and reminders when a gameweek is about to lock and you haven't made
		your predictions. We don't send marketing emails. To stop deadline reminder emails, email us and
		we'll turn them off. Deadline reminders in the app are scheduled on your phone and you can turn
		them off in your phone's settings; we don't receive a push token or device identifier.
	</p>

	<h2 id="who-sees-it">6. Who can see your information</h2>
	<ul>
		<li>
			<strong>Other players:</strong> signed-in players can see your name, points, positions and
			past results in the leagues you share, and the prediction you made for a match once it has
			kicked off. Your predictions for matches that haven't started stay hidden. Other players
			don't see your email address.
		</li>
		<li>
			<strong>League members:</strong> members of a league can see who else is in it. The owner and
			admins of a private league can also see its members' email addresses, so they can manage
			invites. Nobody can see the email addresses of players in the main Master League except our
			own administrators.
		</li>
		<li>
			<strong>The public:</strong> if you finish on the podium of the main Master League in a
			season, your name may appear on our public Hall of Fame and home page.
		</li>
	</ul>

	<h2 id="service-providers">7. Who we share it with</h2>
	<p>
		We share personal information only with service providers that help us run Master League, and
		only so they can provide their service to us under contracts that protect it:
	</p>
	<ul>
		<li><strong>Vercel</strong>: website and app server hosting.</li>
		<li><strong>Supabase</strong>: our database.</li>
		<li><strong>Cloudflare</strong>: sending emails.</li>
		<li><strong>Stripe</strong>: payments for paid leagues on the website.</li>
		<li><strong>Trigger.dev</strong>: scheduled background jobs, such as scoring and reminders.</li>
		<li>
			<strong>Sanity</strong>: our blog and its images. When you view them, Sanity's content
			network receives your IP address, as any website would.
		</li>
		<li>
			<strong>Apple and Google</strong>: if you use the app, their app stores deliver it to you,
			under their own privacy policies.
		</li>
	</ul>
	<p>
		Match fixtures and results come from football-data.org; we send them nothing about you. We may
		also disclose information if the law requires it, to protect the rights, safety or property of
		our players or others, or to a successor if Master League is ever transferred, in which case
		this policy keeps applying to your information.
	</p>
	<p>
		<strong>We don't sell personal information or "share" it for cross-context behavioural
		advertising</strong>, as those terms are defined in US state privacy laws, and we haven't done so
		in the last 12 months.
	</p>

	<h2 id="transfers">8. International transfers</h2>
	<p>
		We're based in {OPERATOR_COUNTRY}, and our service providers store and process data in other
		countries, including the United States and the European Union. When information about you leaves
		your country, we make sure it stays protected: by using providers in countries with an adequacy
		decision (the European Commission recognises New Zealand as adequate), the European Commission's
		Standard Contractual Clauses and the UK Addendum, the EU-US Data Privacy Framework where a
		provider is certified, or other safeguards your law allows. Email us for a copy of the relevant
		safeguards.
	</p>

	<h2 id="retention">9. How long we keep it</h2>
	<ul>
		<li>
			<strong>Your account, predictions and league history:</strong> for as long as you have an
			account, so past seasons stay accurate.
		</li>
		<li>
			<strong>When you delete your account:</strong> we delete your account, predictions, league
			table rows, sessions and invites straight away. Leagues that only you were in are deleted too;
			a league you ran with others is handed to another member.
		</li>
		<li>
			<strong>Backups:</strong> nightly backup copies of game data (predictions, tables and league
			memberships, linked to an internal account number but not your name or email) are kept for up
			to 90 days, then deleted.
		</li>
		<li>
			<strong>Sign-in sessions</strong> end when you sign out or they expire.
			<strong>Security records</strong> are kept for minutes to days.
			<strong>Server logs</strong> are kept for up to 30 days.
		</li>
		<li>
			<strong>Hall of Fame:</strong> the names of past season champions are kept as part of the
			game's history, even after an account is deleted, unless you ask us to remove yours.
		</li>
		<li>
			We keep anything else only as long as the law requires (for example, payment records for tax).
		</li>
	</ul>

	<h2 id="your-rights">10. Your rights</h2>
	<p>
		Wherever you live, you can ask us to:
	</p>
	<ul>
		<li><strong>access</strong> your personal information and get a copy, in a portable format;</li>
		<li><strong>correct</strong> anything that's wrong;</li>
		<li><strong>delete</strong> your account and information (in the app, or by email);</li>
		<li><strong>object to</strong> or <strong>restrict</strong> how we use it;</li>
		<li><strong>withdraw consent</strong> where we rely on it, such as app notifications.</li>
	</ul>
	<p>
		Email <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a> from the address on your account.
		We may ask you to confirm your identity before acting. We'll respond within one month (or
		sooner if your local law requires), and tell you if we need longer, as some laws allow. You can
		use an authorised agent where your law allows; we'll ask for proof that they act for you. We
		won't charge you, or treat you any differently, for using your rights. If we refuse a request,
		we'll explain why and how to appeal or complain.
	</p>

	<h2 id="regional">11. Extra information for your region</h2>

	<h3 id="eea-uk">European Economic Area, United Kingdom and Switzerland</h3>
	<p>
		Under the GDPR, the UK GDPR and the Swiss data protection law, you have the rights in section 10,
		including the right to data portability and to object to processing based on legitimate
		interests. Our legal bases are in section 4. You can complain to your local data protection
		authority, for example where you live or work, or the UK's Information Commissioner's Office.
		We'd appreciate the chance to sort it out first.
	</p>

	<h3 id="us">United States</h3>
	<p>
		This section is our notice at collection and privacy policy under the California Consumer
		Privacy Act (as amended by the CPRA) and the privacy laws of other states, such as Colorado,
		Connecticut, Virginia, Texas and Oregon. In the last 12 months we have collected these
		categories of personal information, from the sources and for the purposes in sections 3 and 4:
	</p>
	<ul>
		<li><strong>Identifiers:</strong> name, email address, IP address, account ID.</li>
		<li><strong>Customer records:</strong> name and email; payment status (cards are handled by Stripe).</li>
		<li><strong>Internet or network activity:</strong> sign-in sessions, browser type, server logs.</li>
		<li><strong>Inferences:</strong> none. We don't build profiles.</li>
		<li>
			<strong>Sensitive personal information:</strong> your account log-in (email and password),
			used only to sign you in, never to infer anything about you.
		</li>
	</ul>
	<p>
		We disclose these categories only to the service providers in section 7, for business purposes.
		We don't sell or share personal information, including that of anyone under 16, and we honour
		Global Privacy Control signals (we have nothing to opt you out of). You have the rights to know,
		access, correct and delete your information, and not to be discriminated against for using
		them. Where your state gives a right to appeal our decision on your request, email us with
		"Appeal" in the subject; if we deny your appeal, you can contact your state Attorney General.
		Retention is described in section 9. California residents may also ask about disclosures for
		direct marketing ("Shine the Light"); we make none.
	</p>

	<h3 id="canada">Canada</h3>
	<p>
		Under PIPEDA and provincial laws, including Quebec's Law 25, you can access and correct your
		information and withdraw consent. Our privacy contact is
		<a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>. You can complain to the Office of the
		Privacy Commissioner of Canada or your provincial commissioner.
	</p>

	<h3 id="australia-nz">Australia and New Zealand</h3>
	<p>
		We handle your information in line with the Australian Privacy Principles and the New Zealand
		Privacy Act 2020. You can access and correct it, and complain to the Office of the Australian
		Information Commissioner or the New Zealand Office of the Privacy Commissioner.
	</p>

	<h3 id="brazil">Brazil</h3>
	<p>
		Under the LGPD, you can confirm whether we process your data, access, correct, anonymise, port
		or delete it, learn who we share it with, and withdraw consent. You can complain to the ANPD.
	</p>

	<h3 id="elsewhere">Everywhere else</h3>
	<p>
		If you live in another country, such as Japan, South Korea, India, Singapore or South Africa,
		you have the rights in section 10 and any further rights your local law gives you. Email us and
		we'll help, and you can complain to your local data protection authority.
	</p>

	<h2 id="children">12. Children</h2>
	<p>
		You must be at least 13 to use Master League, or older if your country requires it to agree to
		this kind of service yourself (for example, 16 in some European countries), unless your parent
		or guardian agrees. We don't knowingly collect information from children under 13 (or under the
		age that applies to you) without that consent. If you think a child has given us information,
		email us and we'll delete it.
	</p>

	<h2 id="security">13. Security</h2>
	<p>
		We protect your information with encryption in transit (HTTPS), hashed passwords, access
		controls, and providers who meet recognised security standards. No service is perfectly secure,
		so please use a strong password you don't use elsewhere. If a breach puts your information at
		risk, we'll tell you and the regulators as the law requires.
	</p>

	<h2 id="cookies">14. Cookies and storage on your device</h2>
	<p>We use only what the service needs. We don't use advertising or analytics cookies.</p>
	<ul>
		<li><strong>Sign-in cookies</strong> keep you signed in on the website.</li>
		<li>
			<strong>A time zone cookie</strong> shows kick-off times in your local time. It lasts a year.
		</li>
		<li>
			<strong>Browser storage</strong> keeps predictions you haven't saved yet and remembers notices
			you've dismissed.
		</li>
		<li>
			<strong>In the app,</strong> your phone stores your sign-in, your club, rivals, theme, reminder
			choices, and predictions waiting to be sent.
		</li>
	</ul>
	<p>
		Because these are strictly necessary or remember choices you make, we don't ask for cookie
		consent. Clearing your browser's cookies and storage, or deleting the app, removes them.
	</p>

	<h2 id="changes">15. Changes to this policy</h2>
	<p>
		If we change this policy in a way that matters, we'll update the date at the top and tell
		players on the site or in the app before the change takes effect. Where the law requires your
		consent to a change, we'll ask for it.
	</p>

	<h2 id="contact">16. Contact us</h2>
	<p>
		{OPERATOR}, {OPERATOR_COUNTRY}.<br />
		Email: <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.
	</p>
	<p>
		See also our <a href="/terms">Terms of Service</a>.
	</p>
</LegalPage>
