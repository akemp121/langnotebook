import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PronunciationAudioButton } from '@/audio/PronunciationAudioButton';

export function InitialPronunciationExamples() {
  return (
    <View style={{ gap: 12 }}>
      <AppText>Listen to each word. You can replay any example.</AppText>
      <PronunciationAudioButton clipId="es-ch01-hola-isolated-v1" />
      <PronunciationAudioButton clipId="es-ch01-casa-isolated-v1" />
      <PronunciationAudioButton clipId="es-ch01-nino-isolated-v1" />
    </View>
  );
}

export function StressPronunciationExamples() {
  return (
    <View style={{ gap: 12 }}>
      <AppText>Listen again for the strongest part in each word.</AppText>
      <PronunciationAudioButton clipId="es-ch01-casa-isolated-v1" />
      <PronunciationAudioButton clipId="es-ch01-nino-isolated-v1" />
      <PronunciationAudioButton clipId="es-ch01-esta-isolated-v1" />
    </View>
  );
}
