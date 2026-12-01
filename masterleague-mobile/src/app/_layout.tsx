import '@/global.css';

import { PortalHost } from '@rn-primitives/portal';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Toaster } from 'sonner-native';
import { Uniwind, useUniwind } from 'uniwind';

import { queryClient } from '@/lib/query-client';
import { navTheme } from '@/lib/theme';
import { useAppStore, useStoreHydrated } from '@/stores/app';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const hydrated = useStoreHydrated();
	const themePreference = useAppStore((s) => s.theme);
	const hasOnboarded = useAppStore((s) => s.hasOnboarded);
	const { theme } = useUniwind();

	useEffect(() => {
		Uniwind.setTheme(themePreference);
	}, [themePreference]);

	// SF Pro is the system font, so only the saved state needs to load.
	const ready = hydrated;
	useEffect(() => {
		if (ready) void SplashScreen.hideAsync();
	}, [ready]);

	// Keep the splash up until saved answers are known, so the first screen is the right one.
	if (!ready) return null;

	const scheme = theme === 'light' ? 'light' : 'dark';

	return (
		<GestureHandlerRootView style={{ flex: 1 }}>
			<QueryClientProvider client={queryClient}>
				<ThemeProvider value={navTheme[scheme]}>
					<StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
					<Stack screenOptions={{ headerShown: false }}>
						<Stack.Protected guard={!hasOnboarded}>
							<Stack.Screen name="(onboarding)" />
						</Stack.Protected>
						<Stack.Protected guard={hasOnboarded}>
							<Stack.Screen name="(tabs)" />
						</Stack.Protected>
						<Stack.Screen
							name="paywall"
							options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }}
						/>
					</Stack>
					<Toaster theme={scheme} position="top-center" />
					<PortalHost />
				</ThemeProvider>
			</QueryClientProvider>
		</GestureHandlerRootView>
	);
}
