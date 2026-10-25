<script lang="ts">
	import '../app.css';
	import Navbar from '$lib/components/Navbar.svelte';
	import BottomNav from '$lib/components/BottomNav.svelte';
	import { page } from '$app/state';
	import { MetaTags, deepMerge } from 'svelte-meta-tags';
	import { Toaster } from 'svelte-sonner';
	import { onMount } from 'svelte';
	import { TIME_ZONE_COOKIE, getBrowserTimeZone } from '$lib/utils/datetime';

	// Component props
	let { children, data } = $props();

	let metaTags = $derived(deepMerge(data.baseMetaTags, page.data.pageMetaTags));
	let isHomePage = $derived(page.url.pathname === '/');
	let isStudio = $derived(page.url.pathname.startsWith('/studio'));

	// Tell the server the viewer's time zone so dates are server-rendered in local time
	onMount(() => {
		const timeZone = getBrowserTimeZone();
		if (timeZone !== data.timeZone) {
			document.cookie = `${TIME_ZONE_COOKIE}=${encodeURIComponent(timeZone)}; path=/; max-age=31536000; samesite=lax`;
		}
	});
</script>

<MetaTags {...metaTags} />
<Toaster />
<Navbar />
<main class="min-h-screen" class:sm:py-26={!isStudio} class:py-20={!isStudio} style="view-transition-name: bottom-nav-content;">
	{@render children()}
</main>
<BottomNav />
