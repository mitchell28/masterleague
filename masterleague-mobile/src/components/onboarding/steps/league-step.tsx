import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { LeagueChoice, type LeagueMode } from '@/components/onboarding/league-choice';
import { OnboardingShell } from '@/components/onboarding/onboarding-shell';
import { STEP_COPY } from '@/constants/onboarding';
import { haptics } from '@/lib/haptics';
import { inviteLinkSchema } from '@/schemas/invite';
import { useAppStore } from '@/stores/app';

export function LeagueStep() {
	const saved = useAppStore((s) => s.answers.inviteToken);
	const setAnswer = useAppStore((s) => s.setAnswer);
	const [mode, setMode] = useState<LeagueMode>(saved ? 'invite' : 'main');
	const [link, setLink] = useState(saved ?? '');

	const parsed = link.trim() ? inviteLinkSchema.safeParse(link) : null;
	const token = parsed?.success ? parsed.data : null;
	const error = parsed && !parsed.success ? (parsed.error.issues[0]?.message ?? null) : null;

	const next = () => router.push({ pathname: '/[step]', params: { step: 'notifications' } });

	return (
		<KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
			<OnboardingShell
				step="league"
				{...STEP_COPY.league}
				primaryLabel={mode === 'invite' ? 'Join league' : 'Continue'}
				primaryDisabled={mode === 'invite' && !token}
				onPrimary={() => {
					setAnswer('inviteToken', mode === 'invite' ? token : null);
					if (mode === 'invite') haptics.success();
					next();
				}}
				onSkip={() => {
					setAnswer('inviteToken', null);
					next();
				}}
			>
				<LeagueChoice
					mode={mode}
					onModeChange={setMode}
					link={link}
					onLinkChange={setLink}
					error={error}
					valid={token !== null}
				/>
			</OnboardingShell>
		</KeyboardAvoidingView>
	);
}
