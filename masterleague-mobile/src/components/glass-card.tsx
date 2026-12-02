/**
 * Opal-style frosted card: translucent fill over the ambient backdrop, a hairline border, a light
 * catch along the top edge and a large radius. Optional "Title ›" header row like Opal's "My Apps ›".
 */
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useUniwind } from 'uniwind';

import { Text } from '@/components/ui/text';
import { useCountUp } from '@/lib/use-count-up';
import { haptics } from '@/lib/haptics';
import { cn } from '@/lib/utils';

type Props = {
	title?: string;
	onTitlePress?: () => void;
	children: ReactNode;
	className?: string;
	contentClassName?: string;
};

export function GlassCard({ title, onTitlePress, children, className, contentClassName }: Props) {
	const { theme } = useUniwind();
	const light = theme === 'light';
	return (
		<View
			className={cn('overflow-hidden rounded-[28px] border', className)}
			style={
				light
					? { backgroundColor: '#FFFFFF', borderColor: '#0000000F', shadowColor: '#0B1F17', shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } }
					: { backgroundColor: '#FFFFFF0D', borderColor: '#FFFFFF1C' }
			}
		>
			{light ? null : (
				<>
					<LinearGradient pointerEvents="none" colors={['#FFFFFF14', '#FFFFFF00']} locations={[0, 0.5]} style={StyleSheet.absoluteFill} />
					{/* Brighter hairline on the top edge only: light catching the rim. */}
					<LinearGradient
						pointerEvents="none"
						colors={['#FFFFFF00', '#FFFFFF40', '#FFFFFF00']}
						start={{ x: 0, y: 0 }}
						end={{ x: 1, y: 0 }}
						style={{ position: 'absolute', top: 0, left: 24, right: 24, height: StyleSheet.hairlineWidth }}
					/>
				</>
			)}
			{title ? <CardTitle title={title} onPress={onTitlePress} /> : null}
			<View className={cn('p-4', title && 'pt-1', contentClassName)}>{children}</View>
		</View>
	);
}

function CardTitle({ title, onPress }: { title: string; onPress?: () => void }) {
	const label = (
		<View className="flex-row items-center gap-1 px-4 pt-4 pb-2">
			<Text className="font-body-semibold text-foreground text-[17px]">{title}</Text>
			{onPress ? <ChevronRight size={17} color="#8E8E93" strokeWidth={2.5} /> : null}
		</View>
	);
	if (!onPress) return label;
	return (
		<Pressable
			accessibilityRole="button"
			onPress={() => {
				haptics.tap();
				onPress();
			}}
			className="active:opacity-60"
		>
			{label}
		</Pressable>
	);
}

/** Opal's stat column: tiny uppercase label over a big figure that counts up on arrival. */
export function Stat({ label, value, prefix = '', accent }: { label: string; value: number; prefix?: string; accent?: string }) {
	const shown = useCountUp(value);
	return (
		<View className="flex-1 items-center gap-1" accessible accessibilityLabel={`${label} ${prefix}${value}`}>
			<Text className="font-body-semibold text-muted-foreground text-[11px] tracking-[0.8px] uppercase">{label}</Text>
			<View className="flex-row items-baseline gap-1">
				<Text className="font-display text-foreground text-[28px] leading-8" style={{ fontVariant: ['tabular-nums'] }}>
					{prefix}
					{shown}
				</Text>
				{accent ? <Text className="font-body-bold text-highlight text-sm">{accent}</Text> : null}
			</View>
		</View>
	);
}

/** Hairline divider between stat columns. */
export function StatDivider() {
	return <View className="bg-border my-1.5 w-px self-stretch" />;
}
