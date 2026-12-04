import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';
import { ScreenShell } from '../components/ScreenShell';
import { useSpeakingRecording } from '../lessons/spanish/useSpeakingRecording';
import { createSpeakingApi } from '../lessons/spanish/speakingApi';
import type { ConfirmedReferenceText } from '../lessons/spanish/speakingPracticeContract';
import { CombinedFeedbackSession, type PracticeContext, type ReviewerInput, type FeedbackAdapters } from '../speaking/combinedFeedback';
import { FollowupPanel } from '../speaking/FollowupPanel';
import { WordFeedback } from '../speaking/WordFeedback';

export function SpeakingPracticeScreen({ adapters }: { adapters?: FeedbackAdapters } = {}) {
  const [language, setLanguage] = useState<'Spanish' | 'Italian'>('Spanish');
  const [dropdown, setDropdown] = useState(false);
  const [translation, setTranslation] = useState(false);
  const [english, setEnglish] = useState('');
  const [phase, setPhase] = useState('ready');
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');
  const [originalTranscript, setOriginalTranscript] = useState('');
  const [reviewInput, setReviewInput] = useState<ReviewerInput>();
  const [, render] = useReducer(n => n + 1, 0);
  const capture = useSpeakingRecording(60);
  const generation = useRef(0);
  const session = useMemo(() => {
    const api = createSpeakingApi(language === 'Spanish' ? 'es' : 'it');
    return new CombinedFeedbackSession(adapters ?? {
      transcribe: api.transcribe,
      assess: (audio, text) => api.assess({ audio, referenceText: text as ConfirmedReferenceText, locale: language === 'Spanish' ? 'es-MX' : 'it-IT' }),
      review: async input => {
        const response = await fetch('/api/review-speaking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal: AbortSignal.timeout(65000) });
        if (!response.ok) throw Error();
        return response.json();
      },
    });
  }, [language, adapters]);
  useEffect(() => () => { generation.current++; session.reset(); }, [session]);
  async function reset(context?: PracticeContext) {
    generation.current++; session.reset(); setReference(''); setOriginalTranscript(''); setReviewInput(undefined); setError(''); setPhase('resetting'); render();
    if (context) { setLanguage(context.targetLanguage); setTranslation(!!context.translation); setEnglish(context.translation?.english ?? ''); }
    const id = generation.current;
    await capture.cancel();
    if (id === generation.current) setPhase('ready');
  }
  async function start() {
    const id = ++generation.current;
    setPhase('starting'); setError(''); session.reset(); setReviewInput(undefined); render();
    try { await capture.start(); if (id === generation.current) setPhase('recording'); }
    catch { if (id === generation.current) { setPhase('ready'); setError('Microphone capture failed. Check microphone permission in browser or app settings and retry.'); } }
  }
  async function stop() {
    const id = generation.current; setPhase('processing');
    try {
      const audio = await capture.stop(); if (id !== generation.current) return;
      const context: PracticeContext = { targetLanguage: language, ...(translation ? { translation: { english: english.trim() } } : {}) };
      const pending = session.start(audio, context); render(); await pending;
      if (id !== generation.current) return;
      if (session.state.stage === 'confirmation') { setReference(session.state.transcription); setOriginalTranscript(session.state.transcription); }
      setPhase('captured'); render();
    } catch { if (id === generation.current) { setPhase('ready'); setError('Capture failed or reached the 60-second limit. Record again and stop before the limit.'); } }
  }
  async function confirm() {
    const id = generation.current;
    const transcription = originalTranscript;
    setPhase('processing');
    const pending = session.confirm(reference); render(); await pending;
    if (id !== generation.current) return;
    if (session.state.stage === 'complete') setReviewInput({ nativeLanguage: 'English', context: { targetLanguage: language, ...(translation ? { translation: { english } } : {}) }, transcription, confirmedReference: reference.trim(), azure: session.state.feedback.assessment });
    setPhase('captured'); render();
  }
  const state = session.state;
  const ready = phase === 'ready';
  return <ScreenShell><View style={{ gap: 16 }}>
    <Text accessibilityRole="header">Speaking Practice</Text>
    <Button title={`Target language: ${language} ▾`} disabled={!ready} onPress={() => setDropdown(v => !v)} />
    {dropdown && ready && <View>{(['Spanish', 'Italian'] as const).map(l => <Button key={l} title={l} onPress={() => { setLanguage(l); setDropdown(false); }} />)}</View>}
    <Button title={translation ? 'Mode: translate from English' : 'Mode: freestyle'} disabled={!ready} onPress={() => setTranslation(v => !v)} />
    {translation && <><Text>Translate this English sentence into {language}.</Text><TextInput accessibilityLabel="English sentence to translate" value={english} onChangeText={setEnglish} editable={ready} maxLength={1000} multiline style={{ borderWidth: 1, padding: 12 }} /><Text>Random Tatoeba sentences are unavailable until reviewed pairs are bundled. You can enter your own sentence.</Text></>}
    <Text>Record up to 60 seconds; stop before the limit. Audio is uploaded for transcription when you stop. Assessment and GPT review may incur provider charges. Nothing is saved to history.</Text>
    <Text>Start requests microphone permission; already-granted access may not prompt again. If denied, enable microphone access in browser or app settings. Web requires HTTPS or localhost.</Text>
    {ready && <Button title="Start recording" disabled={translation && !english.trim()} onPress={start} />}
    {phase === 'recording' && <Button title="Stop and transcribe" onPress={stop} />}
    <Text accessibilityLiveRegion="polite">{phase === 'recording' ? 'Recording. Stop before 60 seconds.' : phase === 'processing' ? 'Evaluating your attempt…' : phase === 'starting' ? 'Requesting microphone access…' : ''}</Text>
    {!!error && <Text accessibilityRole="alert">{error}</Text>}
    {(state.stage === 'confirmation' || state.stage === 'failed' && state.failedStage !== 'transcription') && <><Text>Confirm or correct the transcript for Azure. Edits do not change what was recorded.</Text><TextInput accessibilityLabel="Confirmed transcript" value={reference} onChangeText={setReference} multiline maxLength={1000} style={{ borderWidth: 1, padding: 12 }} /><Button title="Check pronunciation and wording" disabled={!reference.trim() || phase === 'processing'} onPress={confirm} /></>}
    {state.stage === 'failed' && <Text accessibilityRole="alert">{state.message}</Text>}
    {state.stage === 'complete' && <View style={{ gap: 12 }}><Text>Azure estimates depend on locale ({state.feedback.assessment.locale}) and confirmed reference. They are fallible, not measures of accent legitimacy or overall proficiency. Tap, hover or focus a word for its estimate.</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{state.feedback.assessment.words.map((word, i) => <WordFeedback key={i} word={word} />)}</View><Text>{state.feedback.prose}</Text>{state.feedback.canonicalExample && <Text>Example: {state.feedback.canonicalExample}</Text>}{reviewInput && <FollowupPanel attempt={reviewInput} summary={state.feedback.prose} onRetry={context => { void reset(context); }} />}</View>}
    <Button title="Cancel / reset attempt" onPress={() => { void reset(); }} />
    {state.stage === 'failed' && state.failedStage === 'transcription' && <Text>Reset and record again to retry transcription.</Text>}
  </View></ScreenShell>;
}
