/** The picks outbox is kept on the phone, so picks made offline survive the app being closed. */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { usePredictions } from '@/stores/predictions';

beforeAll(() => usePredictions.persist.rehydrate());

test('drafts are saved to the phone and come back on the next launch; the save status does not', async () => {
	usePredictions.getState().set('f1', { home: 2, away: 1 });
	usePredictions.getState().setStatus('queued');
	await Promise.resolve();

	const stored = JSON.parse((await AsyncStorage.getItem('masterleague-picks'))!);
	expect(stored.state).toEqual({ drafts: { f1: { home: 2, away: 1 } } });

	// A fresh launch: memory is empty, then the outbox loads from storage.
	usePredictions.setState({ drafts: {}, status: 'idle' }, false);
	await AsyncStorage.setItem('masterleague-picks', JSON.stringify(stored));
	await usePredictions.persist.rehydrate();
	expect(usePredictions.getState().drafts).toEqual({ f1: { home: 2, away: 1 } });
	expect(usePredictions.getState().status).toBe('idle');
});
