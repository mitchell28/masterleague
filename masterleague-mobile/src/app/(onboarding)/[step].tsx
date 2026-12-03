import { Redirect, useLocalSearchParams } from 'expo-router';

import { PickStep } from '@/components/onboarding/steps/pick-step';
import { RemindersStep } from '@/components/onboarding/steps/reminders-step';
import { isOnboardingStep, type OnboardingStep } from '@/constants/onboarding';

const STEPS: Record<OnboardingStep, () => React.JSX.Element> = {
	pick: PickStep,
	reminders: RemindersStep,
};

export default function OnboardingStepScreen() {
	const { step } = useLocalSearchParams<{ step: string }>();
	if (!isOnboardingStep(step)) return <Redirect href="/welcome" />;
	const Step = STEPS[step];
	return <Step />;
}
