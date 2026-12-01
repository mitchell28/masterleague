import type { ButtonProps } from '@expo/ui/swift-ui';

/** SF Symbol name, taken from Expo UI so no extra dependency is needed (type-only, safe on Android). */
export type SFSymbol = NonNullable<ButtonProps['systemImage']>;

export type NativeButtonProps = {
	label: string;
	onPress: () => void;
	/**
	 * primary: the main action, Opal-style: white on dark, near-black on light. accent: mint.
	 * secondary: clear glass. link: plain native text button. (`contrast` is an alias of primary.)
	 */
	variant?: 'primary' | 'accent' | 'contrast' | 'secondary' | 'link';
	systemImage?: SFSymbol;
	/** Point size for `systemImage` (default 17). */
	systemImageSize?: number;
	/** A React Native icon (e.g. a brand SVG) shown before the label; rendered inside the native button on iOS. */
	icon?: React.ReactElement;
	disabled?: boolean;
	/** Colour scheme of the surface the button sits on. Defaults to the app theme. */
	scheme?: 'light' | 'dark';
};

export type NativeIconButtonProps = {
	systemImage: SFSymbol;
	accessibilityLabel: string;
	onPress: () => void;
	scheme?: 'light' | 'dark';
	/** Shown on Android, which has no SF Symbols. */
	fallbackIcon: React.ReactNode;
};
