const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const m = { exports: {} };
new Function('exports', ts.transpileModule(fs.readFileSync('src/lessons/spanish/pcmRecording.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText)(m.exports);
const { pcmWav } = m.exports;
test('normalizes stereo 48 kHz audio into canonical mono 16-bit 16 kHz WAV', () => {
  const bytes = pcmWav(new Float32Array(96000).fill(0.5), 48000, 2);
  const view = new DataView(bytes.buffer);
  assert.equal(bytes.length, 32044);
  assert.equal(view.getUint32(24, true), 16000);
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(view.getInt16(44, true), 16384);
});
test('rejects empty and over-limit recordings and accepts exactly 30 seconds', () => {
  assert.throws(() => pcmWav(new Float32Array(), 16000, 1));
  assert.throws(() => pcmWav(new Float32Array(480001), 16000, 1));
  assert.equal(pcmWav(new Float32Array(480000), 16000, 1).length, 960044);
});
