import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { DarkButton } from '@/components/DarkButton';
import { useSpeakingRecording } from '@/lessons/spanish/useSpeakingRecording';

import { speakingApi } from '@/lessons/spanish/speakingApi';
import type { SpeakingAdapters } from '@/lessons/spanish/speakingSession';
import type { AzurePronunciationAssessment, CachedPcmWav, ConfirmedReferenceText } from '@/lessons/spanish/speakingPracticeContract';

import { RecordingPreview } from './RecordingPreview';

/** Temporary phrase diagnostic using the same transcription and assessment adapters as lesson practice. */
export function RecordingTestScreen({ adapters = speakingApi, locale = process.env.EXPO_PUBLIC_AZURE_SPEECH_LOCALE ?? '' }: { adapters?: Pick<SpeakingAdapters, 'transcribe' | 'assess'>; locale?: string } = {}) {
  const recording = useSpeakingRecording();
  const [status, setStatus] = useState('Ready');
  const [phase, setPhase] = useState('ready');
  const [uri, setUri] = useState('');
  const [audio, setAudio] = useState<CachedPcmWav | undefined>(undefined);
  const [transcript, setTranscript] = useState('');
  const [referenceText, setReferenceText] = useState('');
  const [assessment, setAssessment] = useState<AzurePronunciationAssessment | undefined>(undefined);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);
  async function run(action: 'start' | 'stop' | 'cancel' | 'release') {
    const attempt = ++generation.current;
    setTranscript('');
    setReferenceText('');
    setAssessment(undefined);
    setAudio(undefined);
    setPhase('busy');
    setStatus(action === 'start' ? 'Requesting microphone access…' : 'Processing recording…');
    try {
      if (action === 'start') {
        setUri(''); await recording.start();
        if (attempt !== generation.current) return;
        setPhase('recording'); setStatus('Microphone access granted. Recording — say a Spanish phrase of your choice.');
      } else if (action === 'stop') {
        const audio = await recording.stop();
        if (attempt !== generation.current) return;
        setAudio(audio); setUri(audio.uri); setPhase('saved'); setStatus('Recording saved locally. Inspect and replay below.');
      } else {
        setUri('');
        await recording[action]();
        if (attempt !== generation.current) return;
        setPhase('ready'); setStatus('Ready — temporary recording deleted.');
      }
    } catch (error) {
      if (attempt !== generation.current) return;
      setUri(''); setPhase('ready');
      setStatus(`Could not finish: ${error instanceof Error ? error.message : 'recording-failed'}. Check microphone permission and try again.`);
    }
  }
  async function transcribe() {
    if (!audio) return;
    const attempt = ++generation.current;
    setPhase('uploading'); setTranscript(''); setStatus('Uploading saved WAV for transcription…');
    try {
      const result = await adapters.transcribe(audio);
      if (attempt !== generation.current) return;
      setTranscript(result.text);
      setReferenceText(result.text);
      setAssessment(undefined);
      setStatus(result.text.trim() ? 'Transcription complete. Review/edit the reference before optional Azure assessment.' : 'Empty transcript: no usable text returned. Replay the clip to check capture, then retry or record again.');
    } catch (error) {
      if (attempt !== generation.current) return;
      setStatus(`Transcription failed: ${error instanceof Error ? error.message : 'request-failed'}. No pronunciation result is available.`);
    } finally { if (attempt === generation.current) setPhase('saved'); }
  }
  async function assess() {
    if (!audio || !transcript.trim() || !referenceText.trim() || !locale) return;
    const attempt = ++generation.current;
    setPhase('assessing'); setAssessment(undefined); setStatus('Sending the same saved WAV and confirmed reference to Azure Speech…');
    try {
      const result = await adapters.assess({ audio, referenceText: referenceText.trim() as ConfirmedReferenceText, locale });
      if (attempt !== generation.current) return;
      setAssessment(result);
      setStatus('Azure assessment complete. Estimates depend on locale and the confirmed reference.');
    } catch (error) {
      if (attempt !== generation.current) return;
      setStatus(`Azure assessment failed: ${error instanceof Error ? error.message : 'request-failed'}. No pronunciation result is available.`);
    } finally { if (attempt === generation.current) setPhase('saved'); }
  }
  return (
    <View style={styles.content}>
      <AppText variant="heading">Recording test</AppText>
      <AppText>Temporary Web/Android phrase diagnostic. Say any Spanish phrase, not just one word. Recording is discarded at 30 seconds; stop earlier. Transcription and optional Azure assessment upload the same saved WAV through our server and may incur charges. Leaving deletes local attempt data.</AppText>
      <AppText>Permission: Start requests microphone access. If already granted, no new prompt is expected. If denied, enable microphone access in browser/site or Android app settings and retry. On Web use localhost or HTTPS.</AppText>
      <View accessibilityLiveRegion="polite"><AppText>{status}</AppText>{transcript ? <AppText>OpenAI transcript (unchanged): {transcript}</AppText> : null}</View>
      {transcript.trim() ? <>
        <AppText>Review or correct the reference Azure will use. Editing does not change the original transcript or recording.</AppText>
        <TextInput accessibilityLabel="Confirmed text for Azure assessment" value={referenceText} editable={phase === 'saved'} maxLength={1000} multiline onChangeText={text => { setReferenceText(text); setAssessment(undefined); }} style={styles.input} />
        <AppText>{locale ? `Azure locale: ${locale}` : 'Azure assessment is disabled: set EXPO_PUBLIC_AZURE_SPEECH_LOCALE to a server-allowlisted locale.'}</AppText>
        <DarkButton label="Check with Azure Speech" disabled={phase !== 'saved' || !referenceText.trim() || !locale} onPress={assess} />
      </> : null}
      {assessment ? <View accessibilityLiveRegion="polite">
        <AppText>Azure Speech estimates (0–100), locale {assessment.locale}, based on reference: {assessment.referenceText}. Fallible and reference-dependent; not a measure of accent legitimacy or overall language proficiency.</AppText>
        {Object.entries(assessment.scores).map(([name, score]) => <AppText key={name}>{name}: {score}</AppText>)}
        {!Object.keys(assessment.scores).length ? <AppText>No overall estimates were returned.</AppText> : null}
        {assessment.words.map((word, index) => <AppText key={`${word.word}-${index}`}>{word.word}: accuracy {word.accuracyScore ?? 'unavailable'}; miscue {word.errorType ?? 'unavailable'}</AppText>)}
        {!assessment.words.length ? <AppText>No word-level results were returned.</AppText> : null}
      </View> : null}
      <DarkButton label="Start recording" disabled={phase !== 'ready'} onPress={() => run('start')} />
      <DarkButton label="Stop and inspect" disabled={phase !== 'recording'} onPress={() => run('stop')} />
      <DarkButton label="Cancel recording" disabled={phase === 'ready'} onPress={() => run('cancel')} />
      <DarkButton label="Transcribe saved phrase" disabled={phase !== 'saved'} onPress={transcribe} />
      {uri ? <RecordingPreview key={uri} uri={uri} /> : null}
      <DarkButton label="Delete recording" disabled={phase !== 'saved'} onPress={() => run('release')} />
      <AppText>Try denying permission, recording a short clip, replaying it, cancelling, and leaving while recording. Check that the microphone indicator turns off after stop, cancel, or exit. After the 30-second cutoff, Stop may report recording-failed; use Start to try again.</AppText>
    </View>
  );
}
const styles = StyleSheet.create({ content: { gap: 16 }, input: { minHeight: 64, borderWidth: 1, padding: 12, textAlignVertical: 'top' } });
