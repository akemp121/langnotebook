import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fonts, palette, radii, spacing } from '../styles/theme';
import type { AzureWordAssessment } from '../lessons/spanish/speakingPracticeContract';
export function wordTone(score?: number) { return score === undefined ? 'neutral' : score <= 50 ? 'red' : score <= 70 ? 'yellow' : 'green'; }
export function WordFeedback({ word }: { word: AzureWordAssessment }) {
  const [open, setOpen] = useState(false);
  const tone = wordTone(word.accuracyScore);
  const label = word.accuracyScore === undefined ? 'No Azure accuracy estimate' : `Azure accuracy estimate: ${word.accuracyScore} out of 100`;
  return <View><Pressable accessibilityRole="button" accessibilityLabel={word.word} accessibilityHint="Reveal Azure word accuracy estimate" accessibilityState={{ expanded: open }} onHoverIn={() => setOpen(true)} onHoverOut={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onPress={() => setOpen(v => !v)} style={{ minHeight: 44, padding: spacing.sm, borderRadius: radii.sm, borderWidth: open ? 2 : 0, borderColor: palette.text, backgroundColor: tone === 'red' ? '#ffd4d4' : tone === 'yellow' ? '#fff0ad' : 'transparent' }}><Text style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 26, color: tone === 'green' ? '#167344' : palette.text }}>{word.word}</Text></Pressable>{open && <Text style={{ fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: palette.text }} accessibilityLiveRegion="polite">{label}</Text>}</View>;
}
