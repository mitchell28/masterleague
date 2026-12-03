/**
 * Deadline reminders: the "one nudge before each gameweek locks" promised in onboarding. A single
 * local notification, two hours before the next match you haven't called locks, and only while
 * something is still unpicked. It is re-planned whenever your picks or the fixtures change (and
 * when reminders are switched on), so predicting everything cancels it. Local notifications work in
 * Expo Go; no push server needed.
 */
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import type { MatchFixture } from '@/lib/fixtures';
import { useGameweekView } from '@/lib/use-gameweek-view';

const ID = 'deadline-reminder';
const LEAD_MS = 2 * 60 * 60 * 1000;

// Show the reminder even if the app happens to be open when it fires.
Notifications.setNotificationHandler({
	handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

type Plan = { week: number | null; unpicked: MatchFixture[] };

export async function planDeadlineReminder({ week, unpicked }: Plan) {
	await Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
	const { status } = await Notifications.getPermissionsAsync();
	if (status !== 'granted' || unpicked.length === 0) return;

	const first = [...unpicked].sort((a, b) => a.closesAt.getTime() - b.closesAt.getTime())[0];
	const at = first.closesAt.getTime() - LEAD_MS;
	if (at < Date.now() + 60_000) return;

	const others = unpicked.length - 1;
	await Notifications.scheduleNotificationAsync({
		identifier: ID,
		content: {
			title: `${first.home.name} v ${first.away.name} locks in 2 hours`,
			body:
				others > 0
					? `Get your score in, and ${others} more ${others === 1 ? 'match' : 'matches'}${week ? ` in Gameweek ${week}` : ''}.`
					: 'It’s the last one you haven’t called. Get your score in.',
		},
		trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at) },
	});
}

/** Keeps the reminder in step with the current gameweek. Mounted once, in the tabs layout. */
export function useDeadlineReminder() {
	const gw = useGameweekView();
	const unpicked = gw.open.filter((f) => !gw.pick(f.id));
	// A key that changes only when the plan would: which matches are unpicked, and when they lock.
	const key = unpicked.map((f) => `${f.id}@${f.closesAt.getTime()}`).join(',');
	const week = gw.week;
	const ready = !gw.query.isLoading;

	useEffect(() => {
		if (!ready) return;
		void planDeadlineReminder({ week, unpicked }).catch(() => {});
		// `unpicked` is rebuilt every render; `key` captures what matters in it.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [key, week, ready]);
}
