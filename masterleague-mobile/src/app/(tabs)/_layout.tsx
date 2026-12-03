import { NativeTabs } from 'expo-router/native-tabs';
import { useUniwind } from 'uniwind';

import { usePredictionAutosave } from '@/lib/autosave';
import { useDeadlineReminder } from '@/lib/reminders';
import { brand } from '@/lib/theme';

/** Native tab bar (Liquid Glass on iOS), tinted mint like the references' active pill. */
export default function TabsLayout() {
	const { theme } = useUniwind();
	// Picks save themselves from any tab; running it here means exactly one autosaver.
	usePredictionAutosave();
	useDeadlineReminder();
	return (
		<NativeTabs tintColor={theme === 'light' ? brand.mintDeep : brand.mint} minimizeBehavior="onScrollDown">
			<NativeTabs.Trigger name="index">
				<NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
				<NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="predict">
				<NativeTabs.Trigger.Icon sf={{ default: 'soccerball', selected: 'soccerball' }} md="sports_soccer" />
				<NativeTabs.Trigger.Label>Predict</NativeTabs.Trigger.Label>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="leaderboard">
				<NativeTabs.Trigger.Icon sf={{ default: 'trophy', selected: 'trophy.fill' }} md="leaderboard" />
				<NativeTabs.Trigger.Label>Leaderboard</NativeTabs.Trigger.Label>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="settings">
				<NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} md="settings" />
				<NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
			</NativeTabs.Trigger>
		</NativeTabs>
	);
}
