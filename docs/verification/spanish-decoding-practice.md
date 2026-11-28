# Spanish Chapter 1 decoding and stress practices

Status: **PLAN tasks 3 and 4 complete.** Both activities are integrated in their approved order after the explanations and all four pronunciation models. The shared lesson route and renderer are unchanged. Speaking remains an unavailable placeholder; no other lesson gained active practice.

## Letter/sound decoding

`src/lessons/spanish/LetterSoundPractice.tsx` covers `hola` / `ho-la`, `casa` / `ca-sa`, and `niño` / `ni-ño` with only the approved `h`, `c` before `a`, and `ñ` cues. It has explicit checking, corrective feedback, retry, progress, completion, and local restart. It uses no microphone, persistence, or nested scroll view.

- `tests/letterSoundPractice.test.cjs` covers both incorrect cues for every word, correct answers, answer locking/retry, progress/completion/restart, gating, and playback failure/retry through an injected model boundary.
- `tests/audioBackedLetterSoundPractice.test.cjs` covers all-four-clip readiness, bundled-player mapping, replay-from-start, listener cleanup, and unavailable gating with mocked Expo Audio players.

## Word stress

`src/lessons/spanish/StressPractice.tsx` asks for both the strongest syllable and written-accent status for `casa`, `niño`, and `está`. It follows the approved answer explanations; it identifies the tilde in `ñ` as part of the letter, not a written stress accent, and does not introduce `día`, `qué`, or generalized exceptions. Wrong submissions name which answer group needs correction; retry clears both selections without losing earlier progress.

- `tests/stressPractice.test.cjs` covers all four stress/accent answer pairs per word (three incorrect combinations and one correct), corrective feedback followed by a successful retry, explicit advancement/completion/restart, missing/unreviewed audio gating, and failed playback/retry.
- `tests/audioBackedStressPractice.test.cjs` covers the all-four-clip prerequisite, mapping of each practice word to the correct bundled clip, replay-from-start, listener cleanup, and unavailable gating using mocked Expo Audio players.
- `tests/curriculumCatalog.test.cjs` checks both active practice positions, preserves the speaking placeholder and English preview behavior, and checks updated learner-facing list copy.

## Audio and verification limits

The provider requires all four owner-approved clips. Web playback was verified previously by the project owner (browser/version not recorded). iOS/Android playback is **unverified** and was explicitly waived for this release; this waiver is not device evidence. Tests exercise activity logic and mocked playback, not real audio, a native renderer, or device accessibility.

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `node --test tests/*.test.cjs` — 110 passed.
- `python3 tests/test_audio_generation.py` — 8 passed (audio-tool tests only).
- `python3 -m unittest discover -s tests -p 'test_*.py'` — fails during discovery for six unrelated harness test imports because `run_harness` is absent from this checkout (`ModuleNotFoundError`).
- `git diff --check` — passed.

No native simulator/device, live screen reader, keyboard, large-text, or visual lesson walkthrough was performed. Controls use 48-point minimum heights and textual selected/disabled/feedback states, but this does not establish assistive-technology usability. Broader interaction/device checks remain in PLAN task 7.
