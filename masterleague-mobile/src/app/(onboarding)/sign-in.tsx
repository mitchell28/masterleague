/**
 * Account screen: sign up (from "Get started") or sign in (from "I already have an account"), with a
 * link to switch, like the website. Same moving backdrop and top logo as the welcome screen.
 *  - Email + password form (React Hook Form + Zod, same rules as masterleague.app), then
 *    "or", then Apple and Google as native SwiftUI capsules (behind FEATURES.socialSignIn, off
 *    until the server offers them).
 * Real accounts on masterleague.app's Better Auth, in the website's order: create the account, email
 * a 6-digit code (the verify screen), then sign in. An unverified sign-in goes to the code too.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { ChevronLeft } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View, type TextInput } from 'react-native';
import Animated from 'react-native-reanimated';
import { toast } from 'sonner-native';

import { GlassField } from '@/components/auth/glass-field';
import { AppleButton, GoogleButton } from '@/components/auth/provider-buttons';
import { NativeButton, NativeIconButton } from '@/components/native-button';
import { SafeAreaView } from '@/components/safe-area-view';
import { Backdrop } from '@/components/shaders/backdrop';
import { Text } from '@/components/ui/text';
import { FEATURES } from '@/constants/features';
import { LOGO_SIZE } from '@/constants/onboarding';
import { API_URL, authClient, authErrorMessage } from '@/lib/auth-client';
import { haptics } from '@/lib/haptics';
import { quickFadeIn, riseIn } from '@/lib/motion';
import { carryOverFirstRun } from '@/lib/first-run';
import { pendingAccount } from '@/lib/pending-account';
import { signInSchema, signUpSchema, type SignUpValues } from '@/schemas/auth';
import { useAppStore } from '@/stores/app';

type Mode = 'signup' | 'signin';
type InputRef = ComponentRef<typeof TextInput>;

export default function AccountScreen() {
	// `email` comes from an invite: it only works for the address it was sent to.
	const params = useLocalSearchParams<{ mode?: 'returning' | 'new'; email?: string }>();
	const keepingPick = useAppStore((s) => !!s.answers.firstPick);
	// The mode lives in the URL, not in state: the onboarding layout reads it to decide whether to
	// draw the progress bar, so switching modes here has to switch it there too.
	const mode: Mode = params.mode === 'returning' ? 'signin' : 'signup';
	const signUp = mode === 'signup';
	const completeOnboarding = useAppStore((s) => s.completeOnboarding);

	const lastName = useRef<InputRef>(null);
	const email = useRef<InputRef>(null);
	const password = useRef<InputRef>(null);

	// One form for both modes; the resolver reads the current mode, so sign-in only checks email and
	// password while sign-up also checks the names.
	const modeRef = useRef<Mode>(mode);
	useEffect(() => {
		modeRef.current = mode;
	}, [mode]);
	const { control, handleSubmit, formState, clearErrors } = useForm<SignUpValues>({
		resolver: (values, context, options) =>
			modeRef.current === 'signup'
				? zodResolver(signUpSchema)(values, context, options)
				: (zodResolver(signInSchema)(values, context, options as never) as unknown as ReturnType<Resolver<SignUpValues>>),
		defaultValues: { firstName: '', lastName: '', email: params.email ?? '', password: '' },
		// Errors appear after the first submit, then update live as you type.
		mode: 'onSubmit',
		reValidateMode: 'onChange',
	});

	// A server-side failure (wrong password, account exists, sign-ups closed), shown above the button.
	const [formError, setFormError] = useState<string | null>(null);

	/** Emails the 6-digit code and opens the code screen, holding the password to sign in after. */
	const toVerify = async (address: string, secret: string, returning: boolean) => {
		const { error } = await authClient.emailOtp.sendVerificationOtp({ email: address, type: 'email-verification' });
		if (error) {
			haptics.warning();
			setFormError(authErrorMessage(error));
			return;
		}
		pendingAccount.set({ email: address, password: secret, returning });
		haptics.success();
		// `fresh` marks a new sign-up, so the code screen carries the onboarding progress bar.
		router.push({ pathname: '/verify', params: returning ? { email: address } : { email: address, fresh: '1' } });
	};

	const submit = handleSubmit(
		async (values) => {
			setFormError(null);
			const address = values.email.trim();
			if (signUp) {
				const { error } = await authClient.signUp.email({
					name: `${values.firstName.trim()} ${values.lastName.trim()}`,
					email: address,
					password: values.password,
				});
				if (error) {
					haptics.warning();
					setFormError(authErrorMessage(error));
					return;
				}
				await toVerify(address, values.password, false);
				return;
			}

			const { error } = await authClient.signIn.email({ email: address, password: values.password, rememberMe: true });
			if (error?.code === 'EMAIL_NOT_VERIFIED') return toVerify(address, values.password, true);
			if (error) {
				haptics.warning();
				setFormError(authErrorMessage(error));
				return;
			}
			haptics.success();
			await carryOverFirstRun(); // A pick or invite from before signing in still counts.
			completeOnboarding(); // Returning players skip setup; the root guard takes them to Home.
		},
		() => haptics.warning()
	);

	// A second tap can reach JS before the button re-renders as disabled (or before the native
	// SwiftUI button hears about it), and sign-up would then send the account twice: the second
	// answer, "already exists", would show over a successful sign-up. Send each submit once.
	const submitting = useRef(false);
	const submitOnce = async () => {
		if (submitting.current) return;
		submitting.current = true;
		try {
			await submit();
		} finally {
			submitting.current = false;
		}
	};

	const switchMode = () => {
		haptics.tap();
		clearErrors();
		setFormError(null);
		router.setParams({ mode: signUp ? 'returning' : 'new' });
	};

	const socialSoon = (provider: string) => {
		haptics.tap();
		toast(`${provider} sign-in is coming`, { description: 'Use your email and a password for now.' });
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
					{/* The onboarding progress bar sits here (drawn by the layout). */}
					<View style={LOGO_SIZE} />
				</View>

				<KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
					<ScrollView contentContainerClassName="gap-6 px-7 pt-8 pb-6" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
						<Animated.View key={mode} entering={quickFadeIn} className="items-center gap-2">
							<Text accessibilityRole="header" className="font-display-regular text-center text-[28px] leading-[33px] tracking-[-0.2px] text-white uppercase">
								{signUp ? (keepingPick ? 'Keep your pick' : 'Create your account') : 'Sign in to your account'}
							</Text>
							<Text className="text-center text-[15px] leading-6 text-white/70">
								{signUp ? 'Already have an account? ' : 'Don’t have an account? '}
								<Text className="font-body-semibold text-mint text-[15px]" onPress={switchMode} accessibilityRole="link">
									{signUp ? 'Sign in' : 'Sign up for free'}
								</Text>
							</Text>
						</Animated.View>

						<Animated.View entering={riseIn(80, 8)} className="gap-4">
							{signUp ? (
								<View className="flex-row gap-3">
									<View className="flex-1">
										<Controller
											control={control}
											name="firstName"
											render={({ field, fieldState }) => (
												<GlassField
													label="First name"
													autoComplete="given-name"
													textContentType="givenName"
													returnKeyType="next"
													onSubmitEditing={() => lastName.current?.focus()}
													value={field.value}
													onChangeText={field.onChange}
													onBlur={field.onBlur}
													error={fieldState.error?.message}
												/>
											)}
										/>
									</View>
									<View className="flex-1">
										<Controller
											control={control}
											name="lastName"
											render={({ field, fieldState }) => (
												<GlassField
													ref={lastName}
													label="Last name"
													autoComplete="family-name"
													textContentType="familyName"
													returnKeyType="next"
													onSubmitEditing={() => email.current?.focus()}
													value={field.value}
													onChangeText={field.onChange}
													onBlur={field.onBlur}
													error={fieldState.error?.message}
												/>
											)}
										/>
									</View>
								</View>
							) : null}

							<Controller
								control={control}
								name="email"
								render={({ field, fieldState }) => (
									<GlassField
										ref={email}
										label="Email"
										keyboardType="email-address"
										autoCapitalize="none"
										autoCorrect={false}
										autoComplete="email"
										textContentType="emailAddress"
										returnKeyType="next"
										onSubmitEditing={() => password.current?.focus()}
										value={field.value}
										onChangeText={field.onChange}
										onBlur={field.onBlur}
										error={fieldState.error?.message}
									/>
								)}
							/>
							<Controller
								control={control}
								name="password"
								render={({ field, fieldState }) => (
									<GlassField
										ref={password}
										password
										label="Password"
										placeholder={signUp ? 'At least 8 characters' : undefined}
										autoComplete={signUp ? 'new-password' : 'current-password'}
										textContentType={signUp ? 'newPassword' : 'password'}
										returnKeyType="go"
										onSubmitEditing={() => void submitOnce()}
										value={field.value}
										onChangeText={field.onChange}
										onBlur={field.onBlur}
										error={fieldState.error?.message}
									/>
								)}
							/>
							{signUp ? null : (
								<Pressable
									accessibilityRole="link"
									hitSlop={8}
									// The website's reset flow: it emails a link that opens the reset page.
								onPress={() => void WebBrowser.openBrowserAsync(`${API_URL}/auth/request-password-reset`)}
									className="self-start active:opacity-60"
								>
									<Text className="text-[14px] text-white/70">
										Forgot your password? <Text className="font-body-semibold text-mint text-[14px]">Reset it here</Text>
									</Text>
								</Pressable>
							)}
						</Animated.View>

						<Animated.View entering={riseIn(140, 8)} className="gap-5">
							{formError ? (
								<Text accessibilityRole="alert" accessibilityLiveRegion="polite" className="-mb-1 text-center text-[14px] leading-5" style={{ color: '#FF8A8A' }}>
									{formError}
								</Text>
							) : null}
							<NativeButton
								scheme="dark"
								label={formState.isSubmitting ? (signUp ? 'Creating account…' : 'Signing in…') : signUp ? 'Create account' : 'Sign in'}
								disabled={formState.isSubmitting}
								onPress={() => void submitOnce()}
							/>

							{FEATURES.socialSignIn ? (
								<>
									<View className="flex-row items-center gap-3" accessibilityElementsHidden>
										<View className="h-px flex-1 bg-white/15" />
										<Text className="text-[13px] text-white/55">or</Text>
										<View className="h-px flex-1 bg-white/15" />
									</View>

									<View className="gap-2.5">
										<AppleButton onPress={() => socialSoon('Apple')} />
										<GoogleButton onPress={() => socialSoon('Google')} />
									</View>
								</>
							) : null}

							<Text className="px-4 text-center text-[12px] leading-[17px] text-white/50">
								By continuing you agree to the{' '}
								<Text accessibilityRole="link" className="text-[12px] text-white/80 underline" onPress={() => void WebBrowser.openBrowserAsync(`${API_URL}/terms`)}>
									Terms of Service
								</Text>{' '}
								and{' '}
								<Text accessibilityRole="link" className="text-[12px] text-white/80 underline" onPress={() => void WebBrowser.openBrowserAsync(`${API_URL}/privacy`)}>
									Privacy Policy
								</Text>
								.
							</Text>
						</Animated.View>
					</ScrollView>
				</KeyboardAvoidingView>
			</SafeAreaView>
		</View>
	);
}
