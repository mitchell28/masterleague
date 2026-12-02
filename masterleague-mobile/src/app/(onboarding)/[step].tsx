import { Redirect, useLocalSearchParams } from 'expo-router';

import { ClubStep } from '@/components/onboarding/steps/club-step';
import { LeagueStep } from '@/components/onboarding/steps/league-step';
import { NotificationsStep } from '@/components/onboarding/steps/notifications-step';
import { RivalsStep } from '@/components/onboarding/steps/rivals-step';
import { isOnboardingStep, type OnboardingStep } from '@/constants/onboarding';

const STEPS: Record<OnboardingStep, () => React.JSX.Element> = {
	club: ClubStep,
	rivals: RivalsStep,
	league: LeagueStep,
	notifications: NotificationsStep,
};

export default function OnboardingStepScreen() {
	const { step } = useLocalSearchParams<{ step: string }>();
	if (!isOnboardingStep(step)) return <Redirect href="/welcome" />;
	const Step = STEPS[step];
	return <Step />;
}
