/**
 * Your standing in the main league, as an open line under the logo (no box): three equal columns
 * across the full width, points, rank and exact hits, each a figure over a small label, with a
 * hairline underneath. All white and all one size, so the three read as an even set; rank has
 * "of N" beside it. Tapping the line opens the league table. A pending invite shows as a small
 * Join pill underneath.
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { AppLeague } from '@/lib/api-types';
import { haptics } from '@/lib/haptics';
import { useInk } from '@/lib/theme';

export function StandingStrip({ league, inviteWaiting }: { league: AppLeague; inviteWaiting: boolean }) {
	const c = useInk();
	return (
		<View className="gap-3">
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={`${league.points} points, ${league.position ? `rank ${league.position} of ${league.players}` : 'no rank yet'}, ${league.exact} exact. Opens the league table.`}
				onPress={() => {
					haptics.tap();
					router.push({ pathname: '/league/[id]', params: { id: league.id } });
				}}
				className="flex-row items-end pb-3.5 active:opacity-70"
				style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.hairline }}
			>
				<Column label="Points">
					<Text className="font-display-bold text-[24px] leading-[30px] text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
						{league.points}
					</Text>
				</Column>
				<Column label="Rank">
					<View className="flex-row items-baseline gap-1">
						<Text className="font-display-bold text-[24px] leading-[30px] text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
							{league.position ? `#${league.position}` : '–'}
						</Text>
						{league.position ? <Text className="font-body-semibold text-[12px] text-foreground">of {league.players}</Text> : null}
					</View>
				</Column>
				<Column label="Exact">
					<Text className="font-display-bold text-[24px] leading-[30px] text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
						{league.exact}
					</Text>
				</Column>
			</Pressable>
			{inviteWaiting ? (
				<View className="flex-row items-center gap-2 self-center rounded-full px-3.5 py-1.5" style={{ backgroundColor: c.accentSoft }}>
					<Text className="text-[13px] text-foreground">You’ve been invited to a league</Text>
					<Text className="font-body-semibold text-highlight text-[13px]">Join</Text>
				</View>
			) : null}
		</View>
	);
}

/** One equal-width column: the figure, then a small spaced-out label under it. */
function Column({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<View className="flex-1 items-center gap-0.5">
			{children}
			<Text className="font-body-semibold text-[10px] tracking-[1.2px] text-foreground uppercase">{label}</Text>
		</View>
	);
}
