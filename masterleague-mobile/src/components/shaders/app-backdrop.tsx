/**
 * Background for the main screens: the welcome screen's own scene (green light beam, mist, grid and
 * grain), so the whole app matches onboarding. It only drifts while its screen is the visible one.
 */
import { useIsFocused } from 'expo-router';

import { Backdrop } from '@/components/shaders/backdrop';

export function AppBackdrop() {
	const focused = useIsFocused();
	return <Backdrop live={focused} />;
}
