import * as Haptics from 'expo-haptics';

/** Small wrappers so every screen uses the same feel. Haptics fail silently where unsupported. */
export const haptics = {
	tap: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
	press: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
	tick: () => void Haptics.selectionAsync().catch(() => {}),
	success: () =>
		void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
	warning: () =>
		void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
};
