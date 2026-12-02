import { router } from 'expo-router';
import { useState } from 'react';

import { OnboardingShell } from '@/components/onboarding/onboarding-shell';
import { RivalChips } from '@/components/onboarding/rival-chips';
import { CLUBS } from '@/constants/clubs';
import { MAX_RIVALS, STEP_COPY } from '@/constants/onboarding';
import { haptics } from '@/lib/haptics';
import { useAppStore } from '@/stores/app';

export function RivalsStep() {
	const clubId = useAppStore((s) => s.answers.clubId);
	const saved = useAppStore((s) => s.answers.rivalIds);
	const setAnswer = useAppStore((s) => s.setAnswer);
	const [rivalIds, setRivalIds] = useState<string[]>(saved.filter((id) => id !== clubId));

	const next = () => router.push({ pathname: '/[step]', params: { step: 'league' } });

	return (
		<OnboardingShell
			step="rivals"
			{...STEP_COPY.rivals}
			primaryLabel={rivalIds.length ? 'Continue' : 'No rivals, just vibes'}
			onPrimary={() => {
				setAnswer('rivalIds', rivalIds);
				next();
			}}
			onSkip={() => {
				setAnswer('rivalIds', []);
				next();
			}}
		>
			<RivalChips
				clubs={CLUBS.filter((club) => club.id !== clubId)}
				selected={rivalIds}
				max={MAX_RIVALS}
				onToggle={(club) => {
					if (rivalIds.includes(club.id)) {
						haptics.tap();
						const nextIds = rivalIds.filter((id) => id !== club.id);
						setRivalIds(nextIds);
						return;
					}
					if (rivalIds.length >= MAX_RIVALS) {
						haptics.warning();
						return;
					}
					haptics.tick();
					setRivalIds([...rivalIds, club.id]);
				}}
			/>
		</OnboardingShell>
	);
}
