<script lang="ts">
	/**
	 * A solid crown, the same weight as the title numbers on the other cards: three points with a
	 * ball on each, a band underneath, and a thin highlight along the band like a struck coin.
	 */
	let { size, ink, shine }: { size: string; ink: string; shine: string } = $props();
</script>

<svg
	width={size}
	style="height: calc({size} * 0.82)"
	viewBox="0 0 24 19.7"
	aria-hidden="true"
	xmlns="http://www.w3.org/2000/svg"
>
	<path
		d="M2.6 6.2 L7.6 10.6 L12 3.4 L16.4 10.6 L21.4 6.2 L19.7 15.2 L4.3 15.2 Z"
		fill={ink}
		stroke={ink}
		stroke-width="0.8"
		stroke-linejoin="round"
	/>
	<circle cx="2.4" cy="5.1" r="1.75" fill={ink} />
	<circle cx="12" cy="2.1" r="1.95" fill={ink} />
	<circle cx="21.6" cy="5.1" r="1.75" fill={ink} />
	<rect x="4.1" y="16.4" width="15.8" height="3.1" rx="1" fill={ink} />
	<rect x="5.6" y="17.5" width="12.8" height="0.7" rx="0.35" fill={shine} opacity="0.55" />
</svg>
