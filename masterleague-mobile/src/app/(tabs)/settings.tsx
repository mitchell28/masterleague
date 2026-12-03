/**
 * Settings: who you are (initials, name, email, and where you stand in the main league) on a glass
 * card, then the native form: your leagues, deadline reminders, Master League Pro, account and
 * about, appearance. On the app's green scene like every other tab.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Avatar } from '@/components/avatar';
import { GlassCard } from '@/components/glass-card';
import { SafeAreaView } from '@/components/safe-area-view';
import { SettingsForm } from '@/components/settings/settings-form';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Text } from '@/components/ui/text';
import { authClient } from '@/lib/auth-client';
import { riseIn } from '@/lib/motion';
import { useMe } from '@/lib/queries';

export default function SettingsScreen() {
	const user = authClient.useSession().data?.user;
	const me = useMe();
	const main = me.data?.leagues.find((l) => l.isMain) ?? me.data?.leagues[0];

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				<Animated.View entering={riseIn(0, 10)} className="gap-5 px-4 pt-4 pb-1">
					<Text className="font-display-regular pl-1 text-[30px] leading-9 tracking-[-0.2px] text-foreground uppercase">Settings</Text>
					<GlassCard contentClassName="flex-row items-center gap-4">
						<Avatar name={user?.name} size={56} />
						<View className="flex-1 gap-0.5">
							<Text className="font-body-semibold text-[17px] text-foreground" numberOfLines={1}>
								{user?.name ?? 'Player'}
							</Text>
							<Text className="text-[14px] text-muted-foreground" numberOfLines={1}>
								{main?.position ? `#${main.position} of ${main.players} in ${main.name} · ${main.points} pts` : (user?.email ?? '')}
							</Text>
						</View>
					</GlassCard>
				</Animated.View>
				<Animated.View entering={riseIn(90, 10)} className="flex-1">
					<SettingsForm leagues={me.data?.leagues ?? []} />
				</Animated.View>
			</SafeAreaView>
		</View>
	);
}
