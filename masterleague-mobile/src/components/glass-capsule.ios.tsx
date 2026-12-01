/** A real SwiftUI Liquid Glass capsule (Expo UI `glassEffect`) to sit behind React Native content. */
import { Host } from '@expo/ui';
import { Rectangle } from '@expo/ui/swift-ui';
import { foregroundStyle, frame, glassEffect } from '@expo/ui/swift-ui/modifiers';
import { StyleSheet } from 'react-native';

type Props = { tint?: string; scheme?: 'light' | 'dark' };

export function GlassCapsule({ tint, scheme = 'dark' }: Props) {
	return (
		<Host style={StyleSheet.absoluteFill} colorScheme={scheme} pointerEvents="none">
			<Rectangle
				modifiers={[
					foregroundStyle('#00000000'),
					frame({ maxWidth: Infinity, maxHeight: Infinity }),
					glassEffect({ glass: { variant: 'regular', ...(tint ? { tint } : {}) }, shape: 'capsule' }),
				]}
			/>
		</Host>
	);
}
