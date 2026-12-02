/** Matchday-style day chips for the gameweek. Selected day fills mint. */
import { format, isSameDay, isToday } from 'date-fns';
import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { cn } from '@/lib/utils';

type Props = { days: Date[]; selected: Date | null; onSelect: (day: Date | null) => void };

export function DayStrip({ days, selected, onSelect }: Props) {
	return (
		<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2.5 px-5">
			<Chip active={selected === null} top="All" bottom="GW" onPress={() => onSelect(null)} />
			{days.map((day) => (
				<Chip
					key={day.toISOString()}
					active={selected !== null && isSameDay(selected, day)}
					top={isToday(day) ? 'Today' : format(day, 'EEE')}
					bottom={format(day, 'd')}
					onPress={() => onSelect(day)}
				/>
			))}
		</ScrollView>
	);
}

function Chip({ active, top, bottom, onPress }: { active: boolean; top: string; bottom: string; onPress: () => void }) {
	return (
		<View>
			<Pressable
				accessibilityRole="tab"
				accessibilityState={{ selected: active }}
				onPress={() => {
					if (!active) haptics.tick();
					onPress();
				}}
				className={cn(
					'h-16 w-14 items-center justify-center gap-0.5 rounded-2xl border',
					active ? 'bg-inverse border-inverse' : 'bg-card border-border'
				)}
			>
				<Text className={cn('font-body-semibold text-[10px] uppercase', active ? 'text-inverse-foreground' : 'text-muted-foreground')}>{top}</Text>
				<Text className={cn('font-display text-xl leading-6', active ? 'text-inverse-foreground' : 'text-foreground')}>{bottom}</Text>
			</Pressable>
		</View>
	);
}
