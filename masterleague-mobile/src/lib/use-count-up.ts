import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

/**
 * Counts a figure up from zero on mount (and eases between later values), Opal-style. Ease-out
 * quint over ~700ms so it settles calmly instead of ticking linearly. Reduce Motion: no count.
 */
export function useCountUp(target: number, duration = 700) {
	const reduceMotion = useReducedMotion();
	const [shown, setShown] = useState(0);
	const current = useRef(0);

	useEffect(() => {
		if (reduceMotion) return;
		const from = current.current;
		const start = performance.now();
		let frame = 0;
		const step = (now: number) => {
			const t = Math.min(1, (now - start) / duration);
			const next = Math.round(from + (target - from) * (1 - Math.pow(1 - t, 5)));
			current.current = next;
			setShown(next);
			if (t < 1) frame = requestAnimationFrame(step);
		};
		frame = requestAnimationFrame(step);
		return () => cancelAnimationFrame(frame);
	}, [target, duration, reduceMotion]);

	return reduceMotion ? target : shown;
}
