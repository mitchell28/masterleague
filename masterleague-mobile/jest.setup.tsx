/**
 * Runs before every test file (jest.config.js `setupFilesAfterEnv`). Stands in for the native-only
 * pieces Jest can't run (Skia, SwiftUI, Liquid Glass, haptics, toasts) with plain React Native views,
 * so component tests exercise the app's own logic. Each mock keeps the props the tests look at.
 * `jest.mock` factories can't close over imports, so each one `require`s what it needs.
 */

// Reanimated 4's official Jest setup (fake animation frames, `toHaveAnimatedStyle`).
require('react-native-reanimated').setUpTests();

// Uniwind turns `className` into styles through its Metro plugin, which Jest doesn't run. Classes stay
// inert props on the host views; the theme is the app's default (dark), set once in the root layout.
jest.mock('uniwind', () => ({
	useUniwind: () => ({ theme: 'dark', hasAdaptiveThemes: false }),
	withUniwind: (Component: unknown) => Component,
	Uniwind: { setTheme: jest.fn(), currentTheme: 'dark' },
	ScopedTheme: ({ children }: { children: React.ReactNode }) => children,
}));

// Skia draws on the GPU. Every component becomes an empty View; shaders compile to a stub.
jest.mock('@shopify/react-native-skia', () => {
	const { View } = require('react-native');
	const Stub = ({ children }: { children?: unknown }) => require('react').createElement(View, null, children);
	return new Proxy(
		{
			Skia: { RuntimeEffect: { Make: () => ({}) }, Color: (c: string) => c },
			useClock: () => ({ value: 0, get: () => 0 }),
		},
		{ get: (target: Record<string, unknown>, key: string) => (key in target ? target[key] : /^[A-Z]/.test(key) ? Stub : jest.fn()) }
	);
});

// The moving shader backdrop and the onboarding football are pure decoration.
jest.mock('@/components/shaders/backdrop', () => ({ Backdrop: () => null }));
jest.mock('@/components/onboarding/football', () => ({ Football: () => null }));

// iOS Liquid Glass and the system blur are native views.
jest.mock('expo-glass-effect', () => {
	const { View } = require('react-native');
	return { GlassView: View, GlassContainer: View, isLiquidGlassAvailable: () => false, isGlassEffectAPIAvailable: () => false };
});
jest.mock('expo-blur', () => ({ BlurView: require('react-native').View }));
jest.mock('@react-native-masked-view/masked-view', () => {
	const { View } = require('react-native');
	// Draw the content without the mask.
	const MaskedView = ({ children, maskElement: _mask, ...rest }: { children?: unknown; maskElement?: unknown }) =>
		require('react').createElement(View, rest, children);
	return { __esModule: true, default: MaskedView };
});

// Expo UI (SwiftUI) has no Jest renderer. The app's native buttons become a Pressable with the same
// label, disabled state and onPress, which is what the screens' tests drive.
jest.mock('@/components/native-button', () => {
	const React = require('react');
	const { Pressable, Text } = require('react-native');
	return {
		NativeButton: ({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) =>
			React.createElement(
				Pressable,
				{ accessibilityRole: 'button', accessibilityState: { disabled }, disabled, onPress },
				React.createElement(Text, null, label)
			),
		NativeIconButton: ({ accessibilityLabel, onPress }: { accessibilityLabel: string; onPress: () => void }) =>
			React.createElement(Pressable, { accessibilityRole: 'button', accessibilityLabel, onPress }),
	};
});
jest.mock('@/components/glass-capsule', () => ({ GlassCapsule: () => null }));

// Haptics resolve and do nothing.
jest.mock('expo-haptics', () => ({
	impactAsync: jest.fn(() => Promise.resolve()),
	selectionAsync: jest.fn(() => Promise.resolve()),
	notificationAsync: jest.fn(() => Promise.resolve()),
	ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
	NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// Toasts: a spy per kind, so tests can assert the error path without a mounted <Toaster />.
jest.mock('sonner-native', () => {
	const toast = Object.assign(jest.fn(), { success: jest.fn(), error: jest.fn(), dismiss: jest.fn(), promise: jest.fn() });
	return { toast, Toaster: () => null };
});

// The official in-memory AsyncStorage mock (the app store persists through it).
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

// Navigation: spies for the imperative router; each test sets its own search params. The rest of
// expo-router (themes used by lib/theme.ts) stays real.
jest.mock('expo-router', () => ({
	...jest.requireActual('expo-router'),
	router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissAll: jest.fn(), navigate: jest.fn() },
	useLocalSearchParams: jest.fn(() => ({})),
}));

// Network status: online, with no changes unless a test drives TanStack's onlineManager itself.
jest.mock('expo-network', () => ({
	getNetworkStateAsync: jest.fn(() => Promise.resolve({ isConnected: true, isInternetReachable: true, type: 'WIFI' })),
	addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
	NetworkStateType: { NONE: 'NONE', UNKNOWN: 'UNKNOWN', WIFI: 'WIFI', CELLULAR: 'CELLULAR' },
}));
