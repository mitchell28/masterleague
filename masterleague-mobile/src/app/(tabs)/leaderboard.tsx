/**
 * The Leaderboard tab: your main league's table, with a switcher for any other leagues you're in
 * (components/league/league-board.tsx). Leagues come from /api/app/me; the choice lasts while the
 * app is open. The trophy at the top opens the Hall of Fame.
 */
import { router } from 'expo-router';
import { Trophy } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { LeagueBoard } from '@/components/league/league-board';
import { LoadError, OfflineEmpty, waitingOffline } from '@/components/load-error';
import { NativeIconButton } from '@/components/native-button';
import { SafeAreaView } from '@/components/safe-area-view';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/lib/queries';
import { useInk } from '@/lib/theme';

export default function Leaderboard() {
	const me = useMe();
	const c = useInk();
	const leagues = me.data?.leagues ?? [];
	const [picked, setPicked] = useState<string | null>(null);
	const leagueId = leagues.find((l) => l.id === picked)?.id ?? (leagues.find((l) => l.isMain) ?? leagues[0])?.id;

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				{leagueId ? (
					<LeagueBoard
						leagueId={leagueId}
						leagues={leagues}
						onPickLeague={setPicked}
						bottomPadding={144}
						headerAction={
							<NativeIconButton
								systemImage="trophy"
								accessibilityLabel="Hall of Fame"
								onPress={() => router.push('/hall-of-fame')}
								fallbackIcon={<Trophy size={20} color={c.text} />}
							/>
						}
					/>
				) : (
					<View className="gap-5 px-5 pt-4">
						{waitingOffline(me) ? (
							<OfflineEmpty />
						) : me.isError ? (
							<LoadError message={me.error.message} onRetry={() => void me.refetch()} />
						) : (
							<>
								<Skeleton className="h-16 rounded-2xl" />
								<Skeleton className="h-52 rounded-[28px]" />
								<Skeleton className="h-80 rounded-[22px]" />
							</>
						)}
					</View>
				)}
			</SafeAreaView>
		</View>
	);
}
