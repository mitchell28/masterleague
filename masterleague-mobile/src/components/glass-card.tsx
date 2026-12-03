/**
 * Glass card: real Liquid Glass (see glass.tsx) with a thin light rim and a 22pt radius, on the flat
 * background. Optional "Title ›" header row like Opal's "My Apps ›".
 */
import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useUniwind } from 'uniwind';

import { Glass, GLASS_RIM } from '@/components/glass';
import { Text } from '@/components/ui/text';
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
	return (
		<View
			className={cn('rounded-[22px]', className)}
			style={{ borderWidth: StyleSheet.hairlineWidth, borderColor: theme === 'light' ? GLASS_RIM.light : GLASS_RIM.dark }}
		>
			<Glass radius={22} />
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
