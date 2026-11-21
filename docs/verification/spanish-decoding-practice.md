# Spanish Chapter 1 decoding practice

Implemented at the first approved practice position, after the existing spelling/stress explanations. Stress and speaking placeholders, catalog registration, and shared rendering are unchanged. PLAN.md is intentionally unchanged.

## Audio prerequisite remains blocked

The lesson mounts `LetterSoundPractice` without a model provider, so it displays the required unavailable message and no answer/completion controls. This preserves the decision in `../curricula/spanish/lessons/01-pronunciation-models.md`: no final clips have been generated, listened to, or device-tested. **The task's live playable completion criterion is not yet satisfied.**

The lesson-local `DecodingModels` boundary is tested with mock playback. It may only be supplied after all four lesson models have passed review/playback checks and have been presented before practice. It is not a pronunciation implementation or evidence that audio has been reviewed. Future integration must supply actual model playback, preceding model presentation, attribution and player lifecycle cleanup; it must not simply flip the gate flag.

## Automated coverage

`tests/letterSoundPractice.test.cjs` exercises the component's rendered controls using an in-memory React hook/native-leaf harness (not a native renderer):

- Missing/unreviewed provider gates answers and completion.
- All three modeled words, supplied syllable groups and taught choices.
- Both incorrect choices per word, repeated errors, explanations and model replay.
- Selection replacement, locked checked choices, retries without progress loss.
- Correct checks, explicit advancement, local completion and restart.
- Playback failure preserves selection and blocks checking until successful retry.

Catalog tests assert the decoding component's approved position and absent provider, with the other two placeholders unchanged. The component uses no storage, microphone, service or nested scroll view.

## Verification limits

Re-review checks:

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `node --test tests/*.test.cjs` — 85 passed. The playable decoding tests use a mock provider, not the lesson's actual provider; these passing tests do **not** resolve the integration finding.
- `python3 -m unittest discover -s tests -p 'test_*.py'` — failed during discovery with six import errors: `ModuleNotFoundError: No module named 'run_harness'`. This external harness module is absent from the checkout.
- `git diff --check` — passed.

No native simulator/device, live audio, screen reader, keyboard, large-text or visual layout verification has been performed. Android live regions, selection/disabled accessibility states and 48-point minimum controls are present, but this is not a claim of verified assistive-technology focus behavior.

## Unresolved review finding

Inspection confirmed that `assets/` contains only images/fonts and `materials/` contains no pronunciation recordings. The prerequisite record still marks all four final clips missing and listening review pending. Wiring a mock/no-op player or declaring an unreviewed source reviewed would bypass the approved prerequisite rather than repair the mobile flow. No such bypass was added. The requested playable-flow integration test is not implemented because there is no real approved provider to integrate.

To resume: supply approved final recordings for `hola`, `casa`, `niño`, and `está`, with the provenance/listening-review records required by `../curricula/spanish/lessons/01-pronunciation-models.md`. Then implement bundled playback, present the models before practice, pass the real provider to the activity, and test the actual lesson flow through corrective feedback, retry, and completion. Task 3 remains incomplete; PLAN.md is unchanged.
