import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { NotificationPreview } from '@/components/onboarding/notification-preview';
import { OnboardingShell } from '@/components/onboarding/onboarding-shell';
import { clubById } from '@/constants/clubs';
import { STEP_COPY } from '@/constants/onboarding';
import { haptics } from '@/lib/haptics';
import { useAppStore } from '@/stores/app';

/**
 * Permission priming before the system prompt. The button says what happens, never "Allow"
 * (App Store guideline 5.1.1(iv)), and "Not now" skips the system prompt entirely.
 */
export function NotificationsStep() {
	const answers = useAppStore((s) => s.answers);
	const setAnswer = useAppStore((s) => s.setAnswer);
	const club = clubById(answers.clubId);
	const rival = clubById(answers.rivalIds[0]);

	const toPaywall = () => router.push('/paywall');

	return (
		<OnboardingShell
			step="notifications"
			{...STEP_COPY.notifications}
			primaryLabel="Turn on reminders"
			onPrimary={async () => {
				try {
					const { status } = await Notifications.requestPermissionsAsync();
					setAnswer('notifications', status === 'granted' ? 'granted' : 'denied');
					if (status === 'granted') haptics.success();
				} catch {
					setAnswer('notifications', 'denied');
				}
				toPaywall();
			}}
			secondaryLabel="Not now"
			onSecondary={() => {
				setAnswer('notifications', 'skipped');
				toPaywall();
			}}
		>
			<NotificationPreview clubName={club?.name ?? null} rivalName={rival?.name ?? null} />
		</OnboardingShell>
	);
}
