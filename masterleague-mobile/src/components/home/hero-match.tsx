/**
 * The headline fixture. Dark: a bright mint-to-sky card (green "Top Event" reference).
 * Light: a navy card with a mint pill (Matchday "Live now" reference).
 */
import { format, formatDistanceToNowStrict } from 'date-fns';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { useUniwind } from 'uniwind';

import { Text } from '@/components/ui/text';
import type { SampleFixture } from '@/constants/sample-gameweek';
import { haptics } from '@/lib/haptics';
import { brand } from '@/lib/theme';
import { cn } from '@/lib/utils';

export function HeroMatch({ fixture, onPredict }: { fixture: SampleFixture; onPredict: () => void }) {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const ink = light ? 'text-chalk' : 'text-navy';
	const muted = light ? 'text-chalk-muted' : 'text-navy/70';

	return (
		<View className="mx-5 overflow-hidden rounded-[28px]">
			{light ? (
				<View style={StyleSheet.absoluteFill} className="bg-navy" />
			) : (
				<LinearGradient colors={[brand.mint, '#7FE7C4', brand.sky]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
			)}
			<View className="items-center gap-4 px-5 pt-3 pb-5">
				<View className={cn('rounded-full px-3 py-1', light ? 'bg-mint' : 'bg-navy/90')}>
					<Text className={cn('font-body-bold text-[11px] tracking-[1px] uppercase', light ? 'text-mint-ink' : 'text-mint')}>
						Your big one · {fixture.pointsMultiplier}X points
					</Text>
				</View>
				<View className="w-full flex-row items-center justify-between">
					<Team crest={fixture.home.crest} name={fixture.home.name} ink={ink} />
					<View className="items-center gap-1">
						<View className="flex-row items-baseline gap-1">
							<Text className={cn('font-display text-[34px] leading-[38px]', ink)}>{format(fixture.kickoff, 'h:mm')}</Text>
							<Text className={cn('font-display text-sm', ink)}>{format(fixture.kickoff, 'a')}</Text>
						</View>
						<Text className={cn('font-body-semibold text-xs uppercase', muted)}>{format(fixture.kickoff, 'EEE d MMM')}</Text>
					</View>
					<Team crest={fixture.away.crest} name={fixture.away.name} ink={ink} />
				</View>
				<Pressable
					accessibilityRole="button"
					onPress={() => {
						haptics.press();
						onPredict();
					}}
					className={cn('h-12 flex-row items-center gap-2 rounded-full px-6 active:opacity-80', light ? 'bg-mint' : 'bg-navy')}
				>
					<Text className={cn('font-display-bold text-sm uppercase', light ? 'text-mint-ink' : 'text-mint')}>Predict now</Text>
					<Text className={cn('text-xs', light ? 'text-mint-ink/70' : 'text-chalk-muted')}>
						locks in {formatDistanceToNowStrict(new Date(fixture.kickoff.getTime() - 90 * 60_000))}
					</Text>
				</Pressable>
			</View>
		</View>
	);
}

function Team({ crest, name, ink }: { crest: string; name: string; ink: string }) {
	return (
		<View className="w-28 items-center gap-2">
			<View className="size-20 items-center justify-center rounded-full bg-white/90">
				<Image source={{ uri: crest }} style={{ width: 54, height: 54 }} contentFit="contain" />
			</View>
			<Text className={cn('font-body-bold text-center text-sm', ink)} numberOfLines={1}>
				{name}
			</Text>
		</View>
	);
}
