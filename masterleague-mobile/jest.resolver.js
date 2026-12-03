/**
 * Reanimated's Jest resolver (react-native-reanimated/jest/resolver), made safe for pnpm.
 *
 * The official resolvers decide "is this inside react-native-worklets / react-native-reanimated?" by
 * searching the whole directory path. pnpm's store folder for Reanimated is named
 * `react-native-reanimated@x_react-native-worklets@y_…`, so every Reanimated file looked like a
 * Worklets file and got the web build (which crashes on `window.matchMedia`). Here the check uses only
 * the package the file really lives in (the last `node_modules/<name>` in its path).
 */
const WEB_ONLY_IN_JEST = new Set([
	'initializers',
	'mutables',
	'mappers',
	'ConfigHelper',
	'UpdateLayoutAnimations',
	'useAnimatedRef',
	'useAnimatedStyle',
	'WorkletEventHandler',
	'JSPropsUpdater',
	'updateProps',
	'util',
	'css/component/AnimatedComponent',
]);

/** The package a directory belongs to, e.g. "react-native-reanimated" or "@scope/name". */
function packageOf(dir) {
	const parts = dir.split(/[\\/]node_modules[\\/]/);
	if (parts.length < 2) return null;
	const rest = parts[parts.length - 1].split(/[\\/]/);
	return rest[0].startsWith('@') ? `${rest[0]}/${rest[1]}` : rest[0];
}

const withoutNative = (options) => ({ ...options, extensions: options.extensions?.filter((ext) => !ext.includes('native')) });

/** @type {import('jest-resolve').SyncResolver} */
module.exports = (request, options) => {
	const pkg = packageOf(options.basedir);

	// Reanimated: a few modules must use their web versions under Jest.
	if (pkg === 'react-native-reanimated' && request.startsWith('.')) {
		const basename = request.split('/').pop();
		const webOnly = [...WEB_ONLY_IN_JEST].some((entry) => (entry.includes('/') ? request.endsWith(entry) : basename === entry));
		if (webOnly) return options.defaultResolver(request, withoutNative(options));
	}

	// Worklets: always the web build under Jest.
	if (pkg === 'react-native-worklets' || request === 'react-native-worklets' || request.startsWith('react-native-worklets/')) {
		return options.defaultResolver(request, withoutNative(options));
	}

	return options.defaultResolver(request, options);
};
