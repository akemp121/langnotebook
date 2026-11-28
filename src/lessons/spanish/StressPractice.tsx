import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';

const items = [
  {
    word: 'casa',
    syllables: ['ca', 'sa'],
    grouping: 'ca-sa',
    stress: 0,
    accent: 0,
    explanation: 'CA-sa: casa ends in a vowel and has no written accent. The part before the last one is strongest, following our first guide.',
  },
  {
    word: 'niño',
    syllables: ['ni', 'ño'],
    grouping: 'ni-ño',
    stress: 0,
    accent: 0,
    explanation: 'NI-ño: niño ends in a vowel and has no written accent. The part before the last one is strongest, following our first guide. The mark in ñ belongs to that letter; it is not a written stress accent.',
  },
  {
    word: 'está',
    syllables: ['es', 'tá'],
    grouping: 'es-tá',
    stress: 1,
    accent: 1,
    explanation: 'es-TÁ: the last part is strongest. The written accent on á marks that stress instead of the usual stress before the last part for a word ending in a vowel.',
  },
] as const;
const accentChoices = ['No written accent', 'Written accent on á'] as const;

type StressWord = (typeof items)[number]['word'];
export type StressModels = {
  readonly reviewedAndPresented: boolean;
  readonly play: (word: StressWord) => Promise<void>;
};
type State = {
  index: number;
  selectedStress: number | null;
  selectedAccent: number | null;
  result: 'correct' | 'incorrect' | null;
  playback: 'ready' | 'playing' | 'error';
  finished: boolean;
};
const initial: State = {
  index: 0,
  selectedStress: null,
  selectedAccent: null,
  result: null,
  playback: 'ready',
  finished: false,
};

export function StressPractice({ models }: { readonly models?: StressModels }) {
  const [state, setState] = useState<State>(initial);
  const heading = <View accessibilityRole="header"><AppText>Word stress practice</AppText></View>;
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
      <View accessibilityLiveRegion="polite"><AppText>Word stress practice complete — 3 of 3 words.</AppText></View>
      {button('Practice again', () => setState(initial), false, undefined, 'Practice Word stress practice again')}
    </View>;
  }

  const item = items[state.index];
  const busy = state.playback === 'playing';
  const completed = state.index + (state.result === 'correct' ? 1 : 0);
  async function replay() {
    if (busy) return;
    setState(current => ({ ...current, playback: 'playing' }));
    try {
      await models!.play(item.word);
      setState(current => ({ ...current, playback: 'ready' }));
    } catch {
      setState(current => ({ ...current, playback: 'error' }));
    }
  }

  const wrongStress = state.result === 'incorrect' && state.selectedStress !== item.stress;
  const wrongAccent = state.result === 'incorrect' && state.selectedAccent !== item.accent;
  const feedback = state.result ? [
    state.result === 'correct' ? 'Correct.' : 'Not quite. Listen to the model and try this word again.',
    item.explanation,
    wrongStress ? 'Try the strongest part again.' : null,
    wrongAccent ? 'Try the written accent choice again.' : null,
  ].filter(Boolean).join(' ') : null;

  return <View style={styles.container}>{heading}
    <View accessibilityLiveRegion="polite"><AppText>{`Word ${state.index + 1} of 3 · ${completed} of 3 complete`}</AppText></View>
    <AppText>Which part is strongest in {item.word}? Does the spelling have a written accent? Choose both, then read the word aloud.</AppText>
    <AppText variant="target">{item.word}</AppText>
    <AppText accessibilityLabel={`Syllables: ${item.syllables.join(', ')}`}>{item.grouping}</AppText>
    {button(state.playback === 'error' ? 'Retry model' : busy ? 'Playing model…' : 'Play model', replay, busy, undefined,
      `${state.playback === 'error' ? 'Retry' : 'Play'} pronunciation model for ${item.word}`)}
    {state.playback === 'error' && <View accessibilityLiveRegion="polite"><AppText>The model could not play. Try again.</AppText></View>}
    <AppText>Strongest part</AppText>
    {item.syllables.map((syllable, index) => {
      const label = `${index === 0 ? 'First' : 'Last'} syllable: ${syllable}`;
      return button(label, () => setState(current => current.result ? current : { ...current, selectedStress: index }),
        !!state.result || busy, state.selectedStress === index, `Strongest part of ${item.word}: ${label}`);
    })}
    <AppText>Written accent</AppText>
    {accentChoices.map((choice, index) => button(choice,
      () => setState(current => current.result ? current : { ...current, selectedAccent: index }),
      !!state.result || busy, state.selectedAccent === index, `Written accent in ${item.word}: ${choice}`))}
    {!state.result && button('Check answer', () => setState(current => current.result
      || current.selectedStress === null || current.selectedAccent === null || current.playback !== 'ready'
      ? current
      : { ...current, result: current.selectedStress === item.stress && current.selectedAccent === item.accent ? 'correct' : 'incorrect' }),
    state.selectedStress === null || state.selectedAccent === null || state.playback !== 'ready')}
    {feedback && <View accessibilityLiveRegion="polite"><AppText>{feedback}</AppText></View>}
    {state.result === 'incorrect' && button('Try again', () => setState(current => ({
      ...current, selectedStress: null, selectedAccent: null, result: null,
    })), busy)}
    {state.result === 'correct' && button(state.index === 2 ? 'Finish word stress practice' : 'Next word',
      () => setState(current => current.result !== 'correct' || current.finished
        ? current
        : current.index === 2 ? { ...current, finished: true } : { ...initial, index: current.index + 1 }),
    busy)}
  </View>;
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  button: { minHeight: 48, justifyContent: 'center', borderWidth: 1, borderColor: '#888', borderRadius: 8, padding: 12 },
  selected: { borderWidth: 3, borderColor: '#5577cc' },
  disabled: { opacity: 0.6 },
});
