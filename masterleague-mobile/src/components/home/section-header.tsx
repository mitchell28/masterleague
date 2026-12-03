/**
 * Section header for the tabs: an uppercase white title like the welcome headline, an
 * optional live dot that breathes slowly, an optional muted detail, and "See all ›" on the right.
 */
import { ChevronRight } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { EASE } from '@/lib/motion';
import { useInk } from '@/lib/theme';
import { cn } from '@/lib/utils';

type Props = { title: string; detail?: string; live?: boolean; onSeeAll?: () => void; seeAllLabel?: string };

export function SectionHeader({ title, detail, live = false, onSeeAll, seeAllLabel = 'See all' }: Props) {
	const c = useInk();
	return (
		<View className="min-h-8 flex-row items-center justify-between px-1">
			<View className="flex-row items-center gap-2" accessibilityRole="header">
				{live ? <LiveDot /> : null}
				<Text className="font-display-regular text-foreground text-[20px] leading-6 tracking-[-0.2px] uppercase">{title}</Text>
				{detail ? <Text className="font-body-medium text-muted-foreground text-[15px]">{detail}</Text> : null}
			</View>
			{onSeeAll ? (
				<Pressable
					accessibilityRole="link"
					hitSlop={12}
					onPress={() => {
						haptics.tap();
						onSeeAll();
					}}
					className="flex-row items-center gap-0.5 active:opacity-60"
				>
					<Text className="font-body-medium text-muted-foreground text-[15px]">{seeAllLabel}</Text>
					<ChevronRight size={16} color={c.soft} strokeWidth={2.5} />
				</Pressable>
			) : null}
		</View>
	);
}

/** A red dot (white on a red surface) with a slow halo, the one continuous motion that signals "live". */
export function LiveDot({ onRed = false }: { onRed?: boolean }) {
	const reduceMotion = useReducedMotion();
	const halo = useSharedValue(0);
	useEffect(() => {
		if (!reduceMotion) halo.set(withRepeat(withTiming(1, { duration: 1600, easing: EASE }), -1, false));
	}, [halo, reduceMotion]);
	const haloStyle = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - halo.get()), transform: [{ scale: 1 + halo.get() * 1.6 }] }));
	return (
		<View className="size-2.5 items-center justify-center">
			<Animated.View style={haloStyle} className={cn('absolute size-2.5 rounded-full', onRed ? 'bg-white' : 'bg-destructive')} />
			<View className={cn(onRed ? 'size-1.5 bg-white' : 'bg-destructive size-2.5', 'rounded-full')} />
		</View>
	);
}
