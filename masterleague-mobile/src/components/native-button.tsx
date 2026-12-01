/** Android and web: brand pill buttons standing in for the iOS SwiftUI ones. */
import { Pressable } from 'react-native';
import { useUniwind } from 'uniwind';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { cn } from '@/lib/utils';

import type { NativeButtonProps, NativeIconButtonProps } from './native-button.types';

export type { NativeButtonProps, NativeIconButtonProps };

export function NativeButton({ label, onPress, variant = 'primary', icon, disabled = false, scheme }: NativeButtonProps) {
	const { theme } = useUniwind();
	const onDark = (scheme ?? (theme === 'light' ? 'light' : 'dark')) === 'dark';
	const prominent = variant === 'primary' || variant === 'contrast' || variant === 'accent';
	return (
		<Button
			size="pill"
			variant={prominent ? 'default' : variant === 'secondary' ? 'outline' : 'ghost'}
			className={cn(variant === 'accent' && 'bg-mint active:bg-mint/90')}
			disabled={disabled}
			onPress={() => {
				if (prominent) haptics.press();
				else haptics.tap();
				onPress();
			}}
		>
			{icon}
			<Text
				className={cn(
					variant === 'accent' && 'text-mint-ink',
					(variant === 'secondary' || variant === 'link') && (onDark ? 'text-chalk' : 'text-foreground')
				)}
			>
				{label}
			</Text>
		</Button>
	);
}

export function NativeIconButton({ accessibilityLabel, onPress, fallbackIcon }: NativeIconButtonProps) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			onPress={() => {
				haptics.tap();
				onPress();
			}}
			className="bg-card border-border size-11 items-center justify-center rounded-full border active:opacity-70"
		>
			{fallbackIcon}
		</Pressable>
	);
}
