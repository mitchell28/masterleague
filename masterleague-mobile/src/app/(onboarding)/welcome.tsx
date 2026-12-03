/**
 * Welcome, the first page of onboarding, in the user's banking reference in Master League green:
 * the brand logo in the top bar, floating club crests, the headline and body bottom-left, a white
 * 'Get started' pill and a plain 'I already have an account' link. No progress bar here: it starts
 * on the next page, your first call (first-pick.tsx). Same green scene in light and dark mode.
 */
import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AnimatedHeadline } from '@/components/animated-headline';
import { NativeButton } from '@/components/native-button';
import { CrestDrift } from '@/components/onboarding/crest-drift';
import { SafeAreaView } from '@/components/safe-area-view';
import { Backdrop } from '@/components/shaders/backdrop';
import { Text } from '@/components/ui/text';
import { LOGO_SIZE, WELCOME_COPY } from '@/constants/onboarding';
import { authClient } from '@/lib/auth-client';
import { heroIn, riseIn } from '@/lib/motion';
import { useAppStore } from '@/stores/app';

const toFirstPick = () => router.push('/first-pick');
const toSignIn = () => router.push({ pathname: '/sign-in', params: { mode: 'returning' } });

export default function Welcome() {
	const session = authClient.useSession();
	const firstPick = useAppStore((s) => s.answers.firstPick);
	// Signed in but setup unfinished (just signed up, or the app closed mid-way): carry on from
	// reminders if the first pick was made before the account, otherwise make it now.
	if (session.data) return <Redirect href={{ pathname: '/[step]', params: { step: firstPick ? 'reminders' : 'pick' } }} />;

	return (
		<View className="flex-1 bg-black">
			<StatusBar style="light" />
			<Backdrop />
			<CrestDrift />

			<SafeAreaView className="flex-1 px-7" edges={['top', 'bottom']}>
				<View className="h-14 items-center justify-center">
					<Animated.View entering={heroIn(60, 1.03)}>
						<Image source={require('@/assets/brand/masterleague.svg')} style={LOGO_SIZE} contentFit="contain" accessibilityLabel="Master League" />
					</Animated.View>
				</View>
				<View className="flex-1" />

				<View className="gap-4 pb-11">
					<AnimatedHeadline
						lines={WELCOME_COPY.lines}
						delay={180}
						accentClassName="text-mint"
						className="font-display-regular text-[32px] leading-[37px] tracking-[-0.2px] text-white uppercase"
					/>
					<Animated.View entering={riseIn(440, 8)}>
						<Text className="text-[16px] leading-6 text-white/70">{WELCOME_COPY.body}</Text>
					</Animated.View>
				</View>

				<Animated.View entering={riseIn(540, 8)} className="gap-4 pb-4">
					<NativeButton scheme="dark" label={WELCOME_COPY.cta} onPress={toFirstPick} />
					<NativeButton scheme="dark" variant="link" label={WELCOME_COPY.signIn} onPress={toSignIn} />
				</Animated.View>
			</SafeAreaView>
		</View>
	);
}
