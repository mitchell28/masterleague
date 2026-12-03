/**
 * One league's table, opened from "My leagues" on Home. Same family as Home: ambient backdrop, a
 * frosted card, tabular figures. Your own row is tinted mint; if you're below the rows shown, it's
 * pinned under the table after a gap so you always see where you stand. From /api/app/leagues/[id].
 */
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { GlassCard } from '@/components/glass-card';
import { LoadError, OfflineEmpty, waitingOffline } from '@/components/load-error';
import { NativeIconButton } from '@/components/native-button';
import { OfflineBanner } from '@/components/offline-banner';
import { SafeAreaView } from '@/components/safe-area-view';
import { AppBackdrop } from '@/components/shaders/app-backdrop';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import type { AppStanding } from '@/lib/api-types';
import { riseIn } from '@/lib/motion';
import { refreshIfOnline } from '@/lib/network';
import { useLeague } from '@/lib/queries';
import { brand } from '@/lib/theme';
import { cn } from '@/lib/utils';

export default function LeagueScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const { theme } = useUniwind();
	const light = theme === 'light';
	const league = useLeague(id);
	const data = league.data;

	return (
		<View className="flex-1">
			<AppBackdrop />
			<SafeAreaView className="flex-1" edges={['top']}>
				<View className="h-14 flex-row items-center px-5">
					<NativeIconButton
						systemImage="chevron.left"
						accessibilityLabel="Back"
						onPress={() => router.back()}
						fallbackIcon={<ChevronLeft size={22} color={light ? brand.navy : brand.chalk} />}
					/>
				</View>
				<OfflineBanner updatedAt={league.dataUpdatedAt || undefined} />
				<ScrollView
					contentContainerClassName="gap-5 px-5 pt-2 pb-16"
					showsVerticalScrollIndicator={false}
					refreshControl={
						<RefreshControl
							refreshing={league.isRefetching && !league.isLoading}
							onRefresh={() => refreshIfOnline(() => void league.refetch())}
							tintColor={light ? brand.navy : brand.mint}
						/>
					}
				>
					<Animated.View entering={riseIn(0, 10)} className="gap-1">
						<Text className="font-body-semibold text-muted-foreground text-[13px] tracking-[0.6px] uppercase">
							{data ? `${data.players} ${data.players === 1 ? 'player' : 'players'}` : 'League'}
						</Text>
						<Text accessibilityRole="header" className="font-display-regular text-foreground text-[30px] leading-9 tracking-[-0.2px] uppercase" numberOfLines={2}>
							{data?.name ?? ' '}
						</Text>
					</Animated.View>

					{waitingOffline(league) ? (
						<OfflineEmpty />
					) : league.isError ? (
						<LoadError message={league.error.message} onRetry={() => void league.refetch()} />
					) : league.isLoading || !data ? (
						<Skeleton className="h-80 rounded-[28px]" />
					) : (
						<Animated.View entering={riseIn(80, 10)} className="gap-3">
							<GlassCard contentClassName="py-2">
								<HeaderRow />
								{data.standings.map((row) => (
									<StandingRow key={row.userId} row={row} light={light} />
								))}
								{data.me ? (
									<>
										<Text className="text-muted-foreground py-1 text-center text-[13px]" accessibilityElementsHidden>
											···
										</Text>
										<StandingRow row={data.me} light={light} />
									</>
								) : null}
							</GlassCard>
							{data.players > data.standings.length ? (
								<Text className="text-muted-foreground text-center text-[13px]">Showing the top {data.standings.length}</Text>
							) : null}
						</Animated.View>
					)}
				</ScrollView>
			</SafeAreaView>
		</View>
	);
}

function HeaderRow() {
	return (
		<View className="flex-row items-center gap-3 px-2 pt-2 pb-1" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
			<Text className="text-muted-foreground w-8 text-[11px] tracking-[0.6px] uppercase">#</Text>
			<Text className="text-muted-foreground flex-1 text-[11px] tracking-[0.6px] uppercase">Player</Text>
			<Text className="text-muted-foreground w-12 text-right text-[11px] tracking-[0.6px] uppercase">Exact</Text>
			<Text className="text-muted-foreground w-12 text-right text-[11px] tracking-[0.6px] uppercase">Pts</Text>
		</View>
	);
}

function StandingRow({ row, light }: { row: AppStanding; light: boolean }) {
	return (
		<View
			accessible
			accessibilityLabel={`${row.isMe ? 'You, ' : ''}${row.name}, position ${row.position}, ${row.points} points, ${row.exact} exact scores`}
			className={cn('flex-row items-center gap-3 rounded-2xl px-2 py-3')}
			style={row.isMe ? { backgroundColor: light ? '#00A25614' : '#31FF9A14' } : undefined}
		>
			<Text className="font-display text-foreground w-8 text-[17px]" style={{ fontVariant: ['tabular-nums'] }}>
				{row.position}
			</Text>
			<Text className={cn('flex-1 text-[16px]', row.isMe ? 'font-body-semibold text-highlight' : 'text-foreground')} numberOfLines={1}>
				{row.isMe ? `${row.name} (you)` : row.name}
			</Text>
			<Text className="text-muted-foreground w-12 text-right text-[15px]" style={{ fontVariant: ['tabular-nums'] }}>
				{row.exact}
			</Text>
			<Text className="font-body-semibold text-foreground w-12 text-right text-[16px]" style={{ fontVariant: ['tabular-nums'] }}>
				{row.points}
			</Text>
		</View>
	);
}
