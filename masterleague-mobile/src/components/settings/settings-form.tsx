/** Android and web settings: leagues, Pro (when on), account (sign out, delete), about, and (in development) replaying onboarding. iOS uses the native form. */
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Pressable, ScrollView, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { FEATURES } from '@/constants/features';
import type { AppLeague } from '@/lib/api-types';
import { API_URL, authClient } from '@/lib/auth-client';
import { haptics } from '@/lib/haptics';
import { confirmDeleteAccount, confirmSignOut } from '@/lib/sign-out';
import { useInk } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useAppStore, type ThemePreference } from '@/stores/app';

const THEMES: { value: ThemePreference; label: string }[] = [
	{ value: 'system', label: 'System' },
	{ value: 'light', label: 'Light' },
	{ value: 'dark', label: 'Dark' },
];

function Heading({ children }: { children: string }) {
	return <Text className="font-body-semibold text-xs tracking-[1.5px] text-muted-foreground uppercase">{children}</Text>;
}

export function SettingsForm({ leagues }: { leagues: AppLeague[] }) {
	const resetOnboarding = useAppStore((s) => s.resetOnboarding);
	const theme = useAppStore((s) => s.theme);
	const setTheme = useAppStore((s) => s.setTheme);
	const c = useInk();
	const email = authClient.useSession().data?.user.email;

	return (
		<ScrollView contentContainerClassName="gap-8 px-5 pt-4 pb-36">
			{leagues.length ? (
				<View className="gap-2">
					<Heading>Your leagues</Heading>
					{leagues.map((league) => (
						<Pressable
							key={league.id}
							onPress={() => router.push({ pathname: '/league/[id]', params: { id: league.id } })}
							className="flex-row items-center justify-between rounded-2xl px-4 py-3.5 active:opacity-70"
							style={{ backgroundColor: c.row }}
						>
							<Text className="text-[15px] text-foreground">{league.name}</Text>
							<Text className="text-[15px] text-muted-foreground">{league.position ? `#${league.position} of ${league.players}` : `${league.players} players`}</Text>
						</Pressable>
					))}
				</View>
			) : null}

			{FEATURES.leaguePro ? (
				<View className="gap-3">
					<Heading>Master League Pro</Heading>
					<Button variant="outline" size="pill" onPress={() => router.push('/paywall')}>
						<Text>Start your own league</Text>
					</Button>
				</View>
			) : null}

			<View className="gap-3">
				<Heading>Appearance</Heading>
				<View className="bg-muted flex-row rounded-full p-1" accessibilityRole="radiogroup">
					{THEMES.map((option) => {
						const active = option.value === theme;
						return (
							<Pressable
								key={option.value}
								accessibilityRole="radio"
								accessibilityState={{ selected: active }}
								onPress={() => {
									haptics.tick();
									setTheme(option.value);
								}}
								className={cn('h-10 flex-1 items-center justify-center rounded-full', active && 'bg-card')}
							>
								<Text className={cn('text-sm', active ? 'font-body-semibold text-foreground' : 'text-muted-foreground')}>{option.label}</Text>
							</Pressable>
						);
					})}
				</View>
			</View>

			<View className="gap-3">
				<Heading>Account</Heading>
				{email ? <Text className="text-[15px] text-foreground">{email}</Text> : null}
				<Button
					variant="outline"
					size="pill"
					onPress={() => {
						haptics.press();
						confirmSignOut();
					}}
				>
					<Text>Sign out</Text>
				</Button>
				<Button
					variant="outline"
					size="pill"
					onPress={() => {
						haptics.press();
						confirmDeleteAccount();
					}}
				>
					<Text className="text-destructive">Delete account</Text>
				</Button>
			</View>

			<View className="gap-3">
				<Heading>About</Heading>
				<Button variant="outline" size="pill" onPress={() => void WebBrowser.openBrowserAsync(`${API_URL}/privacy`)}>
					<Text>Privacy Policy</Text>
				</Button>
				<Button variant="outline" size="pill" onPress={() => void WebBrowser.openBrowserAsync(`${API_URL}/terms`)}>
					<Text>Terms of Service</Text>
				</Button>
			</View>

			{__DEV__ ? (
				<View className="gap-3">
					<Heading>Development</Heading>
					<Button
						variant="outline"
						size="pill"
						onPress={() => {
							haptics.press();
							resetOnboarding();
							router.replace('/welcome');
						}}
					>
						<Text>Replay onboarding</Text>
					</Button>
				</View>
			) : null}
		</ScrollView>
	);
}
