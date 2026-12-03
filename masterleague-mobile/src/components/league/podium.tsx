/**
 * The top three as a fan of glass cards: the leader's card stands tallest in the middle with a
 * mint rim and wash, second and third lean out behind it. Each card is the place as a big
 * numeral, the name and the points. The cards spring up into the fan one after another, third to
 * first, so the leader lands last. Touching a card stands it up straight and lifts it a little. Still under Reduce Motion.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withSpring,
	type SharedValue,
} from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { Glass, GLASS_RIM } from '@/components/glass';
import { Text } from '@/components/ui/text';
import type { AppStanding } from '@/lib/api-types';
import { haptics } from '@/lib/haptics';
import { useInk } from '@/lib/theme';
import { cn } from '@/lib/utils';

const tabular = { fontVariant: ['tabular-nums' as const] };
const LAND = { damping: 15, stiffness: 150, mass: 0.9 };
const PRESS = { damping: 18, stiffness: 320 };

/** Where each card sits in the fan: second, first, third from left to right. */
const SLOTS = [
	{ place: 1, tilt: -7, drop: 30, width: 0.35, height: 176, delay: 110 },
	{ place: 0, tilt: 0, drop: 0, width: 0.41, height: 206, delay: 240 },
	{ place: 2, tilt: 7, drop: 38, width: 0.35, height: 168, delay: 0 },
] as const;
/** How far the side cards tuck behind the leader's. */
const TUCK = 16;
const HEIGHT = 206 + 24;

type Props = { rows: AppStanding[]; weekView: boolean; gameweek: number | null };

export function Podium({ rows, weekView, gameweek }: Props) {
	const [width, setWidth] = useState(0);

	const centre = width * SLOTS[1].width;
	const side = width * SLOTS[0].width;
	const left = [width / 2 - centre / 2 - side + TUCK, width / 2 - centre / 2, width / 2 + centre / 2 - TUCK];

	return (
		<View style={{ height: HEIGHT }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
			{width
				? SLOTS.map((slot, i) => {
						const row = rows[slot.place];
						if (!row) return null;
						return (
							<Card
								key={row.userId}
								row={row}
								first={slot.place === 0}
								weekView={weekView}
								gameweek={gameweek}
								style={{
									left: left[i]!,
									top: slot.drop,
									width: width * slot.width,
									height: slot.height,
									zIndex: slot.place === 0 ? 2 : 1,
								}}
								tilt={slot.tilt}
								delay={slot.delay}
							/>
						);
					})
				: null}
		</View>
	);
}

type CardProps = {
	row: AppStanding;
	first: boolean;
	weekView: boolean;
	gameweek: number | null;
	style: { left: number; top: number; width: number; height: number; zIndex: number };
	tilt: number;
	delay: number;
};

function Card({ row, first, weekView, gameweek, style, tilt, delay }: CardProps) {
	const c = useInk();
	const { theme } = useUniwind();
	const light = theme === 'light';
	const reduceMotion = useReducedMotion();
	const land = useSharedValue(reduceMotion ? 1 : 0);
	const lift = useSharedValue(0);
	useEffect(() => {
		if (!reduceMotion) land.set(withDelay(delay, withSpring(1, LAND)));
	}, [land, delay, reduceMotion]);
	const motion = useCardMotion(land, lift, tilt);

	const detail = weekView
		? `${row.exact} exact`
		: gameweek
			? row.week > 0
				? `+${row.week} in GW${gameweek}`
				: `No points in GW${gameweek}`
			: `${row.exact} exact`;
	const place = ['1st', '2nd', '3rd'][row.position - 1] ?? `${row.position}th`;

	return (
		<Animated.View style={[{ position: 'absolute', ...style }, motion]}>
			<Pressable
				accessible
				accessibilityLabel={`${place}, ${row.isMe ? 'you' : row.name}, ${row.points} points${weekView ? ' this gameweek' : ''}, ${detail}`}
				onPressIn={() => {
					haptics.tick();
					lift.set(withSpring(1, PRESS));
				}}
				onPressOut={() => lift.set(withSpring(0, PRESS))}
				className="flex-1"
			>
				<View
					className="flex-1 overflow-hidden rounded-[26px]"
					style={{
						borderWidth: first ? 1.5 : StyleSheet.hairlineWidth,
						borderColor: first ? c.accent : light ? GLASS_RIM.light : GLASS_RIM.dark,
					}}
				>
					<Glass radius={26} />
					{first ? (
						<LinearGradient
							pointerEvents="none"
							colors={[light ? 'rgba(0,162,86,0.18)' : 'rgba(49,255,154,0.26)', 'rgba(49,255,154,0)']}
							locations={[0, 0.85]}
							style={StyleSheet.absoluteFill}
						/>
					) : null}
					<View className="flex-1 items-center justify-between px-3 pt-3 pb-4">
						<Text
							className="font-display-regular"
							style={{ fontSize: first ? 64 : 50, lineHeight: first ? 72 : 58, color: first ? c.accent : c.soft, ...tabular }}
						>
							{row.position}
						</Text>
						<View className="items-center gap-1 self-stretch">
							{row.isMe ? (
								<View className="rounded-full px-2 py-0.5" style={{ backgroundColor: c.accentSoft }}>
									<Text className="font-body-semibold text-[10px] tracking-[1px] text-highlight uppercase">You</Text>
								</View>
							) : null}
							<Text
								className={cn(
									'text-center font-body-semibold leading-[19px]',
									first ? 'text-[16px]' : 'text-[15px]',
									'text-foreground'
								)}
								numberOfLines={2}
							>
								{row.name}
							</Text>
							<Text
								className="mt-0.5 font-display-bold text-foreground"
								style={{ fontSize: first ? 24 : 20, lineHeight: first ? 28 : 24, ...tabular }}
							>
								{row.points}
								<Text className="font-body-medium text-[12px] text-muted-foreground"> pts</Text>
							</Text>
							<Text className="text-center text-[11px] text-muted-foreground" numberOfLines={1}>
								{detail}
							</Text>
						</View>
					</View>
				</View>
			</Pressable>
		</Animated.View>
	);
}

/** Rise, settle into the fan's tilt and land at full size; while touched, stand up straight and lift. */
function useCardMotion(land: SharedValue<number>, lift: SharedValue<number>, tilt: number) {
	return useAnimatedStyle(() => {
		const p = land.get();
		const l = lift.get();
		return {
			opacity: Math.min(1, p * 1.6),
			transform: [
				{ translateY: (1 - p) * 90 - l * 10 },
				{ rotate: `${tilt * p * (1 - l)}deg` },
				{ scale: (0.9 + 0.1 * p) * (1 + l * 0.04) },
			],
		};
	});
}
