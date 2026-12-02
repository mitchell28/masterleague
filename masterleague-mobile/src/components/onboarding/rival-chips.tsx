/**
 * Rival picker. Stable and smooth:
 *  - A fixed three-column grid: every chip has the same width, so selecting never reflows the layout.
 *  - Selection eases in (no bounce): the chip cross-fades to the inverted colour, and a small mint
 *    badge with the pick order (1, 2, 3) fades in on its corner without taking layout space.
 *  - A tray of three slots above the grid fills with each pick's crest as you choose.
 */
import MaskedViewImpl, { type MaskedViewProps } from '@react-native-masked-view/masked-view';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { Text } from '@/components/ui/text';
import type { Club } from '@/constants/clubs';
import { clubById } from '@/constants/clubs';
import { EASE, quickFadeIn, quickFadeOut } from '@/lib/motion';
import { brand } from '@/lib/theme';

type Props = {
	clubs: readonly Club[];
	/** Selected club ids, in the order they were picked. */
	selected: readonly string[];
	max: number;
	onToggle: (club: Club) => void;
};

/** The package's class type doesn't satisfy React 19's JSX types; the component itself works. */
const MaskedView = MaskedViewImpl as unknown as React.ComponentType<MaskedViewProps>;

const COLUMNS = 3;
const GAP = 10;
const SIDE = 20;

function usePalette() {
	const { theme } = useUniwind();
	const light = theme === 'light';
	return {
		idleBg: light ? '#FFFFFF' : 'rgba(255,255,255,0.06)',
		idleBorder: light ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.09)',
		idleText: light ? '#0B0B0D' : '#F5F5F7',
		activeBg: light ? '#0B0B0D' : '#F5F5F7',
		activeText: light ? '#FFFFFF' : '#0B0B0D',
		slotBorder: light ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.16)',
	};
}

export function RivalChips({ clubs, selected, max, onToggle }: Props) {
	const { width } = useWindowDimensions();
	const chipWidth = (width - SIDE * 2 - GAP * (COLUMNS - 1)) / COLUMNS;

	return (
		<View className="flex-1 gap-5">
			<RivalTray selected={selected} max={max} />
			<MaskedView
				style={{ flexGrow: 0, flexShrink: 1 }}
				maskElement={
					// Soft fade at the top and bottom edges while scrolling, instead of a hard cut-off.
					<LinearGradient
						colors={['transparent', '#000', '#000', 'transparent']}
						locations={[0, 0.06, 0.9, 1]}
						style={StyleSheet.absoluteFill}
					/>
				}
			>
				<ScrollView
					style={{ flexGrow: 0, flexShrink: 1 }}
					contentContainerStyle={{
						flexDirection: 'row',
						flexWrap: 'wrap',
						gap: GAP,
						paddingHorizontal: SIDE,
						paddingTop: 12,
						paddingBottom: 28,
					}}
					showsVerticalScrollIndicator={false}
				>
					{clubs.map((club) => {
						const order = selected.indexOf(club.id);
						return <Chip key={club.id} club={club} width={chipWidth} order={order} onPress={() => onToggle(club)} />;
					})}
				</ScrollView>
			</MaskedView>
		</View>
	);
}

function RivalTray({ selected, max }: { selected: readonly string[]; max: number }) {
	const p = usePalette();
	return (
		<View
			className="flex-row items-center justify-center gap-3"
			accessibilityLabel={`${selected.length} of ${max} rivals picked`}
		>
			{Array.from({ length: max }, (_, i) => {
				const club = clubById(selected[i]);
				return (
					<View
						key={i}
						style={{
							width: 52,
							height: 52,
							borderRadius: 26,
							borderWidth: 1.5,
							borderStyle: club ? 'solid' : 'dashed',
							borderColor: club ? brand.mint : p.slotBorder,
						}}
						className="items-center justify-center"
					>
						{club ? (
							<Animated.View key={club.id} entering={quickFadeIn} exiting={quickFadeOut}>
								<Image source={{ uri: club.crest }} style={{ width: 30, height: 30 }} contentFit="contain" />
							</Animated.View>
						) : (
							<Text className="font-body-semibold text-[13px] text-muted-foreground">{i + 1}</Text>
						)}
					</View>
				);
			})}
		</View>
	);
}

function Chip({ club, width, order, onPress }: { club: Club; width: number; order: number; onPress: () => void }) {
	const p = usePalette();
	const active = order >= 0;
	const progress = useSharedValue(active ? 1 : 0);
	const press = useSharedValue(1);

	useEffect(() => {
		progress.set(withTiming(active ? 1 : 0, { duration: 240, easing: EASE }));
	}, [active, progress]);

	const boxStyle = useAnimatedStyle(() => ({
		backgroundColor: interpolateColor(progress.value, [0, 1], [p.idleBg, p.activeBg]),
		borderColor: interpolateColor(progress.value, [0, 1], [p.idleBorder, p.activeBg]),
		transform: [{ scale: press.value }],
	}));
	const textStyle = useAnimatedStyle(() => ({
		color: interpolateColor(progress.value, [0, 1], [p.idleText, p.activeText]),
	}));
	const badgeStyle = useAnimatedStyle(() => ({
		opacity: progress.value,
		transform: [{ scale: 0.7 + progress.value * 0.3 }],
	}));

	return (
		<Pressable
			accessibilityRole="checkbox"
			accessibilityState={{ checked: active }}
			accessibilityLabel={club.name}
			onPressIn={() => press.set(withTiming(0.97, { duration: 90, easing: EASE }))}
			onPressOut={() => press.set(withTiming(1, { duration: 160, easing: EASE }))}
			onPress={onPress}
		>
			<Animated.View
				style={[
					{
						width,
						height: 48,
						borderRadius: 24,
						borderWidth: 1,
						flexDirection: 'row',
						alignItems: 'center',
						justifyContent: 'center',
						gap: 8,
					},
					boxStyle,
				]}
			>
				<Image source={{ uri: club.crest }} style={{ width: 22, height: 22 }} contentFit="contain" />
				<Animated.Text style={[{ fontFamily: 'System', fontWeight: '600', fontSize: 15 }, textStyle]}>{club.short}</Animated.Text>
			</Animated.View>
			<Animated.View
				pointerEvents="none"
				style={[
					{
						position: 'absolute',
						top: -5,
						right: -3,
						width: 20,
						height: 20,
						borderRadius: 10,
						backgroundColor: brand.mint,
						alignItems: 'center',
						justifyContent: 'center',
					},
					badgeStyle,
				]}
			>
				<Text className="font-body-bold text-[11px] text-mint-ink">{active ? order + 1 : ''}</Text>
			</Animated.View>
		</Pressable>
	);
}
