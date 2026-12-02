/**
 * "Got an invite?": two big options. Paste a mate's invite link, or start in the main league.
 * References: PicNic invite sheet (button off until valid), Surf "I can't find my code",
 * L'Équipe prediction game (everyone starts in a public league), all on Pablooo.
 */
import { Link2, Trophy } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import { useUniwind } from 'uniwind';

import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { quickFadeIn } from '@/lib/motion';
import { brand } from '@/lib/theme';
import { cn } from '@/lib/utils';

export type LeagueMode = 'invite' | 'main';

type Props = {
	mode: LeagueMode;
	onModeChange: (mode: LeagueMode) => void;
	link: string;
	onLinkChange: (value: string) => void;
	error: string | null;
	valid: boolean;
};

export function LeagueChoice({ mode, onModeChange, link, onLinkChange, error, valid }: Props) {
	const { theme } = useUniwind();
	const idle = theme === 'light' ? brand.navy : brand.chalk;
	return (
		<View className="gap-3 px-6">
			<Option
				active={mode === 'invite'}
				onPress={() => onModeChange('invite')}
				icon={<Link2 size={20} color={mode === 'invite' ? brand.mintInk : idle} />}
				title="I have an invite link"
				body="Join your mates' private league."
			>
				{mode === 'invite' ? (
					<Animated.View entering={quickFadeIn} className="gap-2 pt-3">
						<Input
							value={link}
							onChangeText={onLinkChange}
							placeholder="masterleague.app/join/…"
							autoCapitalize="none"
							autoCorrect={false}
							autoFocus
							keyboardType="url"
							returnKeyType="done"
							accessibilityLabel="Invite link"
							className={cn(
								'bg-background text-foreground h-12 rounded-xl border-0 px-4 text-base',
								error && 'border-destructive border'
							)}
						/>
						{error ? (
							<Text className="text-destructive text-sm">{error}</Text>
						) : valid ? (
							<Text className="font-body-medium text-highlight text-sm">
								Invite found. You’ll join once you’re signed in.
							</Text>
						) : null}
					</Animated.View>
				) : null}
			</Option>

			<Option
				active={mode === 'main'}
				onPress={() => onModeChange('main')}
				icon={<Trophy size={20} color={mode === 'main' ? brand.mintInk : idle} />}
				title="Start in the main league"
				body="Everyone plays here. Make or join private leagues any time."
			/>
		</View>
	);
}

function Option({
	active,
	onPress,
	icon,
	title,
	body,
	children,
}: {
	active: boolean;
	onPress: () => void;
	icon: ReactNode;
	title: string;
	body: string;
	children?: ReactNode;
}) {
	return (
		<Animated.View layout={LinearTransition.duration(240)}>
			<Pressable
				accessibilityRole="radio"
				accessibilityState={{ selected: active }}
				onPress={() => {
					if (!active) haptics.tick();
					onPress();
				}}
				className={cn(
					'rounded-3xl border p-4',
					active ? 'border-mint bg-card' : 'border-border bg-card/60'
				)}
			>
				<View className="flex-row items-center gap-3">
					<View
						className={cn(
							'size-10 items-center justify-center rounded-full',
							active ? 'bg-mint' : 'bg-muted'
						)}
					>
						{icon}
					</View>
					<View className="flex-1 gap-0.5">
						<Text className="font-body-semibold text-foreground text-base">{title}</Text>
						<Text className="text-muted-foreground text-sm leading-5">{body}</Text>
					</View>
				</View>
				{children}
			</Pressable>
		</Animated.View>
	);
}
