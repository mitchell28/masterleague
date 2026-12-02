/** Native SwiftUI settings (Expo UI Form), like the iOS Settings app. Follows the app theme. */
import Constants from 'expo-constants';
import { Host } from '@expo/ui';
import { Button, Form, LabeledContent, Picker, Section, Text } from '@expo/ui/swift-ui';
import { listRowBackground, pickerStyle, scrollContentBackground, tag, tint } from '@expo/ui/swift-ui/modifiers';
import { router } from 'expo-router';
import { useUniwind } from 'uniwind';

import { authClient } from '@/lib/auth-client';
import { haptics } from '@/lib/haptics';
import { signOut } from '@/lib/sign-out';
import { brand } from '@/lib/theme';
import { useAppStore, type ThemePreference } from '@/stores/app';

export function SettingsForm() {
	const { theme: active } = useUniwind();
	const theme = useAppStore((s) => s.theme);
	const setTheme = useAppStore((s) => s.setTheme);
	const resetOnboarding = useAppStore((s) => s.resetOnboarding);
	const email = authClient.useSession().data?.user.email;
	const light = active === 'light';
	// Our card colour for rows, so the form sits on the app's background instead of system black.
	// Matches the frosted GlassCard fill (not navy, which clashed with the ink backdrop).
	const row = listRowBackground(light ? '#FFFFFF' : '#FFFFFF12');

	return (
		<Host style={{ flex: 1 }} useViewportSizeMeasurement colorScheme={active === 'light' ? 'light' : 'dark'}>
			<Form modifiers={[tint(light ? brand.mintDeep : brand.mint), scrollContentBackground('hidden')]}>
				<Section title="Appearance">
					<Picker<ThemePreference>
						label="Theme"
						selection={theme}
						onSelectionChange={(value) => {
							haptics.tick();
							setTheme(value);
						}}
						modifiers={[pickerStyle('segmented'), row]}
					>
						<Text modifiers={[tag('system')]}>System</Text>
						<Text modifiers={[tag('light')]}>Light</Text>
						<Text modifiers={[tag('dark')]}>Dark</Text>
					</Picker>
				</Section>
				<Section title="Account">
					<LabeledContent label="Email" modifiers={[row]}>
						<Text>{email ?? ''}</Text>
					</LabeledContent>
					<Button
						modifiers={[row]}
						role="destructive"
						label="Sign out"
						systemImage="rectangle.portrait.and.arrow.right"
						onPress={() => {
							haptics.press();
							void signOut();
						}}
					/>
				</Section>
				<Section title="Testing" footer={<Text>Runs the welcome and setup flow again.</Text>}>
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
				<Section title="About">
					<LabeledContent label="Version" modifiers={[row]}>
						<Text>{Constants.expoConfig?.version ?? '1.0.0'}</Text>
					</LabeledContent>
				</Section>
			</Form>
		</Host>
	);
}
