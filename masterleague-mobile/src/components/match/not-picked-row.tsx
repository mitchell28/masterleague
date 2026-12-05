/**
 * Under an open match with no pick yet: "Not picked yet" and a "Keep 0–0" link. An untouched card
 * shows 0–0 but isn't a pick (nothing is saved for it, and Save leaves it alone), so a player who
 * means 0–0 needs a clear way to say so. The site has the same link.
 */
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { MatchFixture, Prediction } from '@/lib/fixtures';
import { haptics } from '@/lib/haptics';

type Props = {
	fixture: MatchFixture;
	prediction: Prediction | null;
	/** The card's change handler; undefined once the match can't take picks. */
	onPredictionChange?: (next: Prediction) => void;
};

export function NotPickedRow({ fixture, prediction, onPredictionChange }: Props) {
	if (prediction || !onPredictionChange || !fixture.canPredict) return null;
	return (
		<View className="flex-row items-center justify-between px-1">
			<Text className="text-muted-foreground text-[14px]">Not picked yet</Text>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={`Keep 0–0 for ${fixture.home.name} v ${fixture.away.name}`}
				hitSlop={12}
				onPress={() => {
					haptics.tick();
					onPredictionChange({ home: 0, away: 0 });
				}}
				className="active:opacity-60"
			>
				<Text className="font-body-semibold text-highlight text-[14px]">Keep 0–0</Text>
			</Pressable>
		</View>
	);
}
