/**
 * Native SwiftUI settings (Expo UI Form), like the iOS Settings app, over the app's green scene:
 * your leagues (each opens its table), deadline reminders, Master League Pro (when switched on in
 * constants/features.ts), account (sign out, delete account) and about (version, privacy, terms).
 * The reminders switch shows the real notification permission. Switching it on asks iOS (or opens
 * Settings if iOS won't ask again) and plans the next reminder. iOS only lets you turn it off in
 * Settings, so switching it off goes there. Replay onboarding is for development builds only.
 */
import Constants from 'expo-constants';
import { Host } from '@expo/ui';
import { Button, Form, HStack, Image, LabeledContent, Picker, Section, Spacer, Text, Toggle } from '@expo/ui/swift-ui';
import {
	accessibilityHidden,
	accessibilityIdentifier,
	accessibilityLabel,
	controlSize,
	font,
	foregroundStyle,
	listRowBackground,
	listRowInsets,
	padding,
	pickerStyle,
	scrollContentBackground,
	tag,
	tint,
} from '@expo/ui/swift-ui/modifiers';
import * as Notifications from 'expo-notifications';
import { router, useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useUniwind } from 'uniwind';

import { FEATURES } from '@/constants/features';
import type { AppLeague } from '@/lib/api-types';
import { API_URL, authClient } from '@/lib/auth-client';
import { haptics } from '@/lib/haptics';
import { planDeadlineReminder } from '@/lib/reminders';
import { confirmDeleteAccount, confirmSignOut } from '@/lib/sign-out';
import { ink } from '@/lib/theme';
import { useGameweekView } from '@/lib/use-gameweek-view';
import { useAppStore, type ThemePreference } from '@/stores/app';

