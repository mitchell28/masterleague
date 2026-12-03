/** Small pieces shared by the Home hero designs: the ticking clock, time maths and a few surfaces. */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useUniwind } from 'uniwind';

import { Glass, GLASS_RIM } from '@/components/glass';
import { Text } from '@/components/ui/text';
import { useInk } from '@/lib/theme';

/** The current time, refreshed every `everyMs`. */
export function useNow(everyMs: number) {
	const [now, setNow] = useState(() => new Date());
	useEffect(() => {
		const id = setInterval(() => setNow(new Date()), everyMs);
		return () => clearInterval(id);
	}, [everyMs]);
	return now;
}

export function parts(lock: Date | null, now: Date) {
	const total = lock ? Math.max(0, Math.floor((lock.getTime() - now.getTime()) / 1000)) : 0;
	return {
		d: Math.floor(total / 86400),
		h: Math.floor((total % 86400) / 3600),
		m: Math.floor((total % 3600) / 60),
		s: total % 60,
	};
}

/** "2d 4h", "8h 20m", "12m". */
export function short(lock: Date | null, now: Date) {
	const { d, h, m } = parts(lock, now);
	if (d > 0) return `${d}d ${h}h`;
	if (h > 0) return `${h}h ${m}m`;
	return `${m}m`;
}


export function Eyebrow({ children, mint = false }: { children: string; mint?: boolean }) {
	const c = useInk();
	return (
		<Text className="font-body-semibold text-[13px] tracking-[1.2px] uppercase" style={{ color: mint ? c.accent : c.soft }}>
			{children}
		</Text>
	);
}

export function GlassBox({ children, radius = 24, className }: { children: React.ReactNode; radius?: number; className?: string }) {
	const { theme } = useUniwind();
	return (
		<View
			className={className}
			style={{ borderRadius: radius, borderWidth: StyleSheet.hairlineWidth, borderColor: theme === 'light' ? GLASS_RIM.light : GLASS_RIM.dark }}
		>
			<Glass radius={radius} />
			{children}
		</View>
	);
}

