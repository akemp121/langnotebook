import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { AzureWordAssessment } from '../lessons/spanish/speakingPracticeContract';
export function wordTone(score?: number) { return score === undefined ? 'neutral' : score <= 50 ? 'red' : score <= 70 ? 'yellow' : 'green'; }
export function WordFeedback({ word }: { word: AzureWordAssessment }) {
  const [open, setOpen] = useState(false);
  const tone = wordTone(word.accuracyScore);
  const label = word.accuracyScore === undefined ? 'No Azure accuracy estimate' : `Azure accuracy estimate: ${word.accuracyScore} out of 100`;
  return <View><Pressable accessibilityRole="button" accessibilityLabel={word.word} accessibilityHint="Reveal Azure word accuracy estimate" accessibilityState={{ expanded: open }} onHoverIn={() => setOpen(true)} onHoverOut={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onPress={() => setOpen(v => !v)} style={{ minHeight: 44, padding: 10, borderRadius: 14, backgroundColor: tone === 'red' ? '#ffd4d4' : tone === 'yellow' ? '#fff0ad' : 'transparent' }}><Text style={{ color: tone === 'green' ? '#167344' : '#222' }}>{word.word}</Text></Pressable>{open && <Text accessibilityLiveRegion="polite">{label}</Text>}</View>;
}
