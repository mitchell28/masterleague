/**
 * Paywall (preview). Leagues are paid for by whoever runs them, so this pitches running your own.
 * References: Strava trial timeline (clear trial terms for App Review), Bevel paywall (Pablooo).
 * Prices mirror the web app's Pro plan. Purchases arrive with RevenueCat in a dev build; until then
 * the trial button just finishes onboarding. Follows the app theme.
 */
import { router } from 'expo-router';
import { Bell, Check, Trophy, X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import { useUniwind } from 'uniwind';

import { TopGlow } from '@/components/home/top-glow';
import { NativeButton, NativeIconButton } from '@/components/native-button';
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

export default function Paywall() {
	const insets = useSafeAreaInsets();
	const { theme } = useUniwind();
	const iconColor = theme === 'light' ? brand.navy : brand.chalk;
	const [plan, setPlan] = useState<PlanKey>('yearly');
	const completeOnboarding = useAppStore((s) => s.completeOnboarding);
	const markPaywallSeen = useAppStore((s) => s.markPaywallSeen);

	const finish = () => {
		markPaywallSeen();
		completeOnboarding();
		router.dismissAll();
	};

	return (
		<View className="bg-background flex-1" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
			<TopGlow />
			<View className="h-14 flex-row items-center justify-end px-5">
				<NativeIconButton systemImage="xmark" accessibilityLabel="Close" onPress={finish} fallbackIcon={<X size={18} color={iconColor} />} />
			</View>

			<ScrollView contentContainerClassName="gap-6 px-6 pb-4" showsVerticalScrollIndicator={false}>
				<Animated.View entering={riseIn(0, 10)} className="gap-2">
					<Text className="font-body-semibold text-highlight text-[13px]">Master League Pro</Text>
					<Text accessibilityRole="header" className="font-display-regular tracking-[-0.2px] uppercase text-foreground text-[30px] leading-[35px]">
						Run your own league
					</Text>
					<Text className="text-muted-foreground text-base leading-6">
						Joining a mate’s league is free. Starting one is free for 14 days.
					</Text>
				</Animated.View>

				<Animated.View entering={riseIn(80, 10)} className="gap-2">
					{FEATURES.map((feature) => (
						<View key={feature} className="flex-row items-center gap-3">
							<View className="bg-mint size-6 items-center justify-center rounded-full">
								<Check size={14} color={brand.mintInk} strokeWidth={3} />
							</View>
							<Text className="text-foreground text-base">{feature}</Text>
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
								className={cn('flex-1 gap-1 rounded-2xl border p-4', active ? 'border-mint bg-card' : 'border-border bg-card/50')}
							>
								<View className="flex-row items-center justify-between">
									<Text className="font-body-semibold text-foreground text-sm">{option.label}</Text>
									{option.note ? (
										<View className="bg-mint rounded-full px-2 py-0.5">
											<Text className="font-body-bold text-mint-ink text-[10px]">{option.note}</Text>
										</View>
									) : null}
								</View>
								<Text className="font-display text-foreground text-xl leading-7">{option.price}</Text>
								<Text className="text-muted-foreground text-xs">per {option.per} after trial</Text>
							</Pressable>
						);
					})}
				</Animated.View>

				<Animated.View entering={riseIn(200, 10)} className="bg-card border-border rounded-3xl border p-5">
					<TimelineRow icon={<Trophy size={16} color={brand.mintInk} />} title="Today" body="Your league is live. Invite everyone." active />
					<TimelineRow icon={<Bell size={16} color={iconColor} />} title="Day 12" body="We remind you two days before your trial ends." />
					<TimelineRow
						icon={<Check size={16} color={iconColor} />}
						title="Day 14"
						body={`You’re charged ${PLANS[plan].price} per ${PLANS[plan].per}. Cancel any time before.`}
						last
					/>
				</Animated.View>
			</ScrollView>

			<View className="gap-1 px-6 pt-2 pb-2">
				<NativeButton
					label="Start 14-day free trial"
					onPress={() => {
						haptics.success();
						toast('Preview build', { description: 'Purchases switch on with the App Store build. Taking you in.' });
						finish();
					}}
				/>
				<NativeButton variant="link" label="Maybe later" onPress={finish} />
				<Text className="text-muted-foreground px-2 text-center text-[11px] leading-4">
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
				<View className={cn('size-8 items-center justify-center rounded-full', active ? 'bg-mint' : 'bg-muted')}>{icon}</View>
				{last ? null : <View className="bg-border my-1 w-0.5 flex-1" />}
			</View>
			<View className={cn('flex-1 gap-0.5', last ? 'pb-0' : 'pb-5')}>
				<Text className="font-body-semibold text-foreground text-base">{title}</Text>
				<Text className="text-muted-foreground text-sm leading-5">{body}</Text>
			</View>
		</View>
	);
}
