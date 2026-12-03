/**
 * Rises an element into place the first time it scrolls into view. Elements already on screen
 * when the page loads are left alone, and nothing is hidden unless this script runs, so content
 * never stays invisible. `delay` staggers the parts of a section (ms).
 */
export function reveal(node: HTMLElement, delay = 0) {
	if (typeof IntersectionObserver === 'undefined') return;
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	if (node.getBoundingClientRect().top < window.innerHeight * 0.92) return;

	node.style.setProperty('--reveal-delay', `${delay}ms`);
	node.dataset.reveal = 'pending';

	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) {
					node.dataset.reveal = 'shown';
					observer.disconnect();
				}
			}
		},
		{ rootMargin: '0px 0px -8% 0px' }
	);
	observer.observe(node);

	return {
		destroy() {
			observer.disconnect();
		}
	};
}
