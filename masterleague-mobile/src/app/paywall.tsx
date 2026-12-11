/**
 * Paywall (preview). Leagues are paid for by whoever runs them, so this pitches running your own.
 * References: Strava trial timeline (clear trial terms for App Review), Bevel paywall (Pablooo).
 * Prices mirror the web app's Pro plan. Purchases arrive with RevenueCat in a dev build; until then
 * the trial button just moves on. On the app's green scene with glass cards, like the rest of the app.
 * Shown twice: at the end of onboarding (moving on goes to the 'You're in' finale) and from
 * Settings (moving on just closes it).
 */
import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Bell, Check, Trophy, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import { ScopedTheme } from 'uniwind';

import { Glass, GLASS_RIM } from '@/components/glass';
import { StepChapters } from '@/components/onboarding/step-progress';
import { FEATURES as FLAGS } from '@/constants/features';
import { journeyProgress, PROGRESS_INSET } from '@/constants/onboarding';
import { GlassBox } from '@/components/home/hero-kit';
import { NativeButton, NativeIconButton } from '@/components/native-button';
import { Backdrop } from '@/components/shaders/backdrop';
import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { riseIn } from '@/lib/motion';
import { brand } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/app';

const PLANS = {
	yearly: { label: 'Yearly', price: '$199.99', per: 'year', note: 'Save 17%' },
	monthly: { label: 'Monthly', price: '$19.99', per: 'month', note: null },
} as const;
type PlanKey = keyof typeof PLANS;

const FEATURES = ['Up to 25 mates in your league', 'Custom scoring rules', 'Advanced stats for every player'];

/** Always on the dark green scene, like onboarding, even when the app is in light mode. */
export default function PaywallScreen() {
	// Off until real in-app purchases exist (constants/features.ts): a stray link lands on Home.
	if (!FLAGS.leaguePro) return <Redirect href="/" />;
	return (
		<ScopedTheme theme="dark">
			<StatusBar style="light" />
			<Paywall />
		</ScopedTheme>
	);
}

