import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';

import { MatchCard, type Prediction } from '@/components/match/match-card';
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

const MAX_GOALS = 20;
const button = (name: string) => screen.getByRole('button', { name });

describe('MatchCard steppers', () => {
	test('+ on an unpicked card sets 1–0', async () => {
		const user = userEvent.setup();
		const onChange = jest.fn();
		await render(<MatchCard fixture={fixture()} prediction={null} onPredictionChange={onChange} />);
		await user.press(button('More ARS goals'));
		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith({ home: 1, away: 0 });
	});

	test('+ and − change only their own side', async () => {
		const user = userEvent.setup();
		const onChange = jest.fn();
		await render(<MatchCard fixture={fixture()} prediction={{ home: 2, away: 3 }} onPredictionChange={onChange} />);
		await user.press(button('More CHE goals'));
		await user.press(button('Fewer ARS goals'));
		expect(onChange.mock.calls).toEqual([[{ home: 2, away: 4 }], [{ home: 1, away: 3 }]]);
	});

	test('− at 0 never goes negative and does nothing once picked', async () => {
		const user = userEvent.setup();
		const onChange = jest.fn();
		await render(<MatchCard fixture={fixture()} prediction={{ home: 0, away: 1 }} onPredictionChange={onChange} />);
		await user.press(button('Fewer ARS goals'));
		expect(onChange).not.toHaveBeenCalled();
	});

	test('− on an unpicked 0–0 commits 0–0 (touching a side counts as a pick)', async () => {
		const user = userEvent.setup();
		const onChange = jest.fn();
		await render(<MatchCard fixture={fixture()} prediction={null} onPredictionChange={onChange} />);
		await user.press(button('Fewer CHE goals'));
		expect(onChange).toHaveBeenCalledWith({ home: 0, away: 0 });
	});

	test(`+ stops at ${MAX_GOALS}`, async () => {
		const user = userEvent.setup();
		const onChange = jest.fn();
		const { rerender } = await render(<MatchCard fixture={fixture()} prediction={{ home: MAX_GOALS - 1, away: 0 }} onPredictionChange={onChange} />);
		await user.press(button('More ARS goals'));
		expect(onChange).toHaveBeenLastCalledWith({ home: MAX_GOALS, away: 0 });

		onChange.mockClear();
		await rerender(<MatchCard fixture={fixture()} prediction={{ home: MAX_GOALS, away: 0 }} onPredictionChange={onChange} />);
		await user.press(button('More ARS goals'));
		expect(onChange).not.toHaveBeenCalled();
		expect(screen.getByText(String(MAX_GOALS))).toBeOnTheScreen();
	});

	test('a controlled walk up and down stays in 0…20', async () => {
		// The card is controlled; this harness holds the score like a screen does. fireEvent keeps 50 presses fast.
		const seen: Prediction[] = [];
		function Harness() {
			const [value, setValue] = useState<Prediction | null>(null);
			return (
				<>
					<MatchCard fixture={fixture()} prediction={value} onPredictionChange={(next) => (seen.push(next), setValue(next))} />
					<Text testID="value">{value ? `${value.home}-${value.away}` : 'none'}</Text>
				</>
			);
		}
		await render(<Harness />);
		for (let i = 0; i < 25; i++) await fireEvent.press(button('More ARS goals'));
		expect(screen.getByTestId('value')).toHaveTextContent(`${MAX_GOALS}-0`);
		for (let i = 0; i < 25; i++) await fireEvent.press(button('Fewer ARS goals'));
		expect(screen.getByTestId('value')).toHaveTextContent('0-0');
		expect(seen.every((p) => p.home >= 0 && p.home <= MAX_GOALS && p.away === 0)).toBe(true);
		// Presses past either end send nothing: 20 up, 20 down.
		expect(seen).toHaveLength(MAX_GOALS * 2);
	});
});

