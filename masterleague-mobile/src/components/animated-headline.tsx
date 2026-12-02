/**
 * Headline that builds line by line, like the onboarding reference. Write `{word}` to colour a
 * word in the accent. Lines are given explicitly so each one animates on its own.
 */
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { MOTION, riseIn } from '@/lib/motion';
import { cn } from '@/lib/utils';

type Props = {
	lines: readonly string[];
	className?: string;
	accentClassName?: string;
	delay?: number;
	align?: 'left' | 'center';
};

const parse = (line: string) => line.split(/(\{[^}]+\})/).filter(Boolean);

export function AnimatedHeadline({
	lines,
	className,
	accentClassName = 'text-highlight',
	delay = MOTION.firstLineDelay,
	align = 'left',
}: Props) {
	const reduceMotion = useReducedMotion();
	const plain = lines.join(' ').replace(/[{}]/g, '');
	return (
		<View accessible accessibilityRole="header" accessibilityLabel={plain} className={align === 'center' ? 'items-center' : undefined}>
			{lines.map((line, i) => (
				<Animated.View key={`${i}-${line}`} entering={reduceMotion ? undefined : riseIn(delay + i * MOTION.lineStagger)}>
					<Text className={cn(className, align === 'center' && 'text-center')} importantForAccessibility="no">
						{parse(line).map((part, j) =>
							part.startsWith('{') ? (
								<Text key={j} className={cn(className, accentClassName)}>
									{part.slice(1, -1)}
								</Text>
							) : (
								part
							)
						)}
					</Text>
				</Animated.View>
			))}
		</View>
	);
}
