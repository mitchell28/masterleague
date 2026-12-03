/** The player's initials in a glassy circle with a mint rim, for Home's header and Settings. */
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { brand } from '@/lib/theme';

export function initials(name: string | null | undefined) {
	const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
	if (!parts.length) return '?';
	return ((parts[0][0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '')).toUpperCase();
}

export function Avatar({ name, size = 40 }: { name: string | null | undefined; size?: number }) {
	return (
		<View
			className="items-center justify-center rounded-full border"
			style={{ width: size, height: size, backgroundColor: 'rgba(49,255,154,0.12)', borderColor: 'rgba(49,255,154,0.45)' }}
		>
			<Text className="font-display-bold" style={{ color: brand.mint, fontSize: size * 0.36, lineHeight: size * 0.44 }}>
				{initials(name)}
			</Text>
		</View>
	);
}
