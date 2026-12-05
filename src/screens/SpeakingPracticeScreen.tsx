import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Link, type Href } from 'expo-router';
import { TextInput, View } from 'react-native';
import { PracticeButton as Button, PracticeText as Text, practiceStyles as styles } from '../speaking/PracticeUI';
import { useLessonBackNavigation } from '../hooks/useLessonBackNavigation';
import { ScreenShell } from '../components/ScreenShell';
import { useSpeakingRecording } from '../lessons/spanish/useSpeakingRecording';
import { createSpeakingApi } from '../lessons/spanish/speakingApi';
import type { ConfirmedReferenceText } from '../lessons/spanish/speakingPracticeContract';
import { CombinedFeedbackSession, type PracticeContext, type ReviewerInput, type FeedbackAdapters } from '../speaking/combinedFeedback';
import { FollowupPanel } from '../speaking/FollowupPanel';
import { WordFeedback } from '../speaking/WordFeedback';
import { findTatoebaPrompt, pickRandomTatoebaPrompt, type TatoebaPrompt } from '../speaking/tatoebaPairs';

type PracticeView = 'ready/freestyle' | 'ready/sentence' | 'recording' | 'transcript-review' | 'results' | 'follow-up-composition' | 'results-with-follow-up-history' | 'pending' | 'transcription-error';
type CapturePhase = 'ready' | 'resetting' | 'starting' | 'recording' | 'processing' | 'captured' | 'leaving';
type ResultsView = Extract<PracticeView, 'results' | 'follow-up-composition' | 'results-with-follow-up-history'>;

