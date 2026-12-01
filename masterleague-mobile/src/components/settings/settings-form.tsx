/** Android and web settings: theme and a way to replay onboarding. iOS uses the native form. */
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { cn } from '@/lib/utils';
import { useAppStore, type ThemePreference } from '@/stores/app';

const THEMES: { value: ThemePreference; label: string }[] = [
	{ value: 'system', label: 'System' },
	{ value: 'light', label: 'Light' },
	{ value: 'dark', label: 'Dark' },
];

export function SettingsForm() {
	const theme = useAppStore((s) => s.theme);
	const setTheme = useAppStore((s) => s.setTheme);
	const resetOnboarding = useAppStore((s) => s.resetOnboarding);

	return (
		<View className="flex-1">
			<View className="gap-8 px-5 pt-4">
				<View className="gap-3">
					<Text className="text-muted-foreground font-body-semibold text-xs tracking-[1.5px] uppercase">Appearance</Text>
					<View className="bg-muted flex-row rounded-full p-1" accessibilityRole="radiogroup">
						{THEMES.map((option) => {
							const active = option.value === theme;
							return (
								<Pressable
									key={option.value}
									accessibilityRole="radio"
									accessibilityState={{ selected: active }}
									onPress={() => {
										haptics.tick();
										setTheme(option.value);
									}}
									className={cn('h-10 flex-1 items-center justify-center rounded-full', active && 'bg-card')}
								>
									<Text className={cn('text-sm', active ? 'font-body-semibold' : 'text-muted-foreground')}>
										{option.label}
									</Text>
								</Pressable>
							);
						})}
					</View>
				</View>

				<View className="gap-3">
					<Text className="text-muted-foreground font-body-semibold text-xs tracking-[1.5px] uppercase">Testing</Text>
					<Button
						variant="outline"
						size="pill"
						onPress={() => {
							haptics.press();
							resetOnboarding();
							router.replace('/welcome');
						}}
					>
						<Text>Replay onboarding</Text>
					</Button>
				</View>
			</View>
		</View>
	);
}
