const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function deferred() {
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  return { promise, resolve };
}
function load(path, imports, globals = {}) {
  const source = ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(`(function(require,module,exports){${source}\n})`, {
    Blob, Uint8Array, Float32Array, DataView, ArrayBuffer, ...globals,
  })((id) => {
    assert.ok(id in imports, `Unexpected import: ${id}`);
    return imports[id];
  }, module, module.exports);
  return module.exports;
}
const { pcmWav } = load('src/lessons/spanish/pcmRecording.ts', {});

function mount(platform, options = {}) {
  let unmount;
  let permissionCalls = 0;
  let starts = 0;
  let stops = 0;
  let closed = 0;
  let decoding = false;
  let timerId = 0;
  const timers = new Map();
  const files = new Map();
  const deleted = [];
  const revoked = [];
  const modes = [];
  const streamOptions = [];
  const fileOptions = [];
  const recorders = [];
  const urls = new Map();
  let sequence = 0;
  class File {
    constructor(...parts) { this.uri = parts.join('/'); }
    get exists() { return files.has(this.uri); }
    create() { files.set(this.uri, new Uint8Array()); }
    delete() { deleted.push(this.uri); files.delete(this.uri); }
    async write(bytes) {
      if (options.writeFailure) throw new Error('write-failed');
      files.set(this.uri, bytes);
    }
    async arrayBuffer() { return files.get(this.uri).slice().buffer; }
  }
  const tracks = [{ stop() { stops++; } }];
  const media = { getTracks: () => tracks };
  const stream = {
    async start() { starts++; },
    stop() { stops++; },
    async startFileRecordingAsync(config) {
      fileOptions.push(config);
      files.set('file:///raw.wav', pcmWav(new Float32Array(1600).fill(0.25), 16000, 1));
      return { uri: 'file:///raw.wav' };
    },
    async stopFileRecordingAsync() {
      return { uri: 'file:///raw.wav', duration: 0.1, sampleRate: 16000, channels: 1, encoding: 'int16' };
    },
  };
  class MediaRecorder {
    state = 'inactive';
    constructor() { recorders.push(this); }
    start() { starts++; this.state = 'recording'; }
    stop() {
      this.state = 'inactive';
      queueMicrotask(() => {
        this.ondataavailable?.({ data: new Blob(['mock encoded audio']) });
        this.onstop?.();
      });
    }
  }
  class AudioContext {
    async decodeAudioData() {
      decoding = true;
      if (options.decode) return options.decode.promise;
      return { length: 4800, numberOfChannels: 1, sampleRate: 48000,
        getChannelData: () => new Float32Array(4800).fill(0.25) };
    }
    async close() { closed++; }
  }
  const imports = {
    react: { useRef: (value) => ({ current: value }), useEffect: (effect) => { unmount = effect(); } },
    './pcmRecording': { pcmWav },
    'expo-audio': {
      useAudioStream(config) { streamOptions.push(config); return { stream }; },
      async requestRecordingPermissionsAsync() {
        permissionCalls++;
        return options.permission ? options.permission.promise : { granted: !options.denied };
      },
      async setAudioModeAsync(mode) { modes.push(mode); },
    },
    'expo-file-system': { File, Paths: { cache: 'file:///cache' } },
  };
  const globals = {
    setTimeout(callback, delay) { assert.equal(delay, 30000); timers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    queueMicrotask,
    isSecureContext: true,
    navigator: { mediaDevices: { async getUserMedia() {
      permissionCalls++;
      if (options.denied) throw new Error('permission-denied');
      return options.permission ? options.permission.promise : media;
    } } },
    MediaRecorder, AudioContext,
    URL: {
      createObjectURL(blob) { const uri = `blob:${++sequence}`; urls.set(uri, blob); return uri; },
      revokeObjectURL(uri) { revoked.push(uri); urls.delete(uri); },
    },
  };
  const path = `src/lessons/spanish/useSpeakingRecording${platform === 'web' ? '.web' : ''}.ts`;
  const hook = load(path, imports, globals).useSpeakingRecording();
  return { hook, unmount: () => unmount(), files, deleted, revoked, urls, modes, streamOptions, fileOptions,
    media, timers, recorders, counts: () => ({ permissionCalls, starts, stops, closed, decoding }) };
}

for (const platform of ['native', 'web']) {
  test(`${platform}: mount is passive; permission denial does not start capture or leave resources`, async () => {
    const h = mount(platform, { denied: true });
    assert.equal(h.counts().permissionCalls, 0);
    assert.equal(h.counts().starts, 0);
    await assert.rejects(h.hook.start(), /permission-denied/);
    assert.equal(h.counts().starts, 0);
    assert.equal(h.files.size, 0);
    assert.equal(h.urls.size, 0);
    assert.equal(h.timers.size, 0);
  });

  test(`${platform}: start/stop produces one cached canonical WAV, retained until explicit release`, async () => {
    const h = mount(platform);
    await h.hook.start();
    assert.equal(h.counts().starts, 1);
    await assert.rejects(h.hook.start(), /recording-failed/);
    const audio = await h.hook.stop();
    assert.equal(audio.sampleRateHz, 16000);
    assert.equal(audio.channels, 1);
    assert.equal(audio.bitsPerSample, 16);
    assert.equal(h.timers.size, 0);
    const bytes = platform === 'native' ? h.files.get(audio.uri)
      : new Uint8Array(await h.urls.get(audio.uri).arrayBuffer());
    assert.equal(new DataView(bytes.buffer).getUint32(24, true), 16000);
    if (platform === 'native') {
      assert.equal(JSON.stringify(h.streamOptions[0]), JSON.stringify({ sampleRate: 16000, channels: 1, encoding: 'int16' }));
      assert.equal(JSON.stringify(h.fileOptions[0]), JSON.stringify({ directory: 'cache', format: 'wav' }));
      assert.ok(h.deleted.includes('file:///raw.wav'));
    } else assert.equal(h.counts().closed, 1);
    await h.hook.release();
    assert.equal(h.files.size, 0);
    assert.equal(h.urls.size, 0);
    await h.hook.release(); // Idempotent cleanup.
  });

  for (const action of ['cancel', 'unmount', 'cutoff']) {
    test(`${platform}: ${action} releases microphone, timer and temporary audio`, async () => {
      const h = mount(platform);
      await h.hook.start();
      const previousStops = h.counts().stops;
      if (action === 'cancel') await h.hook.cancel();
      if (action === 'unmount') h.unmount();
      if (action === 'cutoff') [...h.timers.values()][0]();
      await Promise.resolve();
      assert.ok(h.counts().stops > previousStops);
      assert.equal(h.files.size, 0);
      assert.equal(h.urls.size, 0);
      assert.equal(h.timers.size, 0);
      await assert.rejects(h.hook.stop(), /recording-failed/);
    });
  }

  test(`${platform}: leaving while permission is pending cannot start recording later`, async () => {
    const permission = deferred();
    const h = mount(platform, { permission });
    const pending = h.hook.start();
    await Promise.resolve(); await Promise.resolve();
    h.unmount();
    permission.resolve(platform === 'native' ? { granted: true } : h.media);
    await pending;
    assert.equal(h.counts().starts, 0);
    assert.equal(h.files.size, 0);
    assert.equal(h.timers.size, 0);
  });

  test(`${platform}: immediate cancel during start cannot acquire the microphone later`, async () => {
    const h = mount(platform);
    const pending = h.hook.start();
    await h.hook.cancel();
    await pending;
    assert.equal(h.counts().starts, 0);
    assert.equal(h.files.size, 0);
    assert.equal(h.urls.size, 0);
  });

  test(`${platform}: retry/replacement deletes the previous cached attempt`, async () => {
    const h = mount(platform);
    await h.hook.start();
    const audio = await h.hook.stop();
    await h.hook.start();
    assert.equal(h.files.has(audio.uri), false);
    assert.equal(h.urls.has(audio.uri), false);
    await h.hook.cancel();
    assert.equal(h.files.size, 0);
  });

  test(`${platform}: leaving after stop deletes cached audio`, async () => {
    const h = mount(platform);
    await h.hook.start(); await h.hook.stop();
    h.unmount();
    await Promise.resolve();
    assert.equal(h.files.size, 0);
    assert.equal(h.urls.size, 0);
  });
}

test('native: failed file write removes raw and canonical files and restores audio mode', async () => {
  const h = mount('native', { writeFailure: true });
  await h.hook.start();
  await assert.rejects(h.hook.stop(), /write-failed/);
  assert.equal(h.files.size, 0);
  assert.equal(h.modes.at(-1).allowsRecording, false);
});

test('web: leaving during decode ignores the late result and closes the audio context', async () => {
  const decode = deferred();
  const h = mount('web', { decode });
  await h.hook.start();
  const pending = h.hook.stop();
  while (!h.counts().decoding) await new Promise((r) => setImmediate(r));
  h.unmount();
  decode.resolve({ length: 1600, sampleRate: 16000, numberOfChannels: 1,
    getChannelData: () => new Float32Array(1600) });
  await assert.rejects(pending, /cancelled/);
  assert.equal(h.urls.size, 0);
  assert.equal(h.counts().closed, 1);
});
