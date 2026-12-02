/** League row for the "My leagues" card: icon bubble, name and detail, the rank as the key figure, a chevron. */
import { ChevronRight, Trophy, Users } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useUniwind } from 'uniwind';

import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { brand } from '@/lib/theme';
import { cn } from '@/lib/utils';

type Props = { kind: 'main' | 'private'; name: string; detail: string; value: string; highlight?: boolean; onPress: () => void };

export function LeagueRow({ kind, name, detail, value, highlight = false, onPress }: Props) {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const iconColor = highlight ? (light ? brand.mintDeep : brand.mint) : light ? '#0B0B0D' : brand.text;
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={`${name}, ${detail}, ${value}`}
			onPress={() => {
				haptics.tap();
				onPress();
			}}
			className="-mx-2 flex-row items-center gap-3 rounded-2xl px-2 py-2.5 active:bg-muted"
		>
			<View
				className="size-11 items-center justify-center rounded-full border"
				style={
					highlight
						? { backgroundColor: light ? '#00A2561A' : '#31FF9A1A', borderColor: light ? '#00A25633' : '#31FF9A33' }
						: { backgroundColor: light ? '#0000000A' : '#FFFFFF12', borderColor: light ? '#0000000A' : '#FFFFFF14' }
				}
			>
				{kind === 'main' ? <Trophy size={19} color={iconColor} /> : <Users size={19} color={iconColor} />}
			</View>
			<View className="flex-1 gap-0.5">
				<Text className="font-body-semibold text-foreground text-[16px]" numberOfLines={1}>
					{name}
				</Text>
				<Text className="text-muted-foreground text-[13px]">{detail}</Text>
			</View>
			<Text className={cn('font-display text-[20px]', highlight ? 'text-highlight' : 'text-foreground')}>{value}</Text>
			<ChevronRight size={18} color="#8E8E93" strokeWidth={2.5} />
		</Pressable>
	);
}
