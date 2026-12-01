/**
 * Club picker: a snapping crest carousel with compact crests (the centred one enlarges and the
 * rest dim). Each crest that passes the centre gives a light selection tick. Tap a crest to jump.
 * Reference: Dazn "Add to following" crests (Pablooo).
 */
import { Image } from 'expo-image';
import { useCallback, useRef } from 'react';
import { Pressable, useWindowDimensions, View, type FlatList } from 'react-native';
import Animated, {
	Extrapolation,
	interpolate,
	useAnimatedScrollHandler,
	useAnimatedStyle,
	useSharedValue,
	type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui/text';
import { CLUBS, type Club } from '@/constants/clubs';
import { haptics } from '@/lib/haptics';
import { quickFadeIn } from '@/lib/motion';

const ITEM = 84;
const CREST = 56;

type Props = {
	selectedId: string | null;
	onChange: (club: Club) => void;
};

export function CrestCarousel({ selectedId, onChange }: Props) {
	const { width } = useWindowDimensions();
	const sidePadding = (width - ITEM) / 2;
	const initialIndex = Math.max(0, CLUBS.findIndex((club) => club.id === selectedId));

	const listRef = useRef<FlatList<Club>>(null);
	const scrollX = useSharedValue(initialIndex * ITEM);
	const centred = useSharedValue(initialIndex);

	const handleCentredChange = useCallback(
		(index: number) => {
			const club = CLUBS[index];
			if (!club) return;
			haptics.tick();
			onChange(club);
		},
		[onChange]
	);

	const onScroll = useAnimatedScrollHandler({
		onScroll: (event) => {
			scrollX.value = event.contentOffset.x;
			const index = Math.min(CLUBS.length - 1, Math.max(0, Math.round(event.contentOffset.x / ITEM)));
			if (index !== centred.value) {
				centred.value = index;
				scheduleOnRN(handleCentredChange, index);
			}
		},
	});

	const scrollTo = (index: number) => listRef.current?.scrollToOffset({ offset: index * ITEM, animated: true });

	const shownId = selectedId ?? CLUBS[initialIndex]?.id ?? null;

	return (
		<View className="gap-5">
			<Animated.FlatList
				ref={listRef}
				data={CLUBS}
				keyExtractor={(club) => club.id}
				horizontal
				showsHorizontalScrollIndicator={false}
				snapToInterval={ITEM}
				decelerationRate="fast"
				initialScrollIndex={initialIndex}
				getItemLayout={(_, index) => ({ length: ITEM, offset: ITEM * index, index })}
				contentContainerStyle={{ paddingHorizontal: sidePadding }}
				onScroll={onScroll}
				scrollEventThrottle={16}
				accessibilityLabel="Choose your club"
				renderItem={({ item, index }) => (
					<CrestItem club={item} index={index} scrollX={scrollX} onPress={() => scrollTo(index)} />
				)}
			/>

			<View className="h-10 items-center justify-center px-6">{shownId ? <ClubName selectedId={shownId} /> : null}</View>
		</View>
	);
}

function CrestItem({ club, index, scrollX, onPress }: { club: Club; index: number; scrollX: SharedValue<number>; onPress: () => void }) {
	const style = useAnimatedStyle(() => {
		const distance = Math.abs(scrollX.value / ITEM - index);
		return {
			opacity: interpolate(distance, [0, 1, 3], [1, 0.5, 0.2], Extrapolation.CLAMP),
			transform: [{ scale: interpolate(distance, [0, 1], [1.3, 0.85], Extrapolation.CLAMP) }],
		};
	});

	return (
		<Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={club.name} style={{ width: ITEM, height: CREST * 1.6 }} className="items-center justify-center">
			<Animated.View style={style}>
				<Image source={{ uri: club.crest }} style={{ width: CREST, height: CREST }} contentFit="contain" transition={150} cachePolicy="memory-disk" accessibilityIgnoresInvertColors />
			</Animated.View>
		</Pressable>
	);
}

function ClubName({ selectedId }: { selectedId: string }) {
	const club = CLUBS.find((c) => c.id === selectedId);
	if (!club) return null;
	return (
		<Animated.View key={club.id} entering={quickFadeIn}>
			<Text className="font-display-regular tracking-[-0.2px] uppercase text-foreground text-[20px] leading-7" numberOfLines={1} accessibilityLiveRegion="polite">
				{club.name}
			</Text>
		</Animated.View>
	);
}
