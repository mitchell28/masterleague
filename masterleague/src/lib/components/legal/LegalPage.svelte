<script lang="ts" module>
	/**
	 * Who runs Master League. Privacy law (GDPR Art. 13, CCPA and others) requires the real legal
	 * name of the person or company responsible: set OPERATOR to that, e.g. "Jane Smith, trading as
	 * Master League" or "Master League Limited".
	 */
	export const OPERATOR = 'Master League';
	/** Where the operator is based, for the "who we are" and governing-law sections. */
	export const OPERATOR_COUNTRY = 'New Zealand';
	/** Where privacy requests and questions go. Shown on both legal pages. */
	export const CONTACT_EMAIL = 'hello@masterleague.app';
	/** When either page last changed in substance. Update with the text. */
	export const LEGAL_UPDATED = '11 December 2026';
</script>

<script lang="ts">
	/** The Privacy Policy and Terms of Service pages: the public pages' navy look, with readable prose. */
	import '$lib/styles/app-look.css';
	import type { Snippet } from 'svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';

	let { title, description, children }: { title: string; description: string; children: Snippet } =
		$props();
</script>

<svelte:head>
	<title>{title} | Master League</title>
	<meta name="description" content={description} />
</svelte:head>

<div class="ml legal">
	<section class="band">
		<article class="ml-frame legal-body">
			<p class="ml-mint eyebrow">Master League</p>
			<h1>{title}</h1>
			<p class="ml-soft updated">Last updated {LEGAL_UPDATED}</p>
			{@render children()}
		</article>
	</section>
	<SiteFooter />
</div>

<style>
	.legal-body {
		max-width: 760px;
	}

	.eyebrow {
		font-size: 14px;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	h1 {
		margin-top: 12px;
		font-size: clamp(40px, 6vw, 64px);
	}

	.updated {
		margin-top: 16px;
		font-size: 15px;
	}

	.legal-body :global(h2) {
		margin-top: 48px;
		font-size: 24px;
		line-height: 1.15;
	}

	.legal-body :global(p),
	.legal-body :global(ul) {
		margin-top: 16px;
		color: var(--ml-soft);
	}

	.legal-body :global(ul) {
		padding-left: 1.25em;
		list-style: disc;
	}

	.legal-body :global(li + li) {
		margin-top: 8px;
	}

	.legal-body :global(h3) {
		margin-top: 32px;
		font-size: 18px;
		line-height: 1.2;
		text-transform: none;
		letter-spacing: 0;
	}

	.legal-body :global(h2[id]),
	.legal-body :global(h3[id]) {
		scroll-margin-top: 96px;
	}

	.legal-body :global(.toc) {
		margin-top: 32px;
		padding: 20px 24px;
		border-radius: 16px;
		background: var(--ml-glass);
	}

	.legal-body :global(.toc ol) {
		margin-top: 8px;
		padding-left: 1.25em;
		list-style: decimal;
		color: var(--ml-soft);
	}

	.legal-body :global(.toc li + li) {
		margin-top: 4px;
	}

	.legal-body :global(strong) {
		color: var(--ml-text);
	}

	.legal-body :global(a) {
		color: var(--ml-mint);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
