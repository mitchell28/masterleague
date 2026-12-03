/**
 * A slim glass pill that says the phone is offline and how old the data on screen is. It eases in
 * when the connection drops and away when it's back; nothing else changes, because every screen
 * keeps showing what it last had and picks wait in the outbox.
 */
import { format, isToday } from 'date-fns';
import { WifiOff } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { Glass, GLASS_RIM } from '@/components/glass';
import { Text } from '@/components/ui/text';
import { EASE, riseIn } from '@/lib/motion';
import { useIsOnline } from '@/lib/network';
import { useInk } from '@/lib/theme';

/** "14:32", or "Tue 14:32" when it's from an earlier day. In the phone's own time zone. */
export function savedAt(updatedAt: number) {
	return format(updatedAt, isToday(updatedAt) ? 'HH:mm' : 'EEE HH:mm');
}

export function OfflineBanner({ updatedAt }: { updatedAt?: number }) {
	const online = useIsOnline();
	const reduceMotion = useReducedMotion();
	const { theme } = useUniwind();
	const c = useInk();
	if (online) return null;
	const message = updatedAt ? `Offline · showing what you had at ${savedAt(updatedAt)}` : 'Offline · this loads when you reconnect';
	return (
		<Animated.View
			entering={reduceMotion ? undefined : riseIn(0, -6)}
			exiting={reduceMotion ? undefined : FadeOut.duration(160)}
			layout={reduceMotion ? undefined : LinearTransition.duration(260).easing(EASE)}
			className="items-center px-5 pb-2"
		>
			<View
				accessible
				accessibilityRole="alert"
				accessibilityLiveRegion="polite"
				accessibilityLabel={message}
				className="flex-row items-center gap-2 rounded-full px-3.5 py-2"
				style={{ borderWidth: StyleSheet.hairlineWidth, borderColor: theme === 'light' ? GLASS_RIM.light : GLASS_RIM.dark }}
			>
				<Glass radius={999} />
				<WifiOff size={14} color={c.soft} strokeWidth={2.25} />
				<Text className="text-[13px] text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
					{message}
				</Text>
			</View>
		</Animated.View>
	);
}
