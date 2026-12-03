/**
 * Text field with a Revolut-style floating label, for the dark welcome/sign-in scene, on a native
 * SwiftUI Liquid Glass capsule at the same 50pt height as the buttons.
 * The label sits inside the glass like a placeholder; on focus (or once there's text) it eases
 * up to the top edge and shrinks, and the typed text sits beneath it. Calm 200ms ease, no bounce.
 * Tapping anywhere on the box focuses the input. Password fields get a show/hide toggle. An optional
 * `placeholder` shows only while focused and empty (a hint, e.g. "At least 8 characters").
 *
 * Accessibility (audited against the welcome backdrop's darkest and lightest areas, WCAG 2.2 AA):
 * - Label/hint white 70% ≥ 5.1:1, floated label 80%, typed text white; the field is identified by
 *   its native glass capsule (same as the buttons); focus ring mint ≥ 6.5:1; error #FF8A8A ≥ 4.6:1.
 * - VoiceOver reads one label (the visual floating label is hidden from accessibility); an error is
 *   part of the field's label and is announced when it appears.
 * - Show/hide password has a 44pt touch target and a clear label.
 * - Text scales with Dynamic Type up to 1.3× so it never overflows the box.
 * - Reduce Motion: the label moves without animating.
 *
 * iOS autofill (Keychain, Face ID) swaps in its own text and drops the field's colour, so the
 * password dots came out black on the dark glass. Text that arrives in one go (autofill, paste) flips
 * the colour between two whites that look the same, which makes React Native apply it to the whole
 * field again.
 */
import { Eye, EyeOff } from 'lucide-react-native';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Pressable, TextInput, View, type TextInputProps } from 'react-native';
import Animated, {
	interpolate,
	interpolateColor,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated';

import { GlassCapsule } from '@/components/glass-capsule';
import { Text } from '@/components/ui/text';
import { EASE } from '@/lib/motion';
import { brand } from '@/lib/theme';

type InputRef = ComponentRef<typeof TextInput>;
type Props = TextInputProps & { label: string; error?: string; password?: boolean };

/** Matches the native SwiftUI extra-large capsule buttons (measured at 50pt). */
const HEIGHT = 50;
const LABEL_SIZE = 18;
const FLOAT_SCALE = 12 / 18;
const MAX_SCALE = 1.3;

export const GlassField = forwardRef<InputRef, Props>(function GlassField(
	{ label, error, password = false, placeholder, value, ...input },
	ref
) {
	const inputRef = useRef<InputRef>(null);
	useImperativeHandle(ref, () => inputRef.current as InputRef);
	const reduceMotion = useReducedMotion();

	const [focused, setFocused] = useState(false);
	const [hidden, setHidden] = useState(password);
	const active = focused || Boolean(value && value.length > 0);

	const [seen, setSeen] = useState(value ?? '');
	const [repaint, setRepaint] = useState(false);
	if ((value ?? '') !== seen) {
		if ((value ?? '').length - seen.length > 1) setRepaint((r) => !r);
		setSeen(value ?? '');
	}

	const float = useSharedValue(active ? 1 : 0);
	useEffect(() => {
		const target = active ? 1 : 0;
		float.set(reduceMotion ? target : withTiming(target, { duration: 200, easing: EASE }));
	}, [active, float, reduceMotion]);

	// Announce new errors so VoiceOver users hear them without hunting for the text.
	useEffect(() => {
		if (error) AccessibilityInfo.announceForAccessibility(`${label}: ${error}`);
	}, [error, label]);

	const labelStyle = useAnimatedStyle(() => ({
		transform: [
			{ translateY: interpolate(float.value, [0, 1], [0, -10]) },
			{ scale: interpolate(float.value, [0, 1], [1, FLOAT_SCALE]) },
		],
		color: interpolateColor(float.value, [0, 1], ['rgba(255,255,255,0.70)', 'rgba(255,255,255,0.80)']),
	}));

	// No outline at rest (the glass defines the field); a thin ring shows focus or an error.
	const ringColor = error ? '#FF6B6B' : focused ? brand.mint : 'transparent';

	return (
		<View className="gap-1.5">
			<Pressable
				accessible={false}
				onPress={() => inputRef.current?.focus()}
				style={{
					height: HEIGHT,
					borderRadius: HEIGHT / 2,
					borderWidth: 1.5,
					borderColor: ringColor,
					paddingLeft: 20,
					paddingRight: password ? 4 : 20,
					flexDirection: 'row',
					alignItems: 'center',
				}}
			>
				{/* Native Liquid Glass capsule behind the input, the same material as the buttons. */}
				<GlassCapsule tint={focused ? '#31FF9A1F' : undefined} />
				<View style={{ flex: 1, height: HEIGHT, justifyContent: 'center' }}>
					<Animated.Text
						pointerEvents="none"
						numberOfLines={1}
						maxFontSizeMultiplier={MAX_SCALE}
						accessibilityElementsHidden
						importantForAccessibility="no-hide-descendants"
						style={[{ position: 'absolute', left: 0, right: 0, fontFamily: 'System', fontSize: LABEL_SIZE, transformOrigin: 'left center' }, labelStyle]}
					>
						{label}
					</Animated.Text>
					<TextInput
						ref={inputRef}
						{...input}
						value={value}
						secureTextEntry={hidden}
						placeholder={focused && !value ? placeholder : undefined}
						placeholderTextColor="rgba(255,255,255,0.70)"
						maxFontSizeMultiplier={MAX_SCALE}
						onFocus={(e) => {
							setFocused(true);
							input.onFocus?.(e);
						}}
						onBlur={(e) => {
							setFocused(false);
							input.onBlur?.(e);
						}}
						selectionColor={brand.mint}
						accessibilityLabel={error ? `${label}, error: ${error}` : label}
						accessibilityHint={placeholder}
						style={{ color: repaint ? '#FFFFFE' : '#FFFFFF', fontSize: 18, fontFamily: 'System', fontWeight: '500', paddingTop: 15, height: HEIGHT }}
					/>
				</View>
				{password ? (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
						onPress={() => setHidden((h) => !h)}
						style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
					>
						{hidden ? <Eye size={20} color="rgba(255,255,255,0.75)" /> : <EyeOff size={20} color="rgba(255,255,255,0.75)" />}
					</Pressable>
				) : null}
			</Pressable>
			{error ? (
				<Text maxFontSizeMultiplier={MAX_SCALE} importantForAccessibility="no" className="px-5 text-[13px] text-[#FF8A8A]">
					{error}
				</Text>
			) : null}
		</View>
	);
});