export function SpeakingPracticeScreen({ adapters }: { adapters?: FeedbackAdapters } = {}) {
  const [language, setLanguage] = useState<'Spanish' | 'Italian'>('Spanish');
  const [dropdown, setDropdown] = useState(false);
  const [translation, setTranslation] = useState(false);
  const [english, setEnglish] = useState('');
  const [tatoebaPrompt, setTatoebaPrompt] = useState<TatoebaPrompt>();
  const [phase, setPhase] = useState<CapturePhase>('ready');
  const [resultsView, setResultsView] = useState<ResultsView>('results');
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
  function practiceContext(): PracticeContext {
    const source = english.trim();
    const selected = tatoebaPrompt?.english === source ? tatoebaPrompt : undefined;
    return {
      targetLanguage: language,
      ...(translation ? { translation: { english: source, ...(selected ? { pair: {
        target: selected.target, sourceUrl: selected.sourceUrl, targetUrl: selected.targetUrl, attribution: selected.attribution,
      } } : {}) } } : {}),
    };
  }
  // Invalidate both capture continuations and provider results before releasing audio.
  // Also runs on unmount (including navigation that bypasses our back control).
  const invalidateAttempt = useCallback(() => {
    generation.current++;
    session.reset();
  }, [session]);
  useEffect(() => invalidateAttempt, [invalidateAttempt]);
  async function reset(context?: PracticeContext) {
    setResultsView('results');
    invalidateAttempt(); setReference(''); setOriginalTranscript(''); setReviewInput(undefined); setError(''); setPhase('resetting'); render();
    if (context) {
      setLanguage(context.targetLanguage);
      setTranslation(!!context.translation);
      setEnglish(context.translation?.english ?? '');
      const pair = context.translation?.pair;
      setTatoebaPrompt(pair ? findTatoebaPrompt(context.targetLanguage, context.translation!.english, pair) : undefined);
    }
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
      const pending = session.start(audio, practiceContext()); render(); await pending;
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
    if (session.state.stage === 'complete') setReviewInput({ nativeLanguage: 'English', context: practiceContext(), transcription, confirmedReference: reference.trim(), azure: session.state.feedback.assessment });
    setPhase('captured'); render();
  }
  async function retryTranscription() {
    const id = generation.current; setPhase('processing');
    const pending = session.retryTranscription(); render(); await pending;
    if (id !== generation.current) return;
    if (session.state.stage === 'confirmation') { setReference(session.state.transcription); setOriginalTranscript(session.state.transcription); }
    setPhase('captured'); render();
  }
  const beforeBack = useCallback(async () => {
    // Invalidate pending capture/provider work before releasing the original WAV.
    invalidateAttempt();
    setReference(''); setOriginalTranscript(''); setReviewInput(undefined);
    setError(''); setPhase('leaving'); render();
    await capture.cancel();
  }, [invalidateAttempt, capture]);
  const backToLessons = useLessonBackNavigation(beforeBack);
  const state = session.state;
  const view: PracticeView = phase === 'ready' ? (translation ? 'ready/sentence' : 'ready/freestyle')
    : phase === 'recording' ? 'recording'
    : state.stage === 'complete' ? resultsView
    : state.stage === 'confirmation' || (state.stage === 'failed' && state.failedStage !== 'transcription') ? 'transcript-review'
    : state.stage === 'failed' ? 'transcription-error' : 'pending';
  const ready = view === 'ready/freestyle' || view === 'ready/sentence';
  const showingResults = view === 'results' || view === 'follow-up-composition' || view === 'results-with-follow-up-history';
  return <ScreenShell><View style={styles.content}>
    <Button title="‹ Back to lessons" accessibilityLabel="Back to lessons" onPress={backToLessons} />
    <Text accessibilityRole="header">Speaking Practice</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 16 }}>
      <View style={{ gap: 8 }}>
        <Text style={styles.note}>Target Language:</Text>
        <Button title={`${language} ▾`} accessibilityLabel={`Target language: ${language}`} disabled={!ready} onPress={() => setDropdown(v => !v)} />
        {dropdown && ready && <View>{(['Spanish', 'Italian'] as const).map(l => <Button key={l} title={l} onPress={() => { setLanguage(l); setTatoebaPrompt(undefined); setDropdown(false); }} />)}</View>}
      </View>
      <View style={{ gap: 8 }}>
        <Text style={styles.note}>Mode:</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button title="Freestyle" disabled={!ready || !translation} onPress={() => setTranslation(false)} />
          <Button title="Sentence" disabled={!ready || translation} onPress={() => setTranslation(true)} />
        </View>
      </View>
      <View style={{ marginLeft: 'auto' }}>
        <Button title="New Session" disabled={phase === 'resetting' || phase === 'leaving'} onPress={() => { setDropdown(false); void reset(); }} />
      </View>
    </View>
    <View style={styles.card}>
    {translation && ready && <><Text>Translate this English sentence into {language}.</Text><TextInput accessibilityLabel="English sentence to translate" value={english} onChangeText={value => { setEnglish(value); if (tatoebaPrompt && value !== tatoebaPrompt.english) setTatoebaPrompt(undefined); }} editable={ready} maxLength={1000} multiline style={styles.input} /><Button title="Use a random Tatoeba sentence" disabled={!ready} onPress={() => { const prompt = pickRandomTatoebaPrompt(language); setTatoebaPrompt(prompt); setEnglish(prompt.english); }} />{tatoebaPrompt && tatoebaPrompt.english === english && <View><Text>This target translation is a reference and is hidden unless needed for feedback.</Text><Link style={styles.link} href={tatoebaPrompt.sourceUrl as Href} target="_blank" rel="noopener noreferrer">Source: Tatoeba sentence #{tatoebaPrompt.sourceId}</Link><Text>Text licensed under </Text><Link style={styles.link} href="https://creativecommons.org/licenses/by/2.0/fr/" target="_blank" rel="noopener noreferrer">CC BY 2.0 FR</Link></View>}<Text>You can also enter your own English sentence. You will see only the English prompt before recording.</Text></>}
    {(ready || view === 'recording' || view === 'pending') && <View><Text style={styles.sectionTitle} accessibilityRole="header">Your recording</Text><Text style={styles.note}>Record up to 60 seconds; stop before the limit. Audio is uploaded for transcription when you stop. Assessment and GPT review may incur provider charges. Nothing is saved to history.</Text>
    <Text style={styles.note}>Start requests microphone permission; already-granted access may not prompt again. If denied, enable microphone access in browser or app settings. Web requires HTTPS or localhost.</Text>
    {ready && <Button title="Start recording" disabled={translation && !english.trim()} onPress={start} />}
    {phase === 'recording' && <Button title="Stop and transcribe" onPress={stop} />}
    <Text style={phase === 'recording' || phase === 'processing' || phase === 'starting' ? styles.status : styles.note} accessibilityLiveRegion="polite">{phase === 'recording' ? 'Recording. Stop before 60 seconds.' : phase === 'processing' ? 'Evaluating your attempt…' : phase === 'starting' ? 'Requesting microphone access…' : ''}</Text>
    </View>}
    {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
    {view === 'transcript-review' && <View><Text style={styles.sectionTitle} accessibilityRole="header">Review your words</Text><Text>Confirm or correct the transcript for Azure. Edits do not change what was recorded.</Text><TextInput accessibilityLabel="Confirmed transcript" value={reference} onChangeText={setReference} multiline maxLength={1000} style={styles.input} /><Button title="Check pronunciation and wording" disabled={!reference.trim() || phase === 'processing'} onPress={confirm} /></View>}
    {state.stage === 'failed' && <Text style={styles.error} accessibilityRole="alert">{state.message}</Text>}
    {showingResults && state.stage === 'complete' && <View><Text style={styles.sectionTitle} accessibilityRole="header">Your feedback</Text><Text style={styles.note}>Azure estimates depend on locale ({state.feedback.assessment.locale}) and confirmed reference. They are fallible, not measures of accent legitimacy or overall proficiency. Tap, hover or focus a word for its estimate.</Text><View style={styles.words}>{state.feedback.assessment.words.map((word, i) => <WordFeedback key={i} word={word} />)}</View><View style={styles.inset}><Text>{state.feedback.prose}</Text></View>{state.feedback.canonicalExample && <View><Text>Example: {state.feedback.canonicalExample}</Text>{reviewInput?.context.translation?.pair && <Link style={styles.link} href={reviewInput.context.translation.pair.targetUrl as Href} target="_blank" rel="noopener noreferrer">Tatoeba target sentence source</Link>}</View>}{reviewInput && <FollowupPanel onViewChange={setResultsView} attempt={reviewInput} summary={state.feedback.prose} onRetry={context => { void reset(context); }} />}</View>}
    {state.stage === 'failed' && state.failedStage === 'transcription' && <Button title="Retry transcription" onPress={retryTranscription} />}
    </View>
  </View></ScreenShell>;
}
