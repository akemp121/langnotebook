import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { useEffect, useRef } from 'react';

import { pcmWav } from './pcmRecording';
import type { CachedPcmWav } from './speakingPracticeContract';

/** Capture remains inactive until start. Keep the returned URI unchanged for both calls. */
export function useSpeakingRecording(maxSeconds = 30) {
  const { stream } = useAudioStream({ sampleRate: 16000, channels: 1, encoding: 'int16' });
  const state = useRef({ generation: 0, busy: false, active: false, uri: '', timer: undefined as ReturnType<typeof setTimeout> | undefined });
  const clear = async () => {
    const current = state.current;
    current.generation++;
    clearTimeout(current.timer);
    stream.stop();
    current.active = false;
    if (current.uri) {
      const file = new File(current.uri);
      if (file.exists) file.delete();
      current.uri = '';
    }
    await setAudioModeAsync({ allowsRecording: false });
  };
  useEffect(() => () => { void clear(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function start() {
    const current = state.current;
    if (current.busy || current.active) throw new Error('recording-failed');
    current.busy = true;
    const cleanup = clear();
    const generation = current.generation;
    try {
      await cleanup;
      if (generation !== current.generation) return;
      if (!(await requestRecordingPermissionsAsync()).granted) throw new Error('permission-denied');
      if (generation !== current.generation) return;
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      if (generation !== current.generation) { await clear(); return; }
      await stream.start();
      if (generation !== current.generation) { await clear(); return; }
      const result = await stream.startFileRecordingAsync({ directory: 'cache', format: 'wav' });
      current.uri = result.uri;
      if (generation !== current.generation) { await clear(); return; }
      current.active = true;
      current.timer = setTimeout(() => { void clear(); }, Math.min(maxSeconds, 60) * 1000);
    } catch (error) { await clear(); throw error; }
    finally { current.busy = false; }
  }
  async function stop(): Promise<CachedPcmWav> {
    const current = state.current;
    if (!current.active || current.busy) throw new Error('recording-failed');
    current.busy = true;
    const generation = current.generation;
    clearTimeout(current.timer);
    try {
      const result = await stream.stopFileRecordingAsync();
      stream.stop(); current.active = false;
      if (result.duration > Math.min(maxSeconds, 60) || result.encoding !== 'int16') throw new Error('invalid-audio');
      const source = new File(result.uri);
      const bytes = new Uint8Array(await source.arrayBuffer());
      // Fail closed if the native writer did not return its documented PCM container.
      const view = new DataView(bytes.buffer);
      const tag = (offset: number) => String.fromCharCode(...bytes.slice(offset, offset + 4));
      if (bytes.length < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE'
        || tag(12) !== 'fmt ' || tag(36) !== 'data' || view.getUint16(20, true) !== 1
        || view.getUint16(34, true) !== 16 || view.getUint32(24, true) !== result.sampleRate
        || view.getUint16(22, true) !== result.channels
        || view.getUint32(40, true) !== bytes.length - 44) throw new Error('invalid-audio');
      const samples = new Float32Array((bytes.length - 44) / 2);
      for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(44 + i * 2, true) / 32768;
      const canonical = new File(Paths.cache, `speech-${Date.now()}.wav`);
      canonical.create();
      current.uri = canonical.uri;
      source.delete();
      await canonical.write(pcmWav(samples, result.sampleRate, result.channels, maxSeconds));
      if (generation !== current.generation) { if (canonical.exists) canonical.delete(); throw new Error('cancelled'); }
      await setAudioModeAsync({ allowsRecording: false });
      return { uri: canonical.uri, mimeType: 'audio/wav', sampleRateHz: 16000, channels: 1, bitsPerSample: 16 };
    } catch (error) { await clear(); throw error; }
    finally { current.busy = false; }
  }
  return { start, stop, cancel: clear, release: clear };
}
