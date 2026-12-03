/**
 * Jest (component and unit tests). Run with `pnpm test`.
 * Docs: https://docs.expo.dev/develop/unit-testing/ (jest-expo preset, pnpm transform pattern)
 * and https://docs.swmansion.com/react-native-reanimated/docs/guides/testing/ (resolver).
 */
/** @type {import('jest').Config} */
module.exports = {
	preset: 'jest-expo',
	// Reanimated 4 + Worklets: load their web implementations in Jest instead of the native ones, via a
	// pnpm-safe copy of Reanimated's resolver (see jest.resolver.js). It replaces the React Native
	// preset's resolver, whose only job (packageFilter) Jest 30 dropped; see jest-expo's preset.
	resolver: '<rootDir>/jest.resolver.js',
	setupFilesAfterEnv: ['<rootDir>/jest.setup.tsx'],
	// pnpm layout from the Expo docs, plus the ESM / untranspiled packages this app ships.
	transformIgnorePatterns: [
		'node_modules/(?!(.pnpm|(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|standard-navigation|lucide-react-native|@rn-primitives/.*|sonner-native|uniwind|better-auth|@better-auth/.*|@shopify/.*))',
	],
	// Merged ahead of the preset's mappers (which add tsconfig's `@/*` → src). tsconfig also maps
	// `@/assets/*` to the root assets folder, which the preset's single alias would send to src/.
	// lucide's React Native entry is an `.mjs` file the preset's transform skips; use its CommonJS build.
	moduleNameMapper: {
		'^@/assets/(.*)$': '<rootDir>/assets/$1',
		'^lucide-react-native$': require.resolve('lucide-react-native'),
	},
	// Tests live next to the code they cover, in `__tests__` folders, named `*.test.ts(x)`.
	testMatch: ['<rootDir>/src/**/__tests__/**/*.test.[jt]s?(x)'],
	clearMocks: true,
};
