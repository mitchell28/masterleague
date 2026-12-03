/** Android and web settings: leagues, Pro, account, and (in development) replaying onboarding. iOS uses the native form. */
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { AppLeague } from '@/lib/api-types';
import { authClient } from '@/lib/auth-client';
import { haptics } from '@/lib/haptics';
import { confirmSignOut } from '@/lib/sign-out';
import { useAppStore } from '@/stores/app';

function Heading({ children }: { children: string }) {
	return <Text className="font-body-semibold text-xs tracking-[1.5px] text-white/60 uppercase">{children}</Text>;
}

export function SettingsForm({ leagues }: { leagues: AppLeague[] }) {
	const resetOnboarding = useAppStore((s) => s.resetOnboarding);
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
							style={{ backgroundColor: '#FFFFFF14' }}
						>
							<Text className="text-[15px] text-white">{league.name}</Text>
							<Text className="text-[15px] text-white/60">{league.position ? `#${league.position} of ${league.players}` : `${league.players} players`}</Text>
						</Pressable>
					))}
				</View>
			) : null}

			<View className="gap-3">
				<Heading>Master League Pro</Heading>
				<Button variant="outline" size="pill" onPress={() => router.push('/paywall')}>
					<Text>Start your own league</Text>
				</Button>
			</View>

			<View className="gap-3">
				<Heading>Account</Heading>
				{email ? <Text className="text-[15px] text-white">{email}</Text> : null}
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
