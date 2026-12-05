import { render, screen, userEvent } from '@testing-library/react-native';

import { NotPickedRow } from '@/components/match/not-picked-row';
import type { MatchFixture } from '@/lib/fixtures';

const fixture = (over: Partial<MatchFixture> = {}): MatchFixture => ({
	id: 'f1',
	home: { id: 'ars', name: 'Arsenal', short: 'ARS', crest: 'https://example.test/ars.svg', colour: '#EF0107' },
	away: { id: 'che', name: 'Chelsea', short: 'CHE', crest: 'https://example.test/che.svg', colour: '#034694' },
	kickoff: new Date('2026-12-12T15:00:00Z'),
	closesAt: new Date('2026-12-12T14:00:00Z'),
	status: 'TIMED',
	homeScore: null,
	awayScore: null,
	pointsMultiplier: 1,
	canPredict: true,
	...over,
});

const keep = () => screen.queryByRole('button', { name: 'Keep 0–0 for Arsenal v Chelsea' });

test('an open match with no pick offers to keep 0–0, which commits it as the pick', async () => {
	const user = userEvent.setup();
	const onChange = jest.fn();
	await render(<NotPickedRow fixture={fixture()} prediction={null} onPredictionChange={onChange} />);
	expect(screen.getByText('Not picked yet')).toBeOnTheScreen();
	await user.press(keep()!);
	expect(onChange).toHaveBeenCalledWith({ home: 0, away: 0 });
});

test('a match that already has a pick (even 0–0) shows nothing', async () => {
	await render(<NotPickedRow fixture={fixture()} prediction={{ home: 0, away: 0 }} onPredictionChange={jest.fn()} />);
	expect(keep()).not.toBeOnTheScreen();
	expect(screen.queryByText('Not picked yet')).not.toBeOnTheScreen();
});

test('a match that has locked shows nothing', async () => {
	await render(<NotPickedRow fixture={fixture({ canPredict: false })} prediction={null} onPredictionChange={undefined} />);
	expect(keep()).not.toBeOnTheScreen();
});
