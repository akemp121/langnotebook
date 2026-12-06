import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { PracticeSentencePrompt, PracticeStatus, PracticeHeader, PracticeLanguageSelector, PracticeModeSelector, PracticeNewSessionButton, PracticePanel, PracticeMicrophone, PracticeButton as Button, PracticeText as Text, practiceStyles as styles } from '../speaking/PracticeUI';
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
  const [editingPrompt, setEditingPrompt] = useState(false);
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
  const pendingWork = useRef(false);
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
    pendingWork.current = false;
    session.reset();
  }, [session]);
  useEffect(() => invalidateAttempt, [invalidateAttempt]);
  async function reset(context?: PracticeContext) {
    // Dropping reviewInput unmounts FollowupPanel, discarding its session and draft.
    // With no retry context, leave the selected language, mode, and prompt untouched.
    setDropdown(false);
    setEditingPrompt(false);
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
    if (pendingWork.current || phase !== 'ready' || (translation && !english.trim())) return;
    pendingWork.current = true;
    setEditingPrompt(false);
    const id = ++generation.current;
    setPhase('starting'); setError(''); session.reset(); setReviewInput(undefined); render();
    try { await capture.start(); if (id === generation.current) setPhase('recording'); }
    catch { if (id === generation.current) { setPhase('ready'); setError('Microphone capture failed. Check microphone permission in browser or app settings and retry.'); } }
    finally { if (id === generation.current) pendingWork.current = false; }
  }
  async function stop() {
    if (pendingWork.current || phase !== 'recording') return;
    pendingWork.current = true;
    const id = generation.current; setPhase('processing'); setError('');
    try {
      const audio = await capture.stop(); if (id !== generation.current) return;
      const pending = session.start(audio, practiceContext()); render(); await pending;
      if (id !== generation.current) return;
      if (session.state.stage === 'confirmation') { setReference(session.state.transcription); setOriginalTranscript(session.state.transcription); }
      setPhase('captured'); render();
    } catch { if (id === generation.current) { setPhase('ready'); setError('Capture failed or reached the 60-second limit. Record again and stop before the limit.'); } }
    finally { if (id === generation.current) pendingWork.current = false; }
  }
  async function confirm() {
    if (pendingWork.current || !reference.trim()) return;
    pendingWork.current = true;
    const id = generation.current;
    const transcription = originalTranscript;
    setPhase('processing');
    const pending = session.confirm(reference); render(); await pending;
    if (id !== generation.current) return;
    if (session.state.stage === 'complete') setReviewInput({ nativeLanguage: 'English', context: practiceContext(), transcription, confirmedReference: reference.trim(), azure: session.state.feedback.assessment });
    pendingWork.current = false;
    setPhase('captured'); render();
  }
  async function retryTranscription() {
    if (pendingWork.current) return;
    pendingWork.current = true;
    const id = generation.current; setPhase('processing');
    const pending = session.retryTranscription(); render(); await pending;
    if (id !== generation.current) return;
    if (session.state.stage === 'confirmation') { setReference(session.state.transcription); setOriginalTranscript(session.state.transcription); }
    pendingWork.current = false;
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
    <PracticeHeader onBack={backToLessons}>
      <PracticeLanguageSelector language={language} expanded={dropdown} disabled={!ready} onToggle={() => setDropdown(v => !v)}
        onSelect={value => { setLanguage(value); setTatoebaPrompt(undefined); setDropdown(false); }} />
      <PracticeModeSelector sentence={translation} disabled={!ready} onChange={value => { setEditingPrompt(false); setTranslation(value); }} />
      <PracticeNewSessionButton disabled={phase === 'resetting' || phase === 'leaving'} onPress={() => reset()} />
    </PracticeHeader>
    {view === 'ready/sentence' && <PracticeSentencePrompt value={english} editing={editingPrompt}
      onEdit={() => setEditingPrompt(true)} onDone={() => setEditingPrompt(false)}
      onRefresh={() => { const prompt = pickRandomTatoebaPrompt(language); setTatoebaPrompt(prompt); setEnglish(prompt.english); setEditingPrompt(false); }}
      onChange={value => { setEnglish(value); if (tatoebaPrompt && value !== tatoebaPrompt.english) setTatoebaPrompt(undefined); }} />}
    <PracticePanel>
    <PracticeStatus error={!!error}>{error || (phase === 'recording' ? 'Recording...' : phase === 'processing' ? 'Evaluating your attempt…' : phase === 'starting' ? 'Requesting microphone access…' : view === 'transcript-review' ? 'Transcription ready for review.' : showingResults ? 'Feedback ready.' : '')}</PracticeStatus>
    {(ready || view === 'recording') && <View style={styles.readyPanel}>
      {ready && <Text style={styles.readyPrompt} accessibilityRole="header">Start speaking…</Text>}
      <PracticeMicrophone recording={view === 'recording'} disabled={ready && translation && !english.trim()} onPress={view === 'recording' ? stop : start} />
    </View>}
    {view === 'transcript-review' && <View><Text style={styles.sectionTitle} accessibilityRole="header">Review your words</Text><Text>Confirm or correct the transcript for Azure. Edits do not change what was recorded.</Text><TextInput accessibilityLabel="Confirmed transcript" value={reference} onChangeText={setReference} multiline maxLength={1000} style={styles.input} /><Button title="Check pronunciation and wording" disabled={!reference.trim() || phase === 'processing'} onPress={confirm} /></View>}
    {state.stage === 'failed' && <PracticeStatus error>{state.message}</PracticeStatus>}
    {showingResults && state.stage === 'complete' && <View><Text style={styles.sectionTitle} accessibilityRole="header">Your feedback</Text><Text style={styles.note}>Azure estimates depend on locale ({state.feedback.assessment.locale}) and confirmed reference. They are fallible, not measures of accent legitimacy or overall proficiency. Tap, hover or focus a word for its estimate.</Text><View style={styles.words}>{state.feedback.assessment.words.map((word, i) => <WordFeedback key={i} word={word} />)}</View><View style={styles.inset}><Text>{state.feedback.prose}</Text></View>{state.feedback.canonicalExample && <View><Text>Example: {state.feedback.canonicalExample}</Text></View>}{reviewInput && <FollowupPanel onViewChange={setResultsView} attempt={reviewInput} summary={state.feedback.prose} onRetry={context => { void reset(context); }} />}</View>}
    {state.stage === 'failed' && state.failedStage === 'transcription' && <Button title="Retry transcription" disabled={phase === 'processing'} onPress={retryTranscription} />}
    </PracticePanel>
  </View></ScreenShell>;
}
