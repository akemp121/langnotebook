/** Canonicalize interleaved PCM once, before either upload. */
export function pcmWav(samples: Float32Array, sampleRate: number, channels: number, maxSeconds = 30): Uint8Array {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0 || channels < 1 || samples.length % channels) throw new Error('invalid-audio');
  const frames = samples.length / channels;
  if (!frames || frames / sampleRate > Math.min(maxSeconds, 60)) throw new Error('invalid-audio');
  const count = Math.floor(frames * 16000 / sampleRate);
  const bytes = new Uint8Array(44 + count * 2);
  const view = new DataView(bytes.buffer);
  const text = (offset: number, value: string) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); text(8, 'WAVE'); text(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true); view.setUint32(28, 32000, true); view.setUint16(32, 2, true);
  view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) {
    const position = i * sampleRate / 16000;
    const left = Math.floor(position);
    const fraction = position - left;
    let sample = 0;
    for (let channel = 0; channel < channels; channel++) {
      const a = samples[left * channels + channel];
      const b = samples[Math.min(left + 1, frames - 1) * channels + channel];
      sample += a + (b - a) * fraction;
    }
    sample = Math.max(-1, Math.min(1, sample / channels));
    view.setInt16(44 + i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
  }
  return bytes;
}
