/**
 * Background for the main screens: the welcome screen's own scene (green light beam, mist, grid and
 * grain), so the whole app matches onboarding, in its daytime version in light mode. It only
 * drifts while its screen is the visible one.
 */
import { useIsFocused } from 'expo-router';
import { useUniwind } from 'uniwind';

import { Backdrop, type BackdropTone } from '@/components/shaders/backdrop';

export function AppBackdrop({ tone = 'mint' }: { tone?: BackdropTone }) {
	const focused = useIsFocused();
	const { theme } = useUniwind();
	return <Backdrop live={focused} light={theme === 'light'} tone={tone} />;
}
