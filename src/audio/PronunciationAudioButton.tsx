import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

import { AppText } from '@/components/AppText';
import { pronunciationAudio, type PronunciationClipId } from './pronunciationCatalog';

type Props = {
  clipId: PronunciationClipId;
  accessibilityLabel?: string;
};

/** Learner-initiated, replayable playback for one statically bundled clip. */
export function PronunciationAudioButton({ clipId, accessibilityLabel }: Props) {
  const clip = pronunciationAudio[clipId];
  const player = useAudioPlayer(clip.source);
  const status = useAudioPlayerStatus(player);
  const [localError, setLocalError] = useState<string | null>(null);
  const playbackError = status.error ?? localError;

  async function play() {
    if (!status.isLoaded || status.playing) return;
    setLocalError(null);
    try {
      // Keep play() directly in the learner's gesture for web autoplay policies.
      const seek = player.seekTo(0);
      player.play();
      void seek.catch(() => {
        setLocalError('Audio could not be played. Try again.');
      });
    } catch {
      setLocalError('Audio could not be played. Try again.');
    }
  }

  const loading = !status.isLoaded && !playbackError;
  const playing = status.playing || status.isBuffering;
  const label = playbackError
    ? `Retry pronunciation: ${clip.text}`
    : loading
      ? `Loading pronunciation: ${clip.text}`
      : playing
        ? `Playing pronunciation: ${clip.text}`
        : `Play pronunciation: ${clip.text}`;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint="Plays the reviewed pronunciation from the beginning. You can replay it."
        accessibilityState={{ disabled: loading || playing }}
        disabled={loading || playing}
        onPress={play}
        style={({ pressed }) => [styles.button, pressed && styles.pressed, (loading || playing) && styles.disabled]}
      >
        <AppText>{label}</AppText>
      </Pressable>
      {loading && <View accessibilityLiveRegion="polite"><AppText>Loading audio…</AppText></View>}
      {playbackError && <View accessibilityLiveRegion="polite"><AppText>Audio could not be played. Try again.</AppText></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  button: { minHeight: 48, justifyContent: 'center', borderWidth: 1, borderColor: '#888', borderRadius: 8, padding: 12 },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.6 },
});
