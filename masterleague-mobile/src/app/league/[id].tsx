/**
 * One league's table, opened from Home: a back button over the same board as the Leaderboard tab
 * (components/league/league-board.tsx).
 */
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { View } from 'react-native';

import { LeagueBoard } from '@/components/league/league-board';
import { NativeIconButton } from '@/components/native-button';
import { SafeAreaView } from '@/components/safe-area-view';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { useInk } from '@/lib/theme';

export default function LeagueScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const c = useInk();

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				<View className="h-14 flex-row items-center px-5">
					<NativeIconButton
						systemImage="chevron.left"
						accessibilityLabel="Back"
						onPress={() => router.back()}
						fallbackIcon={<ChevronLeft size={22} color={c.text} />}
					/>
				</View>
				<LeagueBoard leagueId={id} />
			</SafeAreaView>
		</View>
	);
}
