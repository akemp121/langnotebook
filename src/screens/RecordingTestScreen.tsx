import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { DarkButton } from '@/components/DarkButton';
import { useSpeakingRecording } from '@/lessons/spanish/useSpeakingRecording';

import { RecordingPreview } from './RecordingPreview';

/** Temporary manual capture diagnostic. No uploads, transcription, or assessment. */
export function RecordingTestScreen() {
  const recording = useSpeakingRecording();
  const [status, setStatus] = useState('Ready');
  const [phase, setPhase] = useState('ready');
  const [uri, setUri] = useState('');
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);
  async function run(action: 'start' | 'stop' | 'cancel' | 'release') {
    const attempt = ++generation.current;
    setPhase('busy');
    try {
      if (action === 'start') {
        setUri(''); await recording.start();
        if (attempt !== generation.current) return;
        setPhase('recording'); setStatus('Recording — say hola, casa, niño, está.');
      } else if (action === 'stop') {
        const audio = await recording.stop();
        if (attempt !== generation.current) return;
        setUri(audio.uri); setPhase('saved'); setStatus('Recording saved locally. Inspect and replay below.');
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
  return (
    <View style={styles.content}>
      <AppText variant="heading">Recording test</AppText>
      <AppText>Temporary Web/Android diagnostic. Nothing is uploaded. Recording is discarded at 30 seconds; stop earlier to save a test clip. Leaving this screen deletes the clip.</AppText>
      <View accessibilityLiveRegion="polite"><AppText>{status}</AppText></View>
      <DarkButton label="Start recording" disabled={phase !== 'ready'} onPress={() => run('start')} />
      <DarkButton label="Stop and inspect" disabled={phase !== 'recording'} onPress={() => run('stop')} />
      <DarkButton label="Cancel recording" disabled={phase !== 'recording'} onPress={() => run('cancel')} />
      {uri ? <RecordingPreview key={uri} uri={uri} /> : null}
      <DarkButton label="Delete recording" disabled={phase !== 'saved'} onPress={() => run('release')} />
      <AppText>Try denying permission, recording a short clip, replaying it, cancelling, and leaving while recording. Check that the microphone indicator turns off after stop, cancel, or exit. After the 30-second cutoff, Stop may report recording-failed; use Start to try again.</AppText>
    </View>
  );
}
const styles = StyleSheet.create({ content: { gap: 16 } });
