import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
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
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const focused = useRef(false);
  const keepOpen = useCallback(() => { clearTimeout(timer.current); }, []);
  const dismiss = useCallback(() => { clearTimeout(timer.current); generation.current++; setAnchor(undefined); }, []);
  const leave = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { if (!focused.current) dismiss(); }, 150);
  }, [dismiss]);
  useEffect(() => () => { clearTimeout(timer.current); generation.current++; }, []);
  const reveal = () => {
    const id = ++generation.current;
    trigger.current?.measureInWindow((x, y, width, height) => {
      if (generation.current === id) setAnchor({ x, y, width, height });
    });
  };
  const tone = wordTone(word.accuracyScore);
  const label = word.accuracyScore === undefined ? 'Score unavailable' : `Score: ${word.accuracyScore}`;
  return <View><Pressable ref={trigger} accessibilityRole="button" accessibilityLabel={word.word} accessibilityHint="Show word score." accessibilityState={{ expanded: !!anchor }} onHoverIn={() => { keepOpen(); reveal(); }} onHoverOut={leave} onFocus={() => { focused.current = true; keepOpen(); reveal(); }} onBlur={() => { focused.current = false; leave(); }} onPress={reveal} style={{ minHeight: 44, padding: spacing.sm, borderRadius: radii.sm, borderWidth: 2, borderColor: anchor ? palette.text : 'transparent', backgroundColor: tone === 'red' ? '#ffd4d4' : tone === 'yellow' ? '#fff0ad' : 'transparent' }}><Text style={{ fontFamily: fonts.body, fontSize: 17, lineHeight: 26, color: tone === 'green' ? '#167344' : palette.text }}>{word.word}</Text></Pressable>{anchor && <ScorePopup anchor={anchor} label={label} dismiss={dismiss} onHoverIn={keepOpen} onHoverOut={leave} />}</View>;
}
