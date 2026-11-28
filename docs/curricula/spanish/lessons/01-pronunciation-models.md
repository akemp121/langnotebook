# Chapter 1 pronunciation-model status

Status: **the audio prerequisite is resolved for this release (2026-11-28).** The project owner listened to and approved the exact MeloTTS Spanish `ES` WAV files shipped in `assets/audio/es/`. Their IDs, hashes, model/settings, license notes, playback verification, and native-platform waiver are recorded in [`assets/audio/manifest.json`](../../../../assets/audio/manifest.json), [`docs/audio/README.md`](../../../../docs/audio/README.md), and [`AUDIO_PLAN.md`](../../../../AUDIO_PLAN.md).

## Approved models

| Exact text | Clip ID | Runtime asset |
| --- | --- | --- |
| `hola` | `es-ch01-hola-isolated-v1` | `assets/audio/es/es-ch01-hola-isolated-v1.wav` |
| `casa` | `es-ch01-casa-isolated-v1` | `assets/audio/es/es-ch01-casa-isolated-v1.wav` |
| `niño` | `es-ch01-nino-isolated-v1` | `assets/audio/es/es-ch01-nino-isolated-v1.wav` |
| `está` | `es-ch01-esta-isolated-v1` | `assets/audio/es/es-ch01-esta-isolated-v1.wav` |

These are generated Spanish audio, **not FSI recordings**. The owner-approved exact files are bundled unchanged; regeneration, conversion, or editing would require a new review. Do not imply MeloTTS or FSI authored or endorsed the lesson.

## Playback and current practice state

`src/audio/pronunciationCatalog.ts` statically maps the reviewed files to `expo-audio`. The lesson presents replayable learner-initiated models before the practice position. `AudioBackedLetterSoundPractice` fails closed unless every required clip is approved and bundled. The project's release policy requires verified web playback; the project owner waived iOS/Android playback verification. Accordingly, web playback was verified by the owner on 2026-11-28 (browser/version not supplied), while native playback is **unverified**, not claimed as tested. That waiver is recorded in the asset manifest and `AUDIO_PLAN.md`.

Letter/sound decoding is now active behind that readiness gate. Word-stress and speaking activities remain unimplemented and are still unavailable placeholders. Any later activity must keep the all-four-model prerequisite, use these reviewed assets, and preserve the distinction between playback and speech recognition. Recognition is not part of this audio decision.

## Provenance and rights

The clips were generated with MeloTTS package 0.1.2, Spanish model revision `dbb5496df39d11a66c1d5f5a9ca357c3c9fb95fb`, code revision `209145371cff8fc3bd60d7be902ea69cbdb7965a`, `language="ES"`, speaker key `ES` / ID 0, CPU, and speed 1.0. Each file has 300 ms of trailing silence. Exact per-file hashes and listening-review scope are in the manifest and audio record. Upstream engine/model license declarations and distribution limits are documented in `docs/audio/README.md`; the app ships approved audio files only, not model weights or the generation environment. Generated audio is not asserted to be public domain.

The FSI student text is an explanatory source only and supplied no audio. Keep source details and answer keys out of learner-facing copy. No learner-facing audio attribution is required by the recorded license review; provenance remains in the project records.

## Verification limitations

Automated tests check manifest-to-file hashes, approval/readiness gating, lesson wiring, playback error/retry behavior, and decoding feedback through an injected model boundary. The decoding tests and mocked Expo player tests are not device evidence. Only owner-reported web playback is verified. iOS/Android playback and assistive-technology/device walkthroughs remain unverified under the explicitly documented release waiver; see [PLAN.md](../../../../PLAN.md) for the remaining lesson work.
