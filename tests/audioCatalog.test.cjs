const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const raw = fs.readFileSync(path.join(root, 'tools/audio/pronunciations.json'), 'utf8');
const catalog = JSON.parse(raw);
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

// These are intentional curriculum requests, not words extracted from prose.
const planned = {
  'es-ch01-hola-isolated-v1': 'hola',
  'es-ch01-casa-isolated-v1': 'casa',
  'es-ch01-nino-isolated-v1': 'niño',
  'es-ch01-esta-isolated-v1': 'está',
};

test('catalog covers the four planned isolated models with stable IDs and exact Unicode', () => {
  assert.equal(catalog.schemaVersion, 1);
  assert.equal(catalog.clips.length, 4);
  // Identity is by ID, deliberately not by spelling: future contexts may repeat text.
  assert.equal(new Set(catalog.clips.map((clip) => clip.id)).size, 4);
  assert.deepEqual(Object.fromEntries(catalog.clips.map(({ id, text }) => [id, text])), planned);
  assert.ok(raw.includes('niño'));
  assert.ok(raw.includes('está'));
  assert.match(catalog.identityPolicy, /same spelling may have separate IDs/);
  for (const clip of catalog.clips) {
    assert.equal(clip.text, clip.text.normalize('NFC'));
    assert.equal(clip.language, 'es');
    assert.equal(clip.locale, 'es');
    assert.match(clip.variety, /regional variety not specified/);
    assert.equal(clip.context.lessonId, 'spanish-sounds-and-spelling');
    assert.equal(clip.context.utteranceType, 'isolated_word');
    assert.ok(clip.context.intent.length > 0);
    assert.ok(clip.context.uses.includes('speaking-practice'));
  }
});

test('each entry carries pinned provenance, documented settings, and exact approved WAV identity', () => {
  for (const clip of catalog.clips) {
    const source = read(clip.provenance.record);
    const curriculum = read(clip.provenance.curriculum);
    assert.ok(curriculum.includes(`*${clip.text}*`));
    assert.match(clip.model.codeRevision, /^[a-f0-9]{40}$/);
    assert.match(clip.model.revision, /^[a-f0-9]{40}$/);
    assert.ok(source.includes(clip.model.codeRevision));
    assert.ok(source.includes(clip.model.revision));
    assert.equal(clip.model.engine, 'MeloTTS');
    assert.equal(clip.model.packageVersion, '0.1.2');
    assert.equal(clip.voice.revision, clip.model.revision);
    assert.equal(clip.voice.speakerKey, 'ES');
    assert.equal(clip.voice.speakerId, 0);
    assert.equal(clip.settings.language, 'ES');
    assert.equal(clip.settings.device, 'cpu');
    assert.equal(clip.settings.speed, 1);
    assert.equal(clip.settings.inputType, 'plain_text');
    assert.equal(clip.settings.randomSeed, null);
    assert.equal(clip.settings.synthesisOverrides, null);
    assert.equal(clip.settings.postprocessing.removeBuiltInFinalSegmentPadMs, 50);
    assert.equal(clip.settings.postprocessing.appendSilenceMs, 300);
    assert.equal(clip.settings.postprocessing.appendSilenceSamples, 13230);
    assert.equal(clip.settings.postprocessing.trimSpeech, false);
    assert.equal(clip.settings.postprocessing.normalizeAudio, false);
    assert.equal(clip.settings.postprocessing.alterText, false);
    assert.deepEqual(clip.outputFormat, {
      container: 'wav', codec: 'pcm_s16le', sampleRateHz: 44100, channels: 1, bitDepth: 16,
    });
    assert.match(clip.provenance.sha256, /^[a-f0-9]{64}$/);
    const filename = path.basename(clip.provenance.candidatePath);
    assert.equal(filename, `ES_${clip.text}.wav`);
    assert.ok(source.includes(`| \`${clip.text}\` | \`${filename}\` | \`${clip.provenance.sha256}\` |`));
    assert.equal(clip.provenance.sourceType, 'generated_tts_not_fsi_audio');
    assert.equal(clip.provenance.review.reviewer, 'project owner');
    assert.equal(clip.provenance.review.date, '2026-11-28');
    assert.equal(clip.provenance.review.verdict, 'approved');
    assert.equal(clip.provenance.license.engineDeclaration, 'MIT');
    assert.equal(clip.provenance.license.modelDeclaration, 'MIT');
    assert.ok(clip.provenance.license.distributionDecision.length > 0);
  }
});

test('bundled WAVs exactly preserve approved bytes and manifest provenance', () => {
  const manifest = JSON.parse(read('assets/audio/manifest.json'));
  const runtimeCatalog = read('src/audio/pronunciationCatalog.ts');
  assert.equal(manifest.schemaVersion, 1);
  assert.deepEqual(manifest.platformPlayback, {
    web: { status: 'verified_by_project_owner', date: '2026-11-28', browser: 'not specified by reviewer' },
    ios: { status: 'unverified_waived_by_project_owner', date: '2026-11-28', note: 'Project owner waived iOS/Android playback verification for this release; this is not device test evidence.' },
    android: { status: 'unverified_waived_by_project_owner', date: '2026-11-28', note: 'Project owner waived iOS/Android playback verification for this release; this is not device test evidence.' },
  });
  assert.equal(manifest.clips.length, catalog.clips.length);
  for (const clip of catalog.clips) {
    assert.equal(clip.status, 'approved_bundled_wav');
    assert.equal(clip.delivery.status, 'bundled_approved');
    assert.equal(clip.delivery.finalEncodedReview, 'approved_exact_source_file');
    assert.equal(clip.delivery.platformPlayback.web.status, 'verified_by_project_owner');
    assert.equal(clip.delivery.platformPlayback.ios.status, 'unverified_waived_by_project_owner');
    assert.equal(clip.delivery.platformPlayback.android.status, 'unverified_waived_by_project_owner');
    const entry = manifest.clips.find(({ id }) => id === clip.id);
    assert.ok(entry);
    assert.equal(entry.text, clip.text);
    assert.equal(entry.status, 'approved');
    assert.equal(entry.assetPath, clip.delivery.assetPath);
    assert.equal(entry.sha256, clip.provenance.sha256);
    assert.equal(entry.review.reviewer, 'project owner');
    assert.equal(entry.review.verdict, 'approved');
    assert.ok(runtimeCatalog.includes(`require('../../${entry.assetPath}')`), `static Metro import missing for ${entry.id}`);
    const bytes = fs.readFileSync(path.join(root, entry.assetPath));
    const crypto = require('node:crypto');
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), entry.sha256);
  }
});
