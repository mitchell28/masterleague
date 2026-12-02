/** Settings: a profile card (your club and rivals from onboarding) above the native form, on the ambient backdrop. */
import { Image } from 'expo-image';
import { UserRound } from 'lucide-react-native';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { GlassCard } from '@/components/glass-card';
import { SafeAreaView } from '@/components/safe-area-view';
import { SettingsForm } from '@/components/settings/settings-form';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Text } from '@/components/ui/text';
import { clubById } from '@/constants/clubs';
import { authClient } from '@/lib/auth-client';
import { riseIn } from '@/lib/motion';
import { brand } from '@/lib/theme';
import { useAppStore } from '@/stores/app';

export default function SettingsScreen() {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const answers = useAppStore((s) => s.answers);
	const club = clubById(answers.clubId);
	const rivals = answers.rivalIds.map((id) => clubById(id)?.name).filter(Boolean);
	const name = authClient.useSession().data?.user.name;

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				<Animated.View entering={riseIn(0, 10)} className="gap-5 px-4 pt-4 pb-1">
					<Text className="font-display-regular text-foreground pl-1 text-[30px] leading-9 tracking-[-0.2px] uppercase">Settings</Text>
					<GlassCard contentClassName="flex-row items-center gap-4">
						<View
							className="size-14 items-center justify-center rounded-full border"
							style={{ backgroundColor: light ? '#0000000A' : '#FFFFFF12', borderColor: light ? '#0000000A' : '#FFFFFF1A' }}
						>
							{club ? (
								<Image source={{ uri: club.crest }} style={{ width: 34, height: 34 }} contentFit="contain" />
							) : (
								<UserRound size={24} color={light ? '#0B0B0D' : brand.text} />
							)}
						</View>
						<View className="flex-1 gap-0.5">
							<Text className="font-body-semibold text-foreground text-[17px]">{club ? `${club.name} fan` : 'No club picked'}</Text>
							<Text className="text-muted-foreground text-[14px]" numberOfLines={1}>
								{rivals.length ? `Rivals: ${rivals.join(', ')}` : (name ?? 'Master League')}
							</Text>
						</View>
					</GlassCard>
				</Animated.View>
				<Animated.View entering={riseIn(90, 10)} className="flex-1">
					<SettingsForm />
				</Animated.View>
			</SafeAreaView>
		</View>
	);
}
