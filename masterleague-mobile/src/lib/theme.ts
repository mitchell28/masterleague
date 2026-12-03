import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';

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
			background: brand.light,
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
