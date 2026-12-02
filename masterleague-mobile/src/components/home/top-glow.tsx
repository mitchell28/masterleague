import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import { useUniwind } from 'uniwind';

import { brand } from '@/lib/theme';

/** Opal-style haze at the top of every screen: dark green into black (dark), pale mint into grey (light). */
export function TopGlow({ height = 460 }: { height?: number }) {
	const { theme } = useUniwind();
	const colors: [string, string, string] =
		theme === 'light' ? ['#D8F5E8', '#EAF5F0', `${brand.light}00`] : ['#0F2E26', '#0A1A17', `${brand.ink}00`];
	return <LinearGradient pointerEvents="none" colors={colors} locations={[0, 0.45, 1]} style={[StyleSheet.absoluteFill, { height }]} />;
}
