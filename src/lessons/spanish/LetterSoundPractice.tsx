import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';

const cues = [
  'h has no sound in standard Spanish.',
  'c before a has a k-like sound.',
  'ñ is a distinct letter with its own sound.',
] as const;
const items = [
  { word: 'hola', grouping: 'ho-la' },
  { word: 'casa', grouping: 'ca-sa' },
  { word: 'niño', grouping: 'ni-ño' },
] as const;

/** Supply only after ALL four lesson models are reviewed, playable and presented
 * before practice. No runtime TTS or text-as-audio fallback is permitted. */
export type DecodingModels = {
  readonly reviewedAndPresented: boolean;
  readonly play: (word: 'hola' | 'casa' | 'niño') => Promise<void>;
};
type State = {
  index: number;
  selected: number | null;
  result: 'correct' | 'incorrect' | null;
  playback: 'ready' | 'playing' | 'error';
  finished: boolean;
};
const initial: State = { index: 0, selected: null, result: null, playback: 'ready', finished: false };

export function LetterSoundPractice({ models }: { readonly models?: DecodingModels }) {
  const [state, setState] = useState<State>(initial);
  const heading = <View accessibilityRole="header"><AppText>Letter and sound practice</AppText></View>;
  if (!models?.reviewedAndPresented) {
    return <View style={styles.container}>{heading}<AppText>Practice is not available yet. Reviewed pronunciation models are needed first.</AppText></View>;
  }
  function button(label: string, action: () => void, disabled = false, selected?: boolean, accessibleLabel = label) {
    return <Pressable key={label} accessibilityRole="button" accessibilityLabel={accessibleLabel}
      accessibilityState={{ disabled, ...(selected === undefined ? {} : { selected }) }}
      disabled={disabled} onPress={action} style={[styles.button, selected && styles.selected, disabled && styles.disabled]}>
      <AppText>{label}</AppText>
    </Pressable>;
  }
  if (state.finished) {
    return <View style={styles.container}>{heading}
      <View accessibilityLiveRegion="polite"><AppText>Letter and sound practice complete — 3 of 3 words.</AppText></View>
      {button('Practice again', () => setState(initial), false, undefined, 'Practice Letter and sound practice again')}
    </View>;
  }
  const item = items[state.index];
  const busy = state.playback === 'playing';
  const completed = state.index + (state.result === 'correct' ? 1 : 0);
  async function replay() {
    if (busy) return;
    setState(s => ({ ...s, playback: 'playing' }));
    try {
      await models!.play(item.word);
      setState(s => ({ ...s, playback: 'ready' }));
    } catch {
      setState(s => ({ ...s, playback: 'error' }));
    }
  }
  return <View style={styles.container}>{heading}
    <View accessibilityLiveRegion="polite"><AppText>{`Word ${state.index + 1} of 3 · ${completed} of 3 complete`}</AppText></View>
    <AppText>{`Which clue helps you read ${item.word}? Choose one clue, then read the word aloud.`}</AppText>
    <AppText variant="target">{item.word}</AppText>
    <AppText>{item.grouping}</AppText>
    {button(state.playback === 'error' ? 'Retry model' : busy ? 'Playing model…' : 'Play model', replay, busy, undefined,
      `${state.playback === 'error' ? 'Retry' : 'Play'} pronunciation model for ${item.word}`)}
    {state.playback === 'error' && <View accessibilityLiveRegion="polite"><AppText>The model could not play. Try again.</AppText></View>}
    {cues.map((cue, index) => button(cue,
      () => setState(s => s.result ? s : { ...s, selected: index }), !!state.result || busy, state.selected === index))}
    {!state.result && button('Check answer', () => setState(s => s.result || s.selected === null || s.playback !== 'ready' ? s : {
      ...s, result: s.selected === s.index ? 'correct' : 'incorrect',
    }), state.selected === null || state.playback !== 'ready')}
    {state.result && <View accessibilityLiveRegion="polite"><AppText>{`${state.result === 'correct' ? 'Correct.' : 'Not quite. Listen to the model and try this word again.'} In ${item.word}, ${cues[state.index]} Read ${item.grouping} after the model.`}</AppText></View>}
    {state.result === 'incorrect' && button('Try again', () => setState(s => ({ ...s, selected: null, result: null })), busy)}
    {state.result === 'correct' && button(state.index === 2 ? 'Finish letter and sound practice' : 'Next word',
      () => setState(s => s.result !== 'correct' || s.finished ? s : s.index === 2 ? { ...s, finished: true } : { ...initial, index: s.index + 1 }), busy)}
  </View>;
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  button: { minHeight: 48, justifyContent: 'center', borderWidth: 1, borderColor: '#888', borderRadius: 8, padding: 12 },
  selected: { borderWidth: 3, borderColor: '#5577cc' },
  disabled: { opacity: 0.6 },
});
