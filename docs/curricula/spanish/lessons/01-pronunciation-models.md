# Chapter 1 pronunciation-model dependency

## Decision and current gate (2026-11-21)

**Blocked: no reviewed, playable models are shipped.** All three practices remain static text, without answers, recording, or completion. Each reports: “Practice is not available yet. Reviewed pronunciation models are needed first.” This includes speaking; text syllables are not substitute audio. The FSI student texts supply explanation evidence only, not audio.

Source documentation was reviewed for suitability; **no actual clip was generated or listened to**. No Google Cloud project/credentials were provided for this work. This report does not certify any pronunciation or platform playback. The permitted gated outcome of task 2 is used rather than fabricating audio or claiming a documentation review is a listening review.

## Candidate source and provenance

Choose **Google Cloud Text-to-Speech, Spanish (Spain), `es-ES-Standard-F`**, subject to review of the final output. The current supported-voices table lists this Standard female voice. Use the same voice for all four isolated words, preserving Unicode accents. Spain Spanish is a model choice, not the only valid regional pronunciation.

Generate fixed MP3 assets ahead of publication using the project's authorized Cloud account; do not call the cloud service from the mobile client, expose credentials, copy website demo recordings, or rely on a device's unspecified TTS voice. Start with plain text, normal rate/pitch, and one word per file; preserve exact request settings alongside the generated files. A voice name alone does not freeze synthesis output, so retain and review the actual distributed bytes.

| Exact input | Teaching checks for a Spanish-proficient reviewer | Final asset / listening review / playback |
| --- | --- | --- |
| `hola` | `ho-la`; silent h; first-syllable stress; clear vowels | Missing / pending / not tested |
| `casa` | `ca-sa`; c before a has /k/ value; first-syllable stress | Missing / pending / not tested |
| `niño` | `ni-ño`; distinct palatal ñ, not n; first-syllable stress | Missing / pending / not tested |
| `está` | `es-tá`; final-syllable stress; accented input retained | Missing / pending / not tested |

For each final file, record: provider, voice and language, input text/SSML, encoding/rate/pitch and other request settings, generation date, filename, SHA-256, reviewer identity/date, listening verdict and issues, and device/browser playback results. Listen to the **final encoded asset**, checking correct word, stress, vowels, no truncation/noise, and suitability at normal speed. Reject/regenerate unclear output. Do not mark any row reviewed based on expected spelling or a mocked player.

## Rights and attribution review

Reviewed source documentation:

- [Cloud TTS basics](https://docs.cloud.google.com/text-to-speech/docs/basics): expressly permits generated audio in applications/media, subject to applicable law and Google Cloud terms.
- [Supported voices](https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types): identifies `es-ES-Standard-F`; does not certify these four outputs.
- [Google-hosted commercial-use discussion](https://discuss.google.dev/t/commercial-use/128101), answer dated 2023-08-25: states Text-to-Speech has no attribution requirement. This is supporting guidance, not a contractual amendment.
- [Cloud terms](https://cloud.google.com/terms/) and [service-specific terms](https://cloud.google.com/terms/service-terms): governing restrictions still apply. Educational audio playback is the intended use, not voice cloning, training a competing service, or offering unrestricted sublicensing of an audio library.

No mandatory Google credit was identified for generated TTS output in this review. Confirm the account's applicable agreement before distributing assets; do not describe the output as public domain or CC BY merely because the documentation page has a CC BY footer. The old `/text-to-speech/docs/faq` URL returned 404; use the current basics page above. Retain the generation-time terms/provenance record.

When assets ship, add a voluntary learner-visible credit near the models: **“Pronunciation audio generated with Google Cloud Text-to-Speech (Spanish, Spain).”** Keep voice/settings/review metadata in this record. Never label these recordings “FSI audio” or imply FSI or Google reviewed/endorsed the lesson.

## Playback decision (not yet implemented)

The installed Expo major is **58**. Reviewed the [SDK 58 index](https://docs.expo.dev/versions/v58.0.0/) and [SDK 58 expo-audio documentation](https://docs.expo.dev/versions/v58.0.0/sdk/audio/). Use **bundled MP3 assets with `expo-audio`** for iOS, Android, and web, installed via `npx expo install expo-audio` when reviewed files are ready. No dependency or native configuration is added while files are missing.

Bundling avoids network/service availability during lessons and keeps all platforms on identical reviewed audio, unlike runtime device TTS. Use explicit learner-initiated playback, no autoplay; replay must seek to the beginning. Manage/release the player on unmount and handle load/playback errors honestly. Expose accessible per-word play/retry labels and loading/disabled states. No microphone permission is needed for model playback; do not enable recording/background audio just to play examples.

Before removing the gate:

1. Generate, license-check, and approve all four final files with the metadata above.
2. Present all models with the existing explanations **before any activity**, following the [acceptance contract](01-activity-acceptance.md). Add the non-FSI provenance credit.
3. Verify audible full playback and replay on iOS, Android, and web, including load failures, navigation cleanup, and assistive-technology controls. Automated mocks alone do not establish this.
4. Keep all activities unavailable if any model is missing/unreviewed or cannot load. Speaking must additionally require successful current-word playback before recording; recognition availability is a separate future dependency.

Generation, listening review, asset integration, and physical-device/browser audio verification remain outstanding. Do not replace this gate with text-only practice, unreviewed runtime TTS, or invented audio.
