import { router } from 'expo-router';
import { useState } from 'react';

import { ClubTint } from '@/components/onboarding/club-tint';
import { CrestCarousel } from '@/components/onboarding/crest-carousel';
import { OnboardingShell } from '@/components/onboarding/onboarding-shell';
import { CLUBS, clubById } from '@/constants/clubs';
import { STEP_COPY } from '@/constants/onboarding';
import { useAppStore } from '@/stores/app';

export function ClubStep() {
	const saved = useAppStore((s) => s.answers.clubId);
	const setAnswer = useAppStore((s) => s.setAnswer);
	const [clubId, setClubId] = useState<string>(saved ?? CLUBS[0]!.id);
	const club = clubById(clubId);

	return (
		<OnboardingShell
			step="club"
			{...STEP_COPY.club}
			background={<ClubTint id={clubId} colour={club?.colour ?? null} />}
			onPrimary={() => {
				setAnswer('clubId', clubId);
				router.push({ pathname: '/[step]', params: { step: 'rivals' } });
			}}
			onSkip={() => {
				setAnswer('clubId', null);
				router.push({ pathname: '/[step]', params: { step: 'rivals' } });
			}}
		>
			<CrestCarousel
				selectedId={clubId}
				onChange={(next) => {
					setClubId(next.id);
				}}
			/>
		</OnboardingShell>
	);
}
