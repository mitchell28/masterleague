/**
 * Email code: the 6-digit code masterleague.app sends to verify a new account (or one that never
 * verified). Same backdrop, top bar and glass field as sign-in. The code autofills from Mail on iOS
 * (one-time-code) and submits itself at six digits. Once verified, the app signs in with the details
 * held from the previous screen; new players go on to setup, returning ones to Home.
 */
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { toast } from 'sonner-native';

import { GlassField } from '@/components/auth/glass-field';
import { NativeButton, NativeIconButton } from '@/components/native-button';
import { SafeAreaView } from '@/components/safe-area-view';
import { Backdrop } from '@/components/shaders/backdrop';
import { Text } from '@/components/ui/text';
import { LOGO_SIZE } from '@/constants/onboarding';
import { authClient, authErrorMessage } from '@/lib/auth-client';
import { carryOverFirstRun } from '@/lib/first-run';
import { haptics } from '@/lib/haptics';
import { riseIn } from '@/lib/motion';
import { pendingAccount } from '@/lib/pending-account';
import { useAppStore } from '@/stores/app';

const CODE_LENGTH = 6;
/** The server allows three code emails a minute; a 30s wait keeps a tap-happy player under that. */
const RESEND_WAIT = 30;

export default function VerifyScreen() {
	const { email = '', fresh } = useLocalSearchParams<{ email: string; fresh?: string }>();
	const completeOnboarding = useAppStore((s) => s.completeOnboarding);
	const [code, setCode] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [wait, setWait] = useState(RESEND_WAIT);

	useEffect(() => {
		if (wait <= 0) return;
		const timer = setTimeout(() => setWait((s) => s - 1), 1000);
		return () => clearTimeout(timer);
	}, [wait]);

	const verify = async (otp: string) => {
		if (busy) return;
		if (otp.length !== CODE_LENGTH) {
			haptics.warning();
			setError(`Enter the ${CODE_LENGTH}-digit code from the email.`);
			return;
		}
		setBusy(true);
		setError(null);
		const verified = await authClient.emailOtp.verifyEmail({ email, otp });
		if (verified.error) {
			setBusy(false);
			haptics.warning();
			setError(authErrorMessage(verified.error));
			return;
		}

		const held = pendingAccount.take(email);
		if (!held) {
			// The app restarted since the last screen, so there's no password to sign in with.
			setBusy(false);
			haptics.success();
			toast.success('Email verified', { description: 'Sign in to carry on.' });
			router.replace({ pathname: '/sign-in', params: { mode: 'returning' } });
			return;
		}

		const signedIn = await authClient.signIn.email({ email: held.email, password: held.password, rememberMe: true });
		// The pick called and the invite chosen before there was an account.
		if (!signedIn.error) await carryOverFirstRun();
		setBusy(false);
		if (signedIn.error) {
			haptics.warning();
			toast.error('Email verified, but signing in failed', { description: authErrorMessage(signedIn.error) });
			router.replace({ pathname: '/sign-in', params: { mode: 'returning' } });
			return;
		}
		haptics.success();
		// Returning players skip setup (the root guard opens Home). New ones carry on with setup:
		// clearing the stack drops the account screens, and the welcome screen, now signed in,
		// redirects to the next step, so Back can't lead to a sign-up form while signed in.
		if (held.returning) completeOnboarding();
		else router.dismissAll();
	};

	// `busy` only changes on the next render, so two taps (or autofill plus a tap) landing before it
	// would both send the code; the second, for a code the server has just used, would come back
	// "isn't right" over a good verify. Send each code once.
	const sending = useRef(false);
	const verifyOnce = async (otp: string) => {
		if (sending.current) return;
		sending.current = true;
		try {
			await verify(otp);
		} finally {
			sending.current = false;
		}
	};

	const resend = async () => {
		haptics.tap();
		setError(null);
		const { error: sendError } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'email-verification' });
		if (sendError) {
			setError(authErrorMessage(sendError));
			return;
		}
		setWait(RESEND_WAIT);
		setCode('');
		toast('New code sent', { description: `Check ${email}.` });
	};

	return (
		<View className="flex-1 bg-black">
			<StatusBar style="light" />
			<Backdrop />
			<SafeAreaView className="flex-1" edges={['top', 'bottom']}>
				<View className="h-14 flex-row items-center justify-center px-6">
					<View className="absolute left-6">
						<NativeIconButton
							systemImage="chevron.left"
							accessibilityLabel="Back"
							scheme="dark"
							onPress={() => router.back()}
							fallbackIcon={<ChevronLeft size={22} color="#FFFFFF" />}
						/>
					</View>
					{/* A new sign-up sees the onboarding progress bar here (drawn by the layout) instead of the logo. */}
					{fresh === '1' ? (
						<View style={LOGO_SIZE} />
					) : (
						<Image source={require('@/assets/brand/masterleague.svg')} style={LOGO_SIZE} contentFit="contain" accessibilityLabel="Master League" />
					)}
				</View>

				<KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
					<ScrollView contentContainerClassName="gap-6 px-7 pt-8 pb-6" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
						<Animated.View entering={riseIn(0, 8)} className="items-center gap-2">
							<Text accessibilityRole="header" className="font-display-regular text-center text-[28px] leading-[33px] tracking-[-0.2px] text-white uppercase">
								Check your email
							</Text>
							<Text className="text-center text-[15px] leading-6 text-white/70">
								We sent a {CODE_LENGTH}-digit code to{'\n'}
								<Text className="font-body-semibold text-[15px] text-white">{email}</Text>
							</Text>
						</Animated.View>

						<Animated.View entering={riseIn(80, 8)} className="gap-4">
							<GlassField
								label="Code"
								autoFocus
								keyboardType="number-pad"
								textContentType="oneTimeCode"
								autoComplete="one-time-code"
								maxLength={CODE_LENGTH}
								value={code}
								onChangeText={(text) => {
									const digits = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
									setCode(digits);
									if (error) setError(null);
									if (digits.length === CODE_LENGTH) void verifyOnce(digits);
								}}
								error={error ?? undefined}
							/>
						</Animated.View>

						<Animated.View entering={riseIn(140, 8)} className="gap-4">
							<NativeButton scheme="dark" label={busy ? 'Checking…' : 'Verify email'} disabled={busy} onPress={() => void verifyOnce(code)} />
							<NativeButton
								scheme="dark"
								variant="link"
								label={wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
								disabled={wait > 0 || busy}
								onPress={() => void resend()}
							/>
							<Text className="px-4 text-center text-[12px] leading-[17px] text-white/50">The code expires after 5 minutes.</Text>
						</Animated.View>
					</ScrollView>
				</KeyboardAvoidingView>
			</SafeAreaView>
		</View>
	);
}
