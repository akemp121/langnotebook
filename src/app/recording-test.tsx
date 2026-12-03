import { Link } from 'expo-router';

import { AppText } from '@/components/AppText';
import { ScreenShell } from '@/components/ScreenShell';
import { RecordingTestScreen } from '@/screens/RecordingTestScreen';

export default function RecordingTestRoute() {
  return (
    <ScreenShell>
      <Link href="/" replace accessibilityLabel="Leave recording test">
        <AppText>← Leave recording test</AppText>
      </Link>
      <RecordingTestScreen />
    </ScreenShell>
  );
}
