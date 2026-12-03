/**
 * The app's card surface: real iOS Liquid Glass (iOS 26+), or the system frosted blur where that isn't
 * available. Fills its parent; light or dark follows the app theme. Cards add their own thin rim
 * (GLASS_RIM) so the edge reads on the flat background.
 */
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { StyleSheet } from 'react-native';
import { useUniwind } from 'uniwind';

/** The light catching a glass card's edge, per theme. */
export const GLASS_RIM = { light: 'rgba(255,255,255,0.9)', dark: 'rgba(255,255,255,0.22)' } as const;

/** `scheme` pins the material (e.g. dark glass behind white type on a light page); it follows the app theme otherwise. */
export function Glass({ radius = 0, scheme: pinned }: { radius?: number; scheme?: 'light' | 'dark' }) {
	const { theme } = useUniwind();
	const scheme = pinned ?? (theme === 'light' ? 'light' : 'dark');
	const style = [StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' as const }];
	return isLiquidGlassAvailable() ? (
		<GlassView style={style} glassEffectStyle="regular" colorScheme={scheme} pointerEvents="none" />
	) : (
		<BlurView style={style} intensity={40} tint={scheme === 'light' ? 'systemMaterialLight' : 'systemMaterialDark'} pointerEvents="none" />
	);
}
