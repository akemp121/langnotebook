import { usePronunciationPracticeModels } from '@/audio/usePronunciationPracticeModels';
import { LetterSoundPractice } from './LetterSoundPractice';

export function AudioBackedLetterSoundPractice() {
  const models = usePronunciationPracticeModels();
  return <LetterSoundPractice models={models} />;
}
