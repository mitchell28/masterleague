import type { UseQueryResult } from '@tanstack/react-query';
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

/**
 * Nothing saved on the phone yet and no connection. No button: TanStack Query loads it by itself as
 * soon as the connection is back.
 */
export function OfflineEmpty() {
	return (
		<GlassCard contentClassName="items-center gap-1 px-2 py-6">
			<Text className="font-body-semibold text-foreground text-center text-[17px]">You’re offline</Text>
			<Text className="text-muted-foreground text-center text-[14px] leading-5">This loads as soon as you reconnect.</Text>
		</GlassCard>
	);
}

/**
 * Waiting for a connection with nothing to show: the query is paused (offline) and has no data. A
 * screen checks this before its skeleton, which would otherwise sit there until the signal returns.
 */
export const waitingOffline = (query: Pick<UseQueryResult, 'isPending' | 'fetchStatus'>) => query.isPending && query.fetchStatus === 'paused';