export function SettingsForm({ leagues }: { leagues: AppLeague[] }) {
	const resetOnboarding = useAppStore((s) => s.resetOnboarding);
	const themePreference = useAppStore((s) => s.theme);
	const setTheme = useAppStore((s) => s.setTheme);
	const { theme } = useUniwind();
	const scheme = theme === 'light' ? 'light' : 'dark';
	const c = ink[scheme];
	const MUTED = c.soft;
	const RED = c.danger;
	const setAnswer = useAppStore((s) => s.setAnswer);
	const email = authClient.useSession().data?.user.email;
	const gw = useGameweekView();
	const reminders = useNotificationsGranted();
	// Translucent rows so the scene shows through, like the glass fields on sign-in.
	const row = listRowBackground(c.row);
	// Icons sit beside a text label, so VoiceOver reads the label only.
	const decorative = accessibilityHidden(true);

	const setReminders = async (on: boolean) => {
		haptics.tap();
		if (!on) {
			void Linking.openSettings();
			return;
		}
		const result = await Notifications.requestPermissionsAsync();
		if (result.status === 'granted') {
			reminders.set(true);
			setAnswer('notifications', 'granted');
			haptics.success();
			await planDeadlineReminder({ week: gw.week, unpicked: gw.open.filter((f) => !gw.pick(f.id)) }).catch(() => {});
		} else if (!result.canAskAgain) {
			void Linking.openSettings();
		}
	};

	return (
		<Host style={{ flex: 1 }} useViewportSizeMeasurement colorScheme={scheme}>
			<Form modifiers={[tint(c.accent), scrollContentBackground('hidden')]}>
				{leagues.length ? (
					<Section title="Your leagues">
						{leagues.map((league) => (
							<Button
								key={league.id}
								modifiers={[row, accessibilityIdentifier(`settings-league-${league.id}`)]}
								onPress={() => {
									haptics.tap();
									router.push({ pathname: '/league/[id]', params: { id: league.id } });
								}}
							>
								<HStack spacing={12}>
									<Image
										systemName={league.isMain ? 'trophy.fill' : 'person.3.fill'}
										size={16}
										color={c.accent}
										modifiers={[decorative]}
									/>
									<Text modifiers={[foregroundStyle(c.text)]}>{league.name}</Text>
									<Spacer />
									<Text modifiers={[foregroundStyle(MUTED)]}>
										{league.position ? `#${league.position} of ${league.players}` : `${league.players} players`}
									</Text>
									<Image systemName="chevron.right" size={13} color={c.faint} modifiers={[decorative]} />
								</HStack>
							</Button>
						))}
					</Section>
				) : null}

				<Section
					title="Notifications"
					footer={
						<Text>
							{reminders.on
								? 'One reminder two hours before a match you haven’t called locks. Turn it off in iOS Settings.'
								: 'Get one reminder two hours before a match you haven’t called locks.'}
						</Text>
					}
				>
					<Toggle
						modifiers={[row, accessibilityLabel('Deadline reminders'), accessibilityIdentifier('settings-reminders')]}
						label="Deadline reminders"
						systemImage="bell.badge"
						isOn={reminders.on}
						onIsOnChange={(on) => void setReminders(on)}
					/>
				</Section>

				{FEATURES.leaguePro ? (
				<Section title="Master League Pro" footer={<Text>Run your own league with up to 25 mates. Free for 14 days.</Text>}>
					<Button
						modifiers={[row, accessibilityIdentifier('settings-pro')]}
						onPress={() => {
							haptics.tap();
							router.push('/paywall');
						}}
					>
						<HStack spacing={12}>
							<Image systemName="crown.fill" size={16} color={c.accent} modifiers={[decorative]} />
							<Text modifiers={[foregroundStyle(c.text)]}>Start your own league</Text>
							<Spacer />
							<Image systemName="chevron.right" size={13} color={c.faint} modifiers={[decorative]} />
						</HStack>
					</Button>
				</Section>
				) : null}

				<Section title="Appearance">
					<Picker<ThemePreference>
						label="Theme"
						selection={themePreference}
						onSelectionChange={(value) => {
							haptics.tick();
							setTheme(value);
						}}
						// The segmented control is its own glass pill, so its row is clear and edge to edge: no pill-in-a-box.
						modifiers={[
							pickerStyle('segmented'),
							controlSize('large'),
							listRowBackground('#00000000'),
							listRowInsets({ top: 0, leading: 0, bottom: 0, trailing: 0 }),
							accessibilityIdentifier('settings-theme'),
						]}
					>
						<Text modifiers={[tag('system')]}>System</Text>
						<Text modifiers={[tag('light')]}>Light</Text>
						<Text modifiers={[tag('dark')]}>Dark</Text>
					</Picker>
				</Section>

				<Section title="Account">
					<LabeledContent label="Email" modifiers={[row]}>
						<Text modifiers={[foregroundStyle(MUTED)]}>{email ?? ''}</Text>
					</LabeledContent>
					<Button
						modifiers={[row, tint(RED), accessibilityIdentifier('settings-sign-out')]}
						role="destructive"
						onPress={() => {
							haptics.press();
							confirmSignOut();
						}}
					>
						<HStack spacing={12}>
							<Image systemName="rectangle.portrait.and.arrow.right" size={16} color={RED} modifiers={[decorative]} />
							<Text modifiers={[foregroundStyle(RED)]}>Sign out</Text>
						</HStack>
					</Button>
					<Button
						modifiers={[row, tint(RED), accessibilityIdentifier('settings-delete-account')]}
						role="destructive"
						onPress={() => {
							haptics.press();
							confirmDeleteAccount();
						}}
					>
						<HStack spacing={12}>
							<Image systemName="trash" size={16} color={RED} modifiers={[decorative]} />
							<Text modifiers={[foregroundStyle(RED)]}>Delete account</Text>
						</HStack>
					</Button>
				</Section>

				{__DEV__ ? (
					<Section title="Development" footer={<Text>Runs the welcome and setup flow again.</Text>}>
						<Button
							modifiers={[row]}
							label="Replay onboarding"
							systemImage="arrow.counterclockwise"
							onPress={() => {
								haptics.press();
								resetOnboarding();
								router.replace('/welcome');
							}}
						/>
					</Section>
				) : null}

				{/* The footer's bottom padding lets the last rows scroll clear of the floating tab bar. */}
				<Section title="About" footer={<Text modifiers={[padding({ bottom: 110 })]}>Master League · masterleague.app</Text>}>
					<LabeledContent label="Version" modifiers={[row]}>
						<Text modifiers={[foregroundStyle(MUTED), font({ design: 'monospaced', size: 15 })]}>
							{Constants.expoConfig?.version ?? '1.0.0'}
						</Text>
					</LabeledContent>
					{(
						[
							['Privacy Policy', '/privacy', 'hand.raised'],
							['Terms of Service', '/terms', 'doc.text'],
						] as const
					).map(([label, path, symbol]) => (
						<Button
							key={path}
							modifiers={[row, accessibilityIdentifier(`settings-${path.slice(1)}`)]}
							onPress={() => {
								haptics.tap();
								void WebBrowser.openBrowserAsync(`${API_URL}${path}`);
							}}
						>
							<HStack spacing={12}>
								<Image systemName={symbol} size={16} color={c.accent} modifiers={[decorative]} />
								<Text modifiers={[foregroundStyle(c.text)]}>{label}</Text>
								<Spacer />
								<Image systemName="arrow.up.right" size={13} color={c.faint} modifiers={[decorative]} />
							</HStack>
						</Button>
					))}
				</Section>
			</Form>
		</Host>
	);
}

/** Whether notifications are allowed, re-checked each time Settings is shown or the app returns. */
function useNotificationsGranted() {
	const [on, setOn] = useState(false);
	useFocusEffect(
		useCallback(() => {
			let live = true;
			const check = () =>
				void Notifications.getPermissionsAsync()
					.then((p) => live && setOn(p.status === 'granted'))
					.catch(() => {});
			check();
			const sub = AppState.addEventListener('change', (state) => state === 'active' && check());
			return () => {
				live = false;
				sub.remove();
			};
		}, [])
	);
	return { on, set: setOn };
}
