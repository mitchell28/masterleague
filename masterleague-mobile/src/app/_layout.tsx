import '@/global.css';

import { PortalHost } from '@rn-primitives/portal';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Toaster } from 'sonner-native';
import { Uniwind, useUniwind } from 'uniwind';

import { FinaleHandoff } from '@/components/onboarding/finale-handoff';
import { authClient } from '@/lib/auth-client';
import { watchNetwork } from '@/lib/network';
import { persistQueryCache, queryClient, restoreQueryCache } from '@/lib/query-client';
import { navTheme } from '@/lib/theme';
import { useAppStore, useStoreHydrated } from '@/stores/app';

SplashScreen.preventAutoHideAsync();
watchNetwork();
// Load last session's data from the phone while the splash is up, then keep saving it.
const cacheRestored = restoreQueryCache().then(persistQueryCache);

/** True once the saved cache is in the query client, so the first screen opens on real data. */
function useCacheRestored() {
	const [restored, setRestored] = useState(false);
	useEffect(() => {
		let live = true;
		void cacheRestored.then(() => live && setRestored(true));
		return () => {
			live = false;
		};
	}, []);
	return restored;
}

export default function RootLayout() {
	const hydrated = useStoreHydrated();
	const cacheReady = useCacheRestored();
	const session = authClient.useSession();
	const hasOnboarded = useAppStore((s) => s.hasOnboarded);
	const themePreference = useAppStore((s) => s.theme);
	const { theme } = useUniwind();
	const signedIn = !!session.data;
	// Home needs an account and a finished setup; everything before that is the onboarding stack.
	const inApp = signedIn && hasOnboarded;

	// Onboarding is always the welcome screen's dark green scene; inside the app, the Appearance
	// setting (System follows the phone). The paywall keeps itself dark (see paywall.tsx).
	useEffect(() => {
		Uniwind.setTheme(inApp ? themePreference : 'dark');
	}, [inApp, themePreference]);

	// No cache clearing here: it would cancel the first screen's requests mid-flight and leave it
	// loading forever. Signing out (lib/sign-out.ts, and the 401 path in query-client.ts) clears it.

	// SF Pro is the system font, so only the saved state, the saved query cache and the session
	// (cached in secure-store, so this is quick offline too) need to load.
	// Latched: only the first load gates the tree. Better Auth refetches the session every time the
	// app comes back to the foreground (which a Face ID password autofill counts as), and while signed
	// out that refetch sets isPending back to true. Un-gating then would unmount every screen and
	// drop the player back at the start of onboarding with an empty form.
	const [ready, setReady] = useState(false);
	if (!ready && hydrated && cacheReady && !session.isPending) setReady(true);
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
						{/* Finishing onboarding: Home appears at once under FinaleHandoff's cover, which then
						    dissolves (a push dimmed the finale to black as it slid; a fade brought Home up
						    from the dark base colour). Signing out fades back to onboarding. */}
						<Stack.Protected guard={!inApp}>
							<Stack.Screen name="(onboarding)" options={{ animation: 'fade' }} />
						</Stack.Protected>
						<Stack.Protected guard={inApp}>
							<Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
							<Stack.Screen name="league/[id]" />
							<Stack.Screen name="hall-of-fame" />
						</Stack.Protected>
						<Stack.Protected guard={signedIn}>
							<Stack.Screen
								name="paywall"
								options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }}
							/>
						</Stack.Protected>
					</Stack>
					<FinaleHandoff inApp={inApp} />
					<Toaster theme={scheme} position="top-center" />
					<PortalHost />
				</ThemeProvider>
			</QueryClientProvider>
		</GestureHandlerRootView>
	);
}
