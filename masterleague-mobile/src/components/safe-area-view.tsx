import { SafeAreaView as RNSafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

/** react-native-safe-area-context's SafeAreaView with className support (third-party views need withUniwind). */
export const SafeAreaView = withUniwind(RNSafeAreaView);
