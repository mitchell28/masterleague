/**
 * Onboarding, before the account: who you're playing with. Everyone is in the Master League; on
 * top of that you can join a mate's league from an invite, or start your own (the only path that
 * shows the paywall, after reminders). An invite is checked as soon as the pasted link or code
 * reads like one, and shows who invited you to what. Invites only work for the address they were
 * sent to, so that email is filled in on the account screen. An invite opened from a link
 * (app/join/[token].tsx) arrives here already filled in and chosen.
 */
import { router } from 'expo-router';
import { Check, Mail, Plus, Trophy, type LucideIcon } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import Animated, { LinearTransition, useReducedMotion } from 'react-native-reanimated';

import { GlassField } from '@/components/auth/glass-field';
import { GlassBox } from '@/components/home/hero-kit';
import { OnboardingShell } from '@/components/onboarding/onboarding-shell';
import { Text } from '@/components/ui/text';
import { STEP_COPY } from '@/constants/onboarding';
import { haptics } from '@/lib/haptics';
import { EASE, riseIn } from '@/lib/motion';
import { FEATURES } from '@/constants/features';
import { inviteIdFrom, useInvite } from '@/lib/queries';
import { brand } from '@/lib/theme';
import { useAppStore, type LeagueChoice } from '@/stores/app';

const ALL_CHOICES: { value: LeagueChoice; title: string; detail: string; Icon: LucideIcon }[] = [
	{ value: 'main', title: 'Just the Master League', detail: 'One big table with everyone who plays', Icon: Trophy },
	{ value: 'invite', title: 'I’ve got an invite', detail: 'Paste the link a mate sent you', Icon: Mail },
	{ value: 'start', title: 'Start a league with mates', detail: 'Up to 25 mates · free for 14 days', Icon: Plus },
];
// 'Start a league' waits for in-app purchases (constants/features.ts).
const CHOICES = ALL_CHOICES.filter((option) => option.value !== 'start' || FEATURES.leaguePro);

export function LeagueStep() {
	const reduceMotion = useReducedMotion();
	const answers = useAppStore((s) => s.answers);
	const setAnswer = useAppStore((s) => s.setAnswer);
	const [choice, setChoice] = useState<LeagueChoice>(
		answers.leagueChoice && CHOICES.some((c) => c.value === answers.leagueChoice) ? answers.leagueChoice : answers.inviteToken ? 'invite' : 'main'
	);
	const [inviteText, setInviteText] = useState(answers.inviteToken ?? '');
	const inviteId = choice === 'invite' ? inviteIdFrom(inviteText) : null;
	const invite = useInvite(inviteId);

	// With an invite chosen, the field and what it finds sit at the end of the list. Keep the end in
	// view whenever the list resizes: the keyboard opening shrinks it to the gap above the button,
	// and the field would otherwise be left under the keyboard.
	const scroll = useRef<ScrollViewInstance>(null);
	const followEnd = () => {
		if (choice === 'invite') scroll.current?.scrollToEnd({ animated: !reduceMotion });
	};

	const ready = choice !== 'invite' || !!invite.data;
	const next = () => {
		haptics.tap();
		setAnswer('leagueChoice', choice);
		setAnswer('inviteToken', choice === 'invite' && invite.data ? invite.data.id : null);
		router.push({ pathname: '/sign-in', params: choice === 'invite' && invite.data ? { email: invite.data.email } : {} });
	};

	return (
		<OnboardingShell {...STEP_COPY.league} primaryLabel="Continue" primaryDisabled={!ready} onPrimary={next}>
			<ScrollView
				ref={scroll}
				contentContainerClassName="gap-2.5 pb-4"
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
				onLayout={followEnd}
				onContentSizeChange={followEnd}
			>
				{CHOICES.map((option, i) => (
					<Animated.View key={option.value} entering={reduceMotion ? undefined : riseIn(80 + i * 60, 8)}>
						<Choice
							{...option}
							selected={choice === option.value}
							onPress={() => {
								haptics.tick();
								setChoice(option.value);
							}}
						/>
					</Animated.View>
				))}

				{choice === 'invite' ? (
					<Animated.View entering={reduceMotion ? undefined : riseIn(0, 8)} layout={reduceMotion ? undefined : LinearTransition.duration(260).easing(EASE)} className="gap-2.5 pt-1.5">
						<GlassField
							label="Invite link or code"
							autoCapitalize="none"
							autoCorrect={false}
							keyboardType="url"
							returnKeyType="done"
							value={inviteText}
							onChangeText={setInviteText}
							error={inviteText.trim() && !inviteId ? 'That doesn’t look like an invite link.' : invite.isError ? invite.error.message : undefined}
						/>
						{invite.isFetching ? <Text className="px-1 text-[14px] text-white/60">Checking the invite…</Text> : null}
						{invite.data ? (
							<Animated.View entering={reduceMotion ? undefined : riseIn(0, 6)}>
								<GlassBox radius={20} className="gap-1 px-4 py-3.5">
									<Text className="font-body-semibold text-mint text-[12px] tracking-[1px] uppercase">
										{invite.data.inviter ? `${invite.data.inviter} invited you` : 'You’re invited'}
									</Text>
									<Text className="font-body-semibold text-[17px] text-white" numberOfLines={1}>
										{invite.data.league.name}
									</Text>
									<Text className="text-[13px] text-white/60" numberOfLines={1}>
										{invite.data.league.players} {invite.data.league.players === 1 ? 'player' : 'players'} · for {invite.data.email}
									</Text>
								</GlassBox>
							</Animated.View>
						) : null}
					</Animated.View>
				) : null}
			</ScrollView>
		</OnboardingShell>
	);
}

/** One way to play: a glass row with an icon, a title and a line under it; mint rim and tick when chosen. */
function Choice({ title, detail, Icon, selected, onPress }: { title: string; detail: string; Icon: LucideIcon; selected: boolean; onPress: () => void }) {
	return (
		<Pressable accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={`${title}. ${detail}`} onPress={onPress} className="active:opacity-80">
			<GlassBox radius={20} className="flex-row items-center gap-3.5 px-4 py-3.5">
				{selected ? <View pointerEvents="none" className="absolute inset-0 rounded-[20px] border-[1.5px]" style={{ borderColor: brand.mint }} /> : null}
				<View className="size-10 items-center justify-center rounded-xl" style={{ backgroundColor: 'rgba(49,255,154,0.14)' }}>
					<Icon size={19} color={brand.mint} strokeWidth={2.25} />
				</View>
				<View className="flex-1 gap-0.5">
					<Text className="font-body-semibold text-[16px] text-white">{title}</Text>
					<Text className="text-[13px] text-white/60">{detail}</Text>
				</View>
				<View
					className="size-6 items-center justify-center rounded-full border"
					style={selected ? { backgroundColor: brand.mint, borderColor: brand.mint } : { borderColor: 'rgba(255,255,255,0.3)' }}
				>
					{selected ? <Check size={14} color={brand.mintInk} strokeWidth={3} /> : null}
				</View>
			</GlassBox>
		</Pressable>
	);
}
