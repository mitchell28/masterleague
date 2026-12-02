import { View } from 'react-native';

import { GlassCard } from '@/components/glass-card';
import { NativeButton } from '@/components/native-button';
import { Text } from '@/components/ui/text';

/** A failed load: the server's own message and a way to try again. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
	return (
		<GlassCard contentClassName="items-center gap-4 py-6">
			<View className="items-center gap-1 px-2">
				<Text className="font-body-semibold text-foreground text-center text-[17px]">Couldn’t load this</Text>
				<Text className="text-muted-foreground text-center text-[14px] leading-5">{message}</Text>
			</View>
			<NativeButton variant="secondary" label="Try again" onPress={onRetry} />
		</GlassCard>
	);
}
