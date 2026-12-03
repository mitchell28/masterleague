import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import { useUniwind } from 'uniwind';

/** Brand colours for places that need a JS value (gradients, navigation, status bar). Mirrors global.css. */
export const brand = {
	navy: '#101828',
	navySurface: '#1A2230',
	navyRaised: '#262E3D',
	navyLine: '#353D4D',
	mint: '#31FF9A',
	mintInk: '#002815',
	mintDeep: '#00A256',
	sky: '#659DFB',
	chalk: '#EEF2F9',
	chalkMuted: '#9FA8B8',
	light: '#F2F2F7',
	/** Opal-style grounds. */
	ink: '#07090B',
	inkCard: '#14171A',
	text: '#F5F5F7',
	textMuted: '#8E8E93',
} as const;

export const navTheme: Record<'light' | 'dark', Theme> = {
	light: {
		...DefaultTheme,
		colors: {
			...DefaultTheme.colors,
			// The light scene's base colour (shaders/backdrop.tsx), shown behind screen transitions.
			background: '#E2F0E9',
			card: '#FFFFFF',
			text: '#0B0B0D',
			border: '#0000000F',
			primary: brand.mintDeep,
			notification: brand.mint,
		},
	},
	dark: {
		...DarkTheme,
		colors: {
			...DarkTheme.colors,
			// The welcome scene's base colour, shown for a moment behind screen transitions.
			background: '#0A2019',
			card: brand.inkCard,
			text: brand.text,
			border: '#FFFFFF17',
			primary: brand.mint,
			notification: brand.mint,
		},
	},
};

/**
 * Colours for things drawn on the app's scene that can't take a class name (icons, hairlines,
 * pills, native rows). Light mode uses near-black ink and the deep mint, since mint is too light
 * to read on white.
 */
export const ink = {
	dark: {
		text: '#FFFFFF',
		soft: 'rgba(255,255,255,0.7)',
		faint: 'rgba(255,255,255,0.35)',
		hairline: 'rgba(255,255,255,0.22)',
		divider: 'rgba(255,255,255,0.14)',
		chip: 'rgba(255,255,255,0.1)',
		row: '#FFFFFF14',
		accent: brand.mint,
		accentSoft: 'rgba(49,255,154,0.16)',
		danger: '#FF6B6B',
	},
	light: {
		text: '#0B0B0D',
		soft: 'rgba(11,11,13,0.62)',
		faint: 'rgba(11,11,13,0.3)',
		hairline: 'rgba(11,11,13,0.14)',
		divider: 'rgba(11,11,13,0.08)',
		chip: 'rgba(11,11,13,0.06)',
		row: '#FFFFFFB3',
		accent: brand.mintDeep,
		accentSoft: 'rgba(0,162,86,0.12)',
		danger: '#E5372C',
	},
} as const;

export type Ink = (typeof ink)['dark' | 'light'];

/** The ink for the current theme (respects a ScopedTheme). */
export function useInk(): Ink {
	const { theme } = useUniwind();
	return ink[theme === 'light' ? 'light' : 'dark'];
}
