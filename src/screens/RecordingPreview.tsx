import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { DarkButton } from '@/components/DarkButton';

import { readRecordingBytes } from './readRecordingBytes';

export function RecordingPreview({ uri }: { uri: string }) {
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);
  const [details, setDetails] = useState('Reading WAV header…');
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [replayStage, setReplayStage] = useState('Not requested');
  const request = useRef<{ timer?: ReturnType<typeof setTimeout> } | null>(null);

  function finishRequest() {
    if (request.current) clearTimeout(request.current.timer);
    request.current = null;
    setStarting(false);
  }

  useEffect(() => {
    if (status.playing || status.error || status.didJustFinish) {
      // Synchronize the pending command with the external native player's status.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      finishRequest();
    }
  }, [status.playing, status.error, status.didJustFinish]);
  useEffect(() => () => {
    if (request.current) clearTimeout(request.current.timer);
    request.current = null;
  }, []);
  const [completion, setCompletion] = useState('Not observed');
  const [previousFinish, setPreviousFinish] = useState(false);
  const observedCompletion = status.didJustFinish && !previousFinish
    ? `Observed at ${status.currentTime.toFixed(3)} / ${status.duration.toFixed(3)} seconds` : completion;
  if (status.didJustFinish !== previousFinish) {
    setPreviousFinish(status.didJustFinish);
    if (status.didJustFinish) setCompletion(observedCompletion);
  }
  const playerState = status.error || playbackError ? 'error'
    : !status.isLoaded ? 'loading' : status.playing ? 'playing' : starting ? 'starting' : 'ready';

  async function replay() {
    if (request.current || status.playing || !status.isLoaded) return;
    const attempt: { timer?: ReturnType<typeof setTimeout> } = {};
    let stage = 'Preparing';
    const advance = (next: string) => { stage = next; setReplayStage(next); };
    request.current = attempt;
    setStarting(true);
    attempt.timer = setTimeout(() => {
      if (request.current !== attempt) return;
      finishRequest();
      try {
        player.pause();
        setPlaybackError(`Playback did not start within 3 seconds. Last stage: ${stage}. Try again.`);
      } catch (error) {
        setPlaybackError(`Playback did not start; pause failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    }, 3000);
    setPlaybackError(null);
    setCompletion('Not observed');
    try {
      if (Platform.OS === 'android') {
        advance('Configuring Android playback mode');
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, interruptionMode: 'doNotMix' });
        if (request.current !== attempt) return;
      }
      advance('Seeking to start (seek unresolved)');
      const seek = player.seekTo(0);
      // Observe rejection even if synchronous play() throws before we await it.
      void seek.catch(() => {});
      if (Platform.OS === 'web') {
        // Preserve the browser user gesture: do not await before play().
        advance('Play requested (seek unresolved)');
        player.play();
        await seek;
        if (request.current !== attempt) return;
      } else {
        await seek;
        if (request.current !== attempt) return;
        advance('Play requested (seek resolved)');
        player.play();
      }
      advance('Waiting for native playing (play returned; seek resolved)');
    } catch (error) {
      if (request.current !== attempt) return;
      finishRequest();
      setPlaybackError(`Replay failed: ${error instanceof Error ? error.message : String(error)} (stage: ${stage})`);
    }
  }

  function pause() {
    setPlaybackError(null);
    try {
      player.pause();
    } catch (error) {
      setPlaybackError(`Pause failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  useEffect(() => {
    let alive = true;
    void readRecordingBytes(uri).then(buffer => {
      const view = new DataView(buffer);
      const tag = (offset: number) => String.fromCharCode(...new Uint8Array(buffer, offset, 4));
      if (buffer.byteLength < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE' || tag(36) !== 'data') throw new Error('Invalid WAV header');
      const rate = view.getUint32(24, true);
      const channels = view.getUint16(22, true);
      const bits = view.getUint16(34, true);
      const seconds = view.getUint32(40, true) / view.getUint32(28, true);
      const valid = rate === 16000 && channels === 1 && bits === 16 && view.getUint16(20, true) === 1 && seconds > 0 && seconds <= 30;
      if (alive) setDetails(`${valid ? 'PASS' : 'FAIL'}: PCM WAV · ${rate} Hz · ${channels} channel · ${bits} bit · ${seconds.toFixed(2)} seconds · ${buffer.byteLength} bytes`);
    }).catch(() => { if (alive) setDetails('FAIL: Could not read the saved WAV header.'); });
    return () => { alive = false; };
  }, [uri]);
  return (
    <View style={{ gap: 12 }} accessibilityLiveRegion="polite">
      <AppText>{details}</AppText>
      <AppText>Temporary URI: {uri}</AppText>
      <AppText>Player state: {playerState}</AppText>
      <AppText>Last replay stage: {replayStage}</AppText>
      <AppText>Playback position: {status.currentTime.toFixed(3)} seconds · Player duration: {status.duration.toFixed(3)} seconds</AppText>
      <AppText>didJustFinish: {String(status.didJustFinish)}</AppText>
      <AppText>Completion since last replay: {observedCompletion}</AppText>
      {status.error ? <AppText>Player error: {status.error}</AppText> : null}
      {playbackError ? <AppText>{playbackError}</AppText> : null}
      <DarkButton label={status.playing ? 'Playing…' : starting ? 'Starting…' : 'Replay recording'} disabled={!status.isLoaded || starting || status.playing} onPress={replay} />
      <DarkButton label="Pause playback" disabled={!status.playing} onPress={pause} />
    </View>
  );
}
