/**
 * Welcome, matching the user's banking reference in Master League green: a small brand logo centred
 * in the top bar (same size and place as on sign-in), floating club crests as the centrepiece, a deep-green-to-black gradient that drifts and shimmers (Skia shader, with grain
 * and a faint grid low down), an uppercase headline and body bottom-left, a white pill and a plain
 * text link. Same look in light and dark mode. No intro splash. Club crests return as faint mint
 * silhouettes drifting along the light, kept clear of the text (user feedback).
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

export default function Welcome() {
	const session = authClient.useSession();
	// Signed in but setup unfinished (just signed up, or the app closed mid-way): the first pick.
	if (session.data) return <Redirect href={{ pathname: '/[step]', params: { step: 'pick' } }} />;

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
					<NativeButton scheme="dark" label={WELCOME_COPY.cta} onPress={() => router.push('/sign-in')} />
					<NativeButton
						scheme="dark"
						variant="link"
						label={WELCOME_COPY.signIn}
						onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'returning' } })}
					/>
				</Animated.View>
			</SafeAreaView>
		</View>
	);
}
