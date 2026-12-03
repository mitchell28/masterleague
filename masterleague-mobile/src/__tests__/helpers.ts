/** Shared test helpers (not a test file: jest.config.js only runs `*.test.ts(x)`). */
import { act } from '@testing-library/react-native';

/** A promise the test settles by hand, to hold a request "in flight". */
export function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((r) => (resolve = r));
	return { promise, resolve };
}

type HostElement = { props: Record<string, unknown> };

/**
 * Two taps that both reach JS before React re-renders, as happens on a busy JS thread or before the
 * native SwiftUI button learns it's disabled. Both go through the Pressable's own click handler
 * (the accessibility-activate path) inside one act(), so no render runs between them. Firing two
 * RNTL presses at once instead would overlap act() calls and break later renders in the file.
 */
export async function doubleTapBeforeRender(element: HostElement) {
	const onClick = element.props.onClick as (event: unknown) => void;
	const tap = () => onClick({ nativeEvent: {}, currentTarget: element, target: element, stopPropagation() {} });
	await act(async () => {
		tap();
		tap();
	});
}
