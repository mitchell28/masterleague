/**
 * Native SwiftUI buttons (Expo UI): Liquid Glass capsules with San Francisco labels, like iOS
 * system onboarding. Follows the app theme unless a scheme is passed for a fixed-colour surface.
 */
import { Host } from '@expo/ui';
import { Button, HStack, Image, RNHostView, Text } from '@expo/ui/swift-ui';
import {
	buttonBorderShape,
	buttonStyle,
	controlSize,
	disabled as disabledModifier,
	font,
	foregroundStyle,
	frame,
	labelStyle,
	opacity,
	tint,
} from '@expo/ui/swift-ui/modifiers';
import { useUniwind } from 'uniwind';

import { haptics } from '@/lib/haptics';
import { brand } from '@/lib/theme';

import type { NativeButtonProps, NativeIconButtonProps } from './native-button.types';

export type { NativeButtonProps, NativeIconButtonProps };

function useScheme(scheme?: 'light' | 'dark') {
	const { theme } = useUniwind();
	return scheme ?? (theme === 'light' ? 'light' : 'dark');
}

export function NativeButton({
	label,
	onPress,
	variant = 'primary',
	systemImage,
	systemImageSize = 17,
	icon,
	disabled = false,
	scheme,
}: NativeButtonProps) {
	const s = useScheme(scheme);
	const onDark = s === 'dark';
	const main = variant === 'primary' || variant === 'contrast';
	const prominent = main || variant === 'accent';
	const fill = variant === 'accent' ? brand.mint : onDark ? '#FFFFFF' : '#0B0B0D';
	const enabledInk = variant === 'accent' ? brand.mintInk : main ? (onDark ? '#0B0B0D' : '#FFFFFF') : onDark ? brand.text : '#0B0B0D';
	// Disabled, SwiftUI greys the capsule's fill but keeps our label colour, so dark ink on that grey
	// reads as black on the dark scene. A disabled label takes the scheme's own text colour instead.
	const ink = disabled && prominent ? (onDark ? '#FFFFFF' : '#0B0B0D') : enabledInk;

	return (
		<Host matchContents={{ vertical: true }} colorScheme={s} style={{ alignSelf: 'stretch' }}>
			<Button
				onPress={() => {
					if (prominent) haptics.press();
					else haptics.tap();
					onPress();
				}}
				modifiers={[
					buttonStyle(prominent ? 'glassProminent' : variant === 'secondary' ? 'glass' : 'borderless'),
					buttonBorderShape('capsule'),
					controlSize('extraLarge'),
					...(prominent ? [tint(fill)] : []),
					disabledModifier(disabled),
				]}
			>
				{/* The label sets its own colour, which overrides SwiftUI's disabled dimming, so dim it here. */}
				<HStack spacing={8} modifiers={[frame({ maxWidth: Infinity }), opacity(disabled ? 0.4 : 1)]}>
					{systemImage ? <Image systemName={systemImage} size={systemImageSize} color={ink} /> : null}
					{icon ? <RNHostView matchContents>{icon}</RNHostView> : null}
					<Text modifiers={[font({ size: 17, weight: 'semibold' }), foregroundStyle(ink)]}>{label}</Text>
				</HStack>
			</Button>
		</Host>
	);
}

export function NativeIconButton({ systemImage, accessibilityLabel, onPress, scheme }: NativeIconButtonProps) {
	const s = useScheme(scheme);
	return (
		<Host matchContents colorScheme={s}>
			<Button
				label={accessibilityLabel}
				systemImage={systemImage}
				onPress={() => {
					haptics.tap();
					onPress();
				}}
				modifiers={[
					buttonStyle('glass'),
					buttonBorderShape('circle'),
					controlSize('large'),
					labelStyle('iconOnly'),
					tint(s === 'dark' ? brand.text : '#0B0B0D'),
				]}
			/>
		</Host>
	);
}
