import { useEffect, useRef } from 'react';

import { pcmWav } from './pcmRecording';
import type { CachedPcmWav } from './speakingPracticeContract';

export function useSpeakingRecording(maxSeconds = 30) {
  const state = useRef({ generation: 0, busy: false, media: undefined as MediaStream | undefined,
    recorder: undefined as MediaRecorder | undefined, chunks: [] as Blob[], uri: '',
    timer: undefined as ReturnType<typeof setTimeout> | undefined });
  async function clear() {
    const s = state.current;
    s.generation++;
    clearTimeout(s.timer);
    if (s.recorder?.state === 'recording') s.recorder.stop();
    s.media?.getTracks().forEach((track) => track.stop());
    s.media = undefined; s.recorder = undefined; s.chunks = [];
    if (s.uri) URL.revokeObjectURL(s.uri);
    s.uri = '';
  }
  useEffect(() => () => { void clear(); }, []);
  async function start() {
    const s = state.current;
    if (s.busy || s.recorder) throw new Error('recording-failed');
    s.busy = true;
    const cleanup = clear();
    const generation = s.generation;
    try {
      await cleanup;
      if (generation !== s.generation) return;
      if (!globalThis.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error('recording-failed');
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (generation !== s.generation) { media.getTracks().forEach((t) => t.stop()); return; }
      s.media = media;
      const recorder = new MediaRecorder(media);
      s.recorder = recorder;
      recorder.ondataavailable = (event) => { if (generation === s.generation) s.chunks.push(event.data); };
      recorder.start();
      s.timer = setTimeout(() => { void clear(); }, Math.min(maxSeconds, 60) * 1000);
    } catch (error) { await clear(); throw error; }
    finally { s.busy = false; }
  }
  async function stop(): Promise<CachedPcmWav> {
    const s = state.current;
    const recorder = s.recorder;
    if (!recorder || s.busy) throw new Error('recording-failed');
    s.busy = true;
    const generation = s.generation;
    clearTimeout(s.timer);
    let context: AudioContext | undefined;
    try {
      await new Promise<void>((resolve, reject) => {
        recorder.onstop = () => resolve(); recorder.onerror = () => reject(new Error('recording-failed')); recorder.stop();
      });
      s.media?.getTracks().forEach((track) => track.stop());
      context = new AudioContext();
      const decoded = await context.decodeAudioData(await new Blob(s.chunks).arrayBuffer());
      const samples = new Float32Array(decoded.length * decoded.numberOfChannels);
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        const channel = decoded.getChannelData(c);
        for (let i = 0; i < channel.length; i++) samples[i * decoded.numberOfChannels + c] = channel[i];
      }
      const bytes = pcmWav(samples, decoded.sampleRate, decoded.numberOfChannels, maxSeconds);
      if (generation !== s.generation) throw new Error('cancelled');
      s.uri = URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' }));
      s.recorder = undefined; s.chunks = [];
      return { uri: s.uri, mimeType: 'audio/wav', sampleRateHz: 16000, channels: 1, bitsPerSample: 16 };
    } catch (error) { await clear(); throw error; }
    finally { await context?.close(); s.busy = false; }
  }
  return { start, stop, cancel: clear, release: clear };
}