describe('MatchCard read-only (no onPredictionChange)', () => {
	test('shows no steppers and the pick as plain text', async () => {
		await render(<MatchCard fixture={fixture()} prediction={{ home: 2, away: 1 }} />);
		expect(screen.queryByRole('button')).not.toBeOnTheScreen();
		expect(screen.getByText('2')).toBeOnTheScreen();
		expect(screen.getByText('1')).toBeOnTheScreen();
	});

	test('an unpicked read-only card shows dashes', async () => {
		await render(<MatchCard fixture={fixture({ canPredict: false })} prediction={null} />);
		expect(screen.queryByRole('button')).not.toBeOnTheScreen();
		expect(screen.getAllByText('–')).toHaveLength(2);
	});

	test('a finished card shows the result and "Your pick" without steppers', async () => {
		await render(<MatchCard fixture={fixture({ status: 'FINISHED', homeScore: 3, awayScore: 1, canPredict: false })} prediction={{ home: 2, away: 1 }} onPredictionChange={jest.fn()} />);
		expect(screen.queryByRole('button')).not.toBeOnTheScreen();
		expect(screen.getByText('Result')).toBeOnTheScreen();
		expect(screen.getAllByText('Your pick')).toHaveLength(2);
	});
});

describe('MatchCard status tab', () => {
	test('open and unpicked: Upcoming', async () => {
		await render(<MatchCard fixture={fixture()} prediction={null} onPredictionChange={jest.fn()} />);
		expect(screen.getByText('Upcoming')).toBeOnTheScreen();
	});

	test('open and picked: Predicted', async () => {
		await render(<MatchCard fixture={fixture()} prediction={{ home: 1, away: 1 }} onPredictionChange={jest.fn()} />);
		expect(screen.getByText('Predicted')).toBeOnTheScreen();
		expect(screen.queryByText('Upcoming')).not.toBeOnTheScreen();
	});

	test('`pending` keeps a picked card on Upcoming', async () => {
		await render(<MatchCard fixture={fixture()} prediction={{ home: 1, away: 1 }} pending onPredictionChange={jest.fn()} />);
		expect(screen.getByText('Upcoming')).toBeOnTheScreen();
		expect(screen.queryByText('Predicted')).not.toBeOnTheScreen();
	});

	test('inside the cutoff: Locked, whether or not there is a pick', async () => {
		const { rerender } = await render(<MatchCard fixture={fixture({ canPredict: false })} prediction={null} />);
		expect(screen.getByText('Locked')).toBeOnTheScreen();
		await rerender(<MatchCard fixture={fixture({ canPredict: false })} prediction={{ home: 1, away: 0 }} />);
		expect(screen.getByText('Locked')).toBeOnTheScreen();
		expect(screen.queryByText('Predicted')).not.toBeOnTheScreen();
	});

	test('live shows the minute; postponed and full time have their own labels', async () => {
		const { rerender } = await render(<MatchCard fixture={fixture({ status: 'IN_PLAY', minute: 63, homeScore: 1, awayScore: 0 })} prediction={null} />);
		expect(screen.getByText("Live 63'")).toBeOnTheScreen();
		await rerender(<MatchCard fixture={fixture({ status: 'POSTPONED' })} prediction={null} />);
		expect(screen.getByText('Postponed')).toBeOnTheScreen();
		await rerender(<MatchCard fixture={fixture({ status: 'FINISHED', homeScore: 0, awayScore: 0 })} prediction={null} />);
		expect(screen.getByText('Full time')).toBeOnTheScreen();
	});
});

describe('MatchCard multiplier tab', () => {
	test.each([
		[1, '1X Points', '#000000'],
		[2, '2X Points', '#FFFFFF'],
		[3, '3X Points', '#000000'],
	] as const)('%iX reads "%s" in %s ink', async (pointsMultiplier, text, color) => {
		await render(<MatchCard fixture={fixture({ pointsMultiplier })} prediction={null} />);
		expect(screen.getByText(text)).toHaveStyle({ color });
	});
});