function Paywall() {
	const insets = useSafeAreaInsets();
	const iconColor = brand.chalk;
	const [plan, setPlan] = useState<PlanKey>('yearly');
	const markPaywallSeen = useAppStore((s) => s.markPaywallSeen);
	const hasOnboarded = useAppStore((s) => s.hasOnboarded);
	const answers = useAppStore((s) => s.answers);
	const reduceMotion = useReducedMotion();
	const progress = hasOnboarded
		? null
		: journeyProgress('paywall', {}, { hasFirstPick: !!answers.firstPick, leagueChoice: answers.leagueChoice });

	// From Settings, just close. In onboarding it's the last stop before the 'You're in' finale.
	const finish = () => {
		markPaywallSeen();
		if (hasOnboarded) {
			router.back();
			return;
		}
		router.dismissAll();
		router.push('/ready');
	};

	return (
		<View className="flex-1 bg-black" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
			<Backdrop />
			<View className="h-14 flex-row items-center justify-end px-5">
				{/* In onboarding it's one of the pages, so it carries the progress bar like the rest. */}
				{progress ? (
					<View pointerEvents="none" style={{ position: 'absolute', left: PROGRESS_INSET, right: PROGRESS_INSET }}>
						<StepChapters progress={progress} reduceMotion={reduceMotion} />
					</View>
				) : null}
				<NativeIconButton systemImage="xmark" accessibilityLabel="Close" onPress={finish} fallbackIcon={<X size={18} color={iconColor} />} />
			</View>

			<ScrollView contentContainerClassName="gap-6 px-6 pb-8" showsVerticalScrollIndicator={false}>
				<Animated.View entering={riseIn(0, 10)} className="gap-2">
					<Text className="font-body-semibold text-mint text-[13px] tracking-[1.2px] uppercase">Master League Pro</Text>
					<Text accessibilityRole="header" className="font-display-regular tracking-[-0.2px] uppercase text-white text-[30px] leading-[35px]">
						Run your own league
					</Text>
					<Text className="text-base leading-6 text-white/70">
						Joining a mate’s league is free. Starting one is free for 14 days.
					</Text>
				</Animated.View>

				<Animated.View entering={riseIn(80, 10)} className="gap-2">
					{FEATURES.map((feature) => (
						<View key={feature} className="flex-row items-center gap-3">
							<View className="bg-mint size-6 items-center justify-center rounded-full">
								<Check size={14} color={brand.mintInk} strokeWidth={3} />
							</View>
							<Text className="text-base text-white">{feature}</Text>
						</View>
					))}
				</Animated.View>

				<Animated.View entering={riseIn(140, 10)} className="flex-row gap-3" accessibilityRole="radiogroup">
					{(Object.keys(PLANS) as PlanKey[]).map((key) => {
						const option = PLANS[key];
						const active = plan === key;
						return (
							<Pressable
								key={key}
								accessibilityRole="radio"
								accessibilityState={{ selected: active }}
								onPress={() => {
									if (!active) haptics.tick();
									setPlan(key);
								}}
								className="flex-1 gap-1 rounded-2xl p-4"
								style={{ borderWidth: active ? 1.5 : StyleSheet.hairlineWidth, borderColor: active ? brand.mint : GLASS_RIM.dark }}
							>
								<Glass radius={16} />
								<View className="flex-row items-center justify-between">
									<Text className="font-body-semibold text-sm text-white">{option.label}</Text>
									{option.note ? (
										<View className="bg-mint rounded-full px-2 py-0.5">
											<Text className="font-body-bold text-mint-ink text-[10px]">{option.note}</Text>
										</View>
									) : null}
								</View>
								<Text className="font-display text-xl leading-7 text-white">{option.price}</Text>
								<Text className="text-xs text-white/60">per {option.per} after trial</Text>
							</Pressable>
						);
					})}
				</Animated.View>

				<Animated.View entering={riseIn(200, 10)}>
					<GlassBox radius={24} className="p-5">
					<TimelineRow icon={<Trophy size={16} color={brand.mintInk} />} title="Today" body="Your league is live. Invite everyone." active />
					<TimelineRow icon={<Bell size={16} color={iconColor} />} title="Day 12" body="We remind you two days before your trial ends." />
					<TimelineRow
						icon={<Check size={16} color={iconColor} />}
						title="Day 14"
						body={`You’re charged ${PLANS[plan].price} per ${PLANS[plan].per}. Cancel any time before.`}
						last
					/>
					</GlassBox>
				</Animated.View>
			</ScrollView>

			<View className="gap-4 px-6 pt-2 pb-2">
				{/* Fades the scrolling plans out above the buttons, so it's clear there's more to scroll. */}
				<LinearGradient
					pointerEvents="none"
					colors={['rgba(2,10,7,0)', 'rgba(2,10,7,0.85)']}
					style={{ position: 'absolute', left: 0, right: 0, top: -36, height: 40 }}
				/>
				<NativeButton
					label="Start 14-day free trial"
					onPress={() => {
						haptics.success();
						toast('Preview build', { description: 'Purchases switch on with the App Store build. Taking you in.' });
						finish();
					}}
				/>
				<NativeButton variant="link" label="Maybe later" onPress={finish} />
				<Text className="px-2 text-center text-[11px] leading-4 text-white/55">
					Renews automatically until cancelled in Settings. Restore purchases · Terms · Privacy
				</Text>
			</View>
		</View>
	);
}

function TimelineRow({ icon, title, body, active = false, last = false }: { icon: ReactNode; title: string; body: string; active?: boolean; last?: boolean }) {
	return (
		<View className="flex-row gap-4">
			<View className="items-center">
				<View className={cn('size-8 items-center justify-center rounded-full', active ? 'bg-mint' : 'bg-white/10')}>{icon}</View>
				{last ? null : <View className="my-1 w-0.5 flex-1 bg-white/15" />}
			</View>
			<View className={cn('flex-1 gap-0.5', last ? 'pb-0' : 'pb-5')}>
				<Text className="font-body-semibold text-base text-white">{title}</Text>
				<Text className="text-sm leading-5 text-white/70">{body}</Text>
			</View>
		</View>
	);
}
