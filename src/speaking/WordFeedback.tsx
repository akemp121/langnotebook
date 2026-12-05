import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fonts, palette, radii, spacing } from '../styles/theme';
import type { AzureWordAssessment } from '../lessons/spanish/speakingPracticeContract';
import { ScorePopup } from './ScorePopup';
import type { WordAnchor } from './scorePopupPosition';
export function wordTone(score?: number) { return score === undefined ? 'neutral' : score <= 50 ? 'red' : score <= 70 ? 'yellow' : 'green'; }
export function WordFeedback({ word }: { word: AzureWordAssessment }) {
  const [anchor, setAnchor] = useState<WordAnchor>();
  const trigger = useRef<ComponentRef<typeof View>>(null);
  const generation = useRef(0);
  const dismiss = useCallback(() => { generation.current++; setAnchor(undefined); }, []);
  const reveal = () => {
    const id = ++generation.current;
    trigger.current?.measureInWindow((x, y, width, height) => {
      if (generation.current === id) setAnchor({ x, y, width, height });
    });
  };
  const tone = wordTone(word.accuracyScore);
  const label = word.accuracyScore === undefined ? 'No Azure accuracy estimate' : `Azure accuracy estimate: ${word.accuracyScore} out of 100`;
  return <View><Pressable ref={trigger} accessibilityRole="button" accessibilityLabel={word.word} accessibilityHint="Reveal Azure word accuracy estimate. Close the popup to dismiss." accessibilityState={{ expanded: !!anchor }} onHoverIn={reveal} onFocus={reveal} onPress={reveal} style={{ minHeight: 44, padding: spacing.sm, borderRadius: radii.sm, borderWidth: 2, borderColor: anchor ? palette.text : 'transparent', backgroundColor: tone === 'red' ? '#ffd4d4' : tone === 'yellow' ? '#fff0ad' : 'transparent' }}><Text style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 26, color: tone === 'green' ? '#167344' : palette.text }}>{word.word}</Text></Pressable>{anchor && <ScorePopup anchor={anchor} label={label} dismiss={dismiss} />}</View>;
}
