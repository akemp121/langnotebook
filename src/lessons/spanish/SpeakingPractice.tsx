import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { SpeakingSession, speakingWords, type SpeakingAdapters, type SpeakingWord } from './speakingSession';
import { recordingBlob } from './speakingUpload';
import { useSpeakingRecording } from './useSpeakingRecording';

async function post(path: string, audio: { uri: string }, fields: Record<string, string>) {
  const form = new FormData();
  form.append('audio', await recordingBlob(audio.uri), 'recording.wav');
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  const response = await fetch(path, { method: 'POST', body: form });
  if (!response.ok) throw new Error('Speech service unavailable');
  return response.json();
}
export const speakingApi: SpeakingAdapters = {
  transcribe: audio => post('/api/transcribe', audio, { language: 'es' }),
  assess: request => post('/api/assess-pronunciation', request.audio, { referenceText: request.referenceText, locale: request.locale }),
};

class AttemptGeneration {
  private value = 0;
  next() { return ++this.value; }
  matches(token: number) { return token === this.value; }
}

export function SpeakingPractice({ play, locale, adapters = speakingApi }: {
  play: (word: SpeakingWord) => Promise<void>; locale: string; adapters?: SpeakingAdapters;
}) {
  const recording = useSpeakingRecording();
  const [session] = useState(() => new SpeakingSession(adapters, locale));
  const [, render] = useState(0);
  const [heard, setHeard] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [working, setWorking] = useState(false);
  const [failure, setFailure] = useState('');
  const [generation] = useState(() => new AttemptGeneration());
  useEffect(() => () => { generation.next(); session.reset(); }, [session, generation]);
  const refresh = () => render(n => n + 1);
  async function run(work: (active: () => boolean) => Promise<void>) {
    const token = generation.next();
    setWorking(true); setFailure('');
    try { await work(() => generation.matches(token)); } catch { if (generation.matches(token)) setFailure('Could not finish. Check microphone permission or connection and try again. No pronunciation result is available.'); }
    finally { if (generation.matches(token)) { setWorking(false); refresh(); } }
  }
  function clear() {
    generation.next(); session.reset(); void recording.cancel(); setCapturing(false); setWorking(false); setFailure(''); refresh();
  }
  const button = (label: string, action: () => void, disabled = false) => <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={action} style={{ minHeight: 48, padding: 12, opacity: disabled ? 0.5 : 1 }}><Text>{label}</Text></Pressable>;
  return <View style={{ gap: 12 }}>
    <Text accessibilityRole="header">Speaking practice</Text>
    <Text>Azure estimates depend on the submitted reference text and locale ({locale || 'not configured'}). They are fallible, not measures of accent legitimacy or overall language proficiency.</Text>
    <Text accessibilityLiveRegion="polite">{session.complete ? 'Guided practice complete. Choose a word to repeat.' : `Word ${session.index + 1} of 4`}: {session.word}</Text>
    {button('Listen to model', () => void run(async active => { await play(session.word); if (active()) setHeard(true); }), working || capturing)}
    {!capturing && button('Record', () => void run(async active => { session.reset(); await recording.start(); if (active()) setCapturing(true); }), !heard || working || !locale)}
    {capturing && <Text>Recording — stop within 30 seconds.</Text>}
    {capturing && button('Stop and transcribe', () => void run(async active => { const audio = await recording.stop(); if (!active()) return; setCapturing(false); await session.transcribe(audio); }), working)}
    {button('Cancel attempt', clear)}
    {session.audio && !session.transcription && button('Retry transcription', () => void run(() => session.transcribe(session.audio!)), working)}
    {session.transcription && <>
      <Text accessibilityLiveRegion="polite">Transcript: {session.transcription.text || '(empty)'}</Text>
      <Text>Correct the transcript to what you said. Editing changes only the assessment reference, not your recording or original transcript.</Text>
      <TextInput accessibilityLabel="Confirm or correct transcript" value={session.reference} editable={!working} maxLength={1000} onChangeText={text => { session.edit(text); refresh(); }} style={{ minHeight: 48, borderWidth: 1, padding: 12 }} />
      {button('Check Pronunciation', () => void run(() => session.check()), working || !session.reference.trim())}
    </>}
    {session.result && <View accessibilityLiveRegion="polite">
      <Text>Azure estimates (0–100), locale {session.result.locale}; reference: {session.result.referenceText}</Text>
      {Object.entries(session.result.scores).map(([name, score]) => <Text key={name}>{name}: {score}</Text>)}
      {!Object.keys(session.result.scores).length && <Text>No overall estimates available.</Text>}
      {session.result.words.map((word, i) => <Text key={i}>{word.word}: accuracy {word.accuracyScore ?? 'unavailable'}; miscue {word.errorType ?? 'unavailable'}</Text>)}
    </View>}
    <Text accessibilityLiveRegion="polite">{failure || session.error || ''}</Text>
    {session.result && !session.complete && button('Next word', () => { clear(); session.next(); setHeard(false); refresh(); })}
    {session.complete && speakingWords.map(word => <View key={word}>{button(`Repeat ${word}`, () => { clear(); session.repeat(word); setHeard(false); refresh(); })}</View>)}
  </View>;
}
