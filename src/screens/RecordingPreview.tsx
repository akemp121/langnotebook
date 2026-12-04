import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { DarkButton } from '@/components/DarkButton';

import { readRecordingBytes } from './readRecordingBytes';

export function RecordingPreview({ uri }: { uri: string }) {
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);
  const [details, setDetails] = useState('Reading WAV header…');
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const playerState = status.error || playbackError ? 'error'
    : !status.isLoaded ? 'loading' : status.playing ? 'playing' : 'ready';

  async function replay() {
    setPlaybackError(null);
    try {
      await player.seekTo(0);
      player.play();
    } catch (error) {
      setPlaybackError(`Replay failed: ${error instanceof Error ? error.message : String(error)}`);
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
      {status.error ? <AppText>Player error: {status.error}</AppText> : null}
      {playbackError ? <AppText>{playbackError}</AppText> : null}
      <DarkButton label="Replay recording" disabled={!status.isLoaded} onPress={replay} />
      <DarkButton label="Pause playback" disabled={!status.playing} onPress={pause} />
    </View>
  );
}
