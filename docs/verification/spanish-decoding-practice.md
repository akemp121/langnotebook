# Spanish Chapter 1 decoding practice

Status: **PLAN task 3 complete.** The letter/sound activity is integrated at the approved first practice position after the explanations and all four pronunciation models. The shared lesson route and renderer are unchanged. Stress and speaking remain unavailable placeholders; no other lesson gained active practice.

## Behavior and coverage

`src/lessons/spanish/LetterSoundPractice.tsx` provides the `hola` / `ho-la`, `casa` / `ca-sa`, and `niño` / `ni-ño` prompts, the three taught cues, explicit checking, corrective feedback, retry, progress, completion, and local restart. It uses no microphone, persistence, or nested scroll view. All four approved clips must pass the readiness gate; the activity replays the relevant bundled model and blocks checking after a playback error until replay succeeds.

- `tests/letterSoundPractice.test.cjs` covers both incorrect cues for every word, correct answers, answer locking/retry, progress/completion/restart, gating, and playback failure/retry using an injected model boundary.
- `tests/audioBackedLetterSoundPractice.test.cjs` covers the provider's all-four-clip readiness requirement, the exact bundled player mapping for each decoding word, replay-from-start, listener cleanup after completion, and unavailable gating using mocked Expo Audio players.
- `tests/pronunciationExamples.test.cjs` and `tests/curriculumCatalog.test.cjs` assert that letter/sound models follow their explanation, stress models follow the stress/written-accent explanations, all four targets are modeled before practice, and activity order plus preview behavior are preserved.

These tests exercise activity logic and wiring, not a native renderer or real audio player. A prior owner verification confirms web audio playback (browser/version not recorded). iOS/Android playback is unverified and was explicitly waived by the project owner for this release; see `AUDIO_PLAN.md` and `assets/audio/manifest.json`.

## Verification run

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `node --test tests/*.test.cjs` — 93 passed.
- `python3 tests/test_audio_generation.py` — 8 passed.
- `python3 -m unittest discover -s tests -p 'test_*.py'` — still fails during discovery for six unrelated harness test imports because `run_harness` is absent from this checkout (`ModuleNotFoundError`). This task does not alter that dependency.
- `git diff --check` — passed.

No native simulator/device, live screen reader, keyboard, large-text, or visual lesson walkthrough was performed in this verification. Existing controls have 48-point minimum heights and textual selected/disabled/feedback states, but those implementation details are not a claim of assistive-technology validation. These remaining interaction/device checks belong to PLAN task 7.
