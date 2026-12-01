/** Android/web stand-in for the SwiftUI glass capsule: a translucent frosted pill. */
import { StyleSheet, View } from 'react-native';

type Props = { tint?: string; scheme?: 'light' | 'dark' };

export function GlassCapsule({ tint, scheme = 'dark' }: Props) {
	return (
		<View
			pointerEvents="none"
			style={[StyleSheet.absoluteFill, { borderRadius: 999, backgroundColor: tint ?? (scheme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.05)') }]}
		/>
	);
}
