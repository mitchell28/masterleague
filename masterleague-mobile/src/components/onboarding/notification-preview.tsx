/**
 * "Never miss a deadline": an animated lock screen. A frosted panel shows today's date and the live
 * time, and Master League notifications slide in one after another and stack (newest on top, older
 * one easing down and the oldest fading out), using the user's club and rival. A calm continuous feed
 * with eased timing, no bounce. Reduce Motion: two shown, no animation.
 */
import { format } from 'date-fns';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeOut, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { Text } from '@/components/ui/text';
import { EASE, riseIn } from '@/lib/motion';

type Props = { clubName: string | null; rivalName: string | null };

type Note = { id: string; title: string; body: string; time: string };

const ARRIVE_EVERY = 2200;

export function NotificationPreview({ clubName, rivalName }: Props) {
	const { theme } = useUniwind();
	const light = theme === 'light';
	const reduceMotion = useReducedMotion();
	const [now, setNow] = useState(() => new Date());
	const fixture = clubName && rivalName ? `${clubName} v ${rivalName}` : 'this weekend’s big game';

	const notes: Note[] = [
		{ id: 'lock', title: 'Gameweek 12 locks in 2 hours', body: `You haven’t predicted ${fixture} yet.`, time: 'now' },
		{ id: 'kickoff', title: 'Kick-off in 30 minutes', body: `${fixture}. Your pick: 2–1.`, time: '1h ago' },
		{ id: 'rank', title: 'You’re up to 3rd', body: '+3 for an exact score. Your league just updated.', time: '2h ago' },
	];

	// A continuous feed: every few seconds the next reminder slides in on top and the oldest fades
	// out, cycling through the three. `arrivals` counts how many have arrived so far.
	const [arrivals, setArrivals] = useState(reduceMotion ? 2 : 0);
	useEffect(() => {
		if (reduceMotion) return;
		const id = setTimeout(() => setArrivals((n) => n + 1), arrivals === 0 ? 500 : ARRIVE_EVERY);
		return () => clearTimeout(id);
	}, [arrivals, reduceMotion]);

	useEffect(() => {
		const id = setInterval(() => setNow(new Date()), 30_000);
		return () => clearInterval(id);
	}, []);

	// The two most recent arrivals, newest on top. Keys include the arrival number so a repeat slides in again.
	const visible = [arrivals - 1, arrivals - 2]
		.filter((n) => n >= 0)
		.map((n) => ({ note: notes[n % notes.length]!, key: `${n}` }));

	return (
		<View className="px-6">
			<View
				className="h-[300px] overflow-hidden rounded-[32px] border px-3 pt-5"
				style={{ backgroundColor: light ? '#FFFFFFB3' : '#FFFFFF0D', borderColor: light ? '#0000000F' : '#FFFFFF1A' }}
				accessible
				accessibilityLabel="Example lock screen with Master League reminders"
			>
				<View className="items-center pb-4">
					<Text className="font-body-semibold text-muted-foreground text-[13px]">{format(now, 'EEEE d MMMM')}</Text>
					<Text className="text-foreground text-[56px] leading-[62px] font-light tracking-[-1px]" style={{ fontFamily: 'System', fontWeight: '300' }}>
						{format(now, 'h:mm')}
					</Text>
				</View>

				<View className="gap-2">
					{visible.map(({ note, key }, i) => (
						<Animated.View
							key={key}
							entering={reduceMotion ? undefined : riseIn(0, -18)}
							exiting={reduceMotion ? undefined : FadeOut.duration(220)}
							layout={reduceMotion ? undefined : LinearTransition.duration(320).easing(EASE)}
						>
							{/* Resting depth on an inner view so it doesn't fight the entrance animation. */}
							<View style={{ opacity: i === 0 ? 1 : i === 1 ? 0.85 : 0.7, transform: [{ scale: 1 - i * 0.025 }] }}>
								<NoteCard note={{ ...note, time: i === 0 ? 'now' : '2m ago' }} light={light} />
							</View>
						</Animated.View>
					))}
				</View>
			</View>
		</View>
	);
}

function NoteCard({ note, light }: { note: Note; light: boolean }) {
	return (
		<View
			className="flex-row gap-3 rounded-[22px] border p-3"
			style={{ backgroundColor: light ? '#FFFFFFE6' : '#FFFFFF1F', borderColor: light ? '#0000000A' : '#FFFFFF14' }}
		>
			<View className="bg-navy size-10 items-center justify-center rounded-xl">
				<Image source={require('@/assets/brand/masterleague.svg')} style={{ width: 30, height: 15 }} contentFit="contain" />
			</View>
			<View className="flex-1">
				<View className="flex-row items-center justify-between">
					<Text className="font-body-semibold text-foreground text-[14px]" numberOfLines={1}>
						{note.title}
					</Text>
					<Text className="text-muted-foreground text-[12px]">{note.time}</Text>
				</View>
				<Text className="text-muted-foreground text-[13px] leading-[18px]" numberOfLines={2}>
					{note.body}
				</Text>
			</View>
		</View>
	);
}
