# Chapter 1 activity behavior and acceptance cases

Status: implementation contract for PLAN task 1. Letter/sound activity A and stress activity B are implemented; speaking C remains unimplemented. Mocked tests cover A/B and their bundled playback wiring; native playback and device/accessibility walkthroughs are not verified.

Authority: [approved lesson](01-spanish-sounds-and-spelling.md), especially “Notebook sequence” and “Activity specifications.” This document translates that approval into testable interactions; it does not replace the approved explanations. The audio prerequisite is resolved with the bundled, owner-approved clips documented in [pronunciation-model status](01-pronunciation-models.md). Answer tables and case IDs here are author/test material, not additional learner-facing content.

## Shared learner flow and boundaries

1. Retain the existing Chapter 1 lesson ID, explanations, and shared lesson route. Show letter/sound explanations and reviewed models for `hola`, `casa`, `niño`, then stress explanation/models for `casa`, `niño`, `está`, before **any** practice. Keep the written-accent explanation before practice too.
2. Place the activities in order: letter/sound → stress → speaking, at the existing three placeholder positions after the explanations/models. They remain in the continuous lesson scroll, not separate routes or nested scrolling panels. Activities do not lock access to later lesson content or require completion of the previous activity.
3. Use only these words, preserving `ñ` and `á`. Display Spanish spelling separately from syllable and stress cues; uppercase stress cues are not alternative spellings. Reading aloud in decoding/stress is invited, not microphone-checked.
4. Every practice depends on reviewed, playable pronunciation models for **all four** words. If that prerequisite is unavailable, show “Practice is not available yet. Reviewed pronunciation models are needed first.” and do not enable answers, recording, or completion. Do not treat text syllables as audio. FSI text is not an audio source. The four owner-approved MeloTTS clips are now bundled; web playback is verified and native verification was waived for this release. Decoding A and stress B are enabled behind the readiness gate; speaking C remains unavailable until implemented.
5. A transient playback failure retains the current item, answers, and progress. Show “The model could not play. Try again.” with “Retry model” and block checking/recording until that item's model plays successfully. Previously completed items remain complete; no fallback invented model or automatic answer success. Initial practice starts only once the preceding reviewed models have been presented; each item also offers replay.
6. Keep state only in the mounted lesson session. Re-renders, replay, and retries do not reset progress. Leaving/unmounting and reopening starts fresh. No storage, backend progress, saved audio/transcripts, cross-device continuity, scores, streaks, or lesson-completion badge. No automatic advance on an answer or a timer.
7. Each activity shows its heading, current word, explicit item count, and completed count. Completion is local to that activity; finishing one does not mark the lesson or other activities complete. At completion show a summary and “Practice again”; that action resets only this activity to its first item with empty answers/feedback and zero completion. Announce the reset. No time limit or attempt limit.

## A. Letter and sound practice

### Items, in fixed order

Prompt template: **“Which clue helps you read {word}? Choose one clue, then read the word aloud.”** Show the word and its syllable grouping. Offer the same three choices in the order below on every item (single selection; no drag/drop or typing):

1. “h has no sound in standard Spanish.”
2. “c before a has a k-like sound.”
3. “ñ is a distinct letter with its own sound.”

| Item | Word / grouping | Correct choice | Explanation shown after checking (correct or incorrect) |
| --- | --- | --- | --- |
| 1 | `hola` / `ho-la` | 1 | “In hola, h has no sound in standard Spanish. Read ho-la after the model.” |
| 2 | `casa` / `ca-sa` | 2 | “In casa, c before a has a k-like sound. Read ca-sa after the model.” |
| 3 | `niño` / `ni-ño` | 3 | “In niño, ñ is a distinct letter with its own sound. Read ni-ño after the model.” |

The k-like cue represents the approved /k/ value, not a rule for c before other vowels. Syllable groups are supplied, not another unanswered quiz.

### Response, retry, and completion

- Initially no choice is selected. “Check answer” is disabled until one is selected and the model is available. Selecting another replaces the selection without checking it.
- Checking a correct choice shows “Correct.” and the table's explanation, marks this item complete once, and offers “Next word” (items 1–2) or “Finish letter and sound practice” (item 3). Keep the checked choice visible and locked until advancing. Replay remains available.
- Checking either other choice shows “Not quite. Listen to the model and try this word again.” plus the correct explanation and a playable model. Do not advance or increment completion. Lock the checked choice until “Try again” clears selection and feedback on **this** item. The learner then chooses and checks again; revealing the answer does not count as a successful retry.
- On item 3, finishing replaces the item form with “Letter and sound practice complete — 3 of 3 words.” and “Practice again”. No microphone request is made.
- During practice show “Word {i} of 3 · {n} of 3 complete”, where n increments only on a correct check, never on replay, incorrect check, or repeated button activation.

### Acceptance cases

- **A1:** Each item renders the exact prompt substitution, grouping, three choices, and explanation from the table, in order. Check is initially disabled.
- **A2:** For each of the three items, its correct choice produces the correct state, increments completion once, and advances only on the explicit next/finish action.
- **A3:** For each item, test **both** incorrect choices: correction includes the right cue and model, progress is unchanged, next/finish is absent, and retry clears only the affected answer. A subsequent correct answer succeeds. Repeated errors have the same behavior with no penalty.
- **A4:** Replay neither selects nor checks an answer. After three correct checks, finish shows the completion summary; restarting resets only A. The supplied groupings remain visible on feedback/retry.

## B. Word stress practice

Prompt template: **“Which part is strongest in {word}? Does the spelling have a written accent? Choose both, then read the word aloud.”**

Show two single-choice groups: “Strongest part” (the two syllables in word order) and “Written accent” (“No written accent”, “Written accent on á”). Only `está` uses `tá`; never substitute `ta`. Using the same accent choices keeps the accent location explicit and avoids free-text ambiguity.

| Item | Word / grouping | Strongest-part choices | Correct pair | Explanation shown after checking (correct or incorrect) |
| --- | --- | --- | --- | --- |
| 1 | `casa` / `ca-sa` | `ca`, `sa` | `ca`; No written accent | “CA-sa: casa ends in a vowel and has no written accent. The part before the last one is strongest, following our first guide.” |
| 2 | `niño` / `ni-ño` | `ni`, `ño` | `ni`; No written accent | “NI-ño: niño ends in a vowel and has no written accent. The part before the last one is strongest, following our first guide. The mark in ñ belongs to that letter; it is not a written stress accent.” |
| 3 | `está` / `es-tá` | `es`, `tá` | `tá`; Written accent on á | “es-TÁ: the last part is strongest. The written accent on á marks that stress instead of the usual stress before the last part for a word ending in a vowel.” |

- Both groups start empty. “Check answer” requires a selection in **both** groups and an available model. Learners may change either before checking. Only the exact correct pair passes; no partial completion.
- Correct check: “Correct.” plus the full explanation and available model; lock answers, increment this item once, offer “Next word” or “Finish word stress practice”.
- If either or both selections are wrong: “Not quite. Listen to the model and try this word again.” plus the full correct explanation and model. Identify the incorrect group(s) in text: “Try the strongest part again.” and/or “Try the written accent choice again.” Keep submitted answers visible but locked. “Try again” clears **both** groups and feedback on this item, not prior progress. No next/finish before a correct pair.
- Show “Word {i} of 3 · {n} of 3 complete”. Finishing after the third correct pair shows “Word stress practice complete — 3 of 3 words.” with “Practice again”. Reading aloud here is not recorded or graded.

### Acceptance cases

- **B1:** For every row, verify the word, both syllables (including accents), prompt, initially empty groups, disabled check, and exact correct pair/explanation.
- **B2:** For each word test all four combinations of its two binary choices: one passes; the other three produce the appropriate group-specific correction, full answer explanation, model, and retry without incrementing completion.
- **B3:** Selecting only one group cannot submit. On retry both groups clear; fixing only one previously wrong answer does not bypass the other required group. Repeated retries preserve prior words' completion.
- **B4:** Correct checks require explicit next/finish, produce a 3-of-3 completion state, and restart resets only B. No explanation says every vowel-ending word follows this default, or treats ñ as a written stress accent.

## C. Speaking practice

Introductory prompt: **“Say hola, casa, niño, and está after the model. Choose one to repeat.”** Supporting copy: “The transcript is what the service heard, not a pronunciation grade. Feedback is a best-effort coaching suggestion, not a definitive assessment. You can edit what it heard.”

### Guided pass and chosen repeat

1. Visit `hola`, `casa`, `niño`, `está` in that order. Show `ho-la`, `ca-sa`, `ni-ño`, `es-tá` respectively, and a “Play model” control. Item prompt: “Listen to {word}, then say it in Spanish.” Successfully play the current model before enabling “Start speaking”. Replays are unlimited, and retries on that word do not require another full playback, although feedback invites it.
2. “Start speaking” requests microphone access only after learner action; it does not auto-start when scrolling or entering the activity. While active show “Listening…” and “Stop speaking” / “Cancel recording”. Stopping requests a result and shows “Processing…”; cancel discards the attempt without result or progress. Prevent simultaneous recordings, model playback during recording, and duplicate start/stop/check submissions. No invented fixed-duration countdown is required.
3. Once a result arrives, stop/release microphone capture. Show “What was heard” as an editable transcript, including an empty field if nothing usable was heard. Announce the recognition classification and provide as much concise, specific, audio-grounded coaching as the reviewer can support (for example, clarity, whole-word intelligibility, or syllable stress). If it cannot support a correction, state that feedback is uncertain rather than inventing one. Keep “Play model”, “Try again”, and “Continue practice” available. The transcript and coaching suggestion are fallible aids, not proof or a grade of pronunciation quality.
4. Editing the transcript does not silently turn the original recognition outcome into success. Invalidate the previous comparison, show “Transcript edited — check the text again.”, and offer “Check transcript” when trimmed text is nonempty. That check is explicitly text-only, as below. Empty edits cannot be checked. A learner may still continue after an uncertain/empty result.
5. “Try again” clears the current transcript/result/edit state and returns to ready on the same word. It does not change completed counts or keep attempt history. No limit or penalty. “Continue practice” counts this word as **practiced**, not correct, and advances. A recognized, mismatched, or uncertain result is eligible; permission/service failures and cancellation are not spoken-result states and do not count.
6. After continuing from all four, show “4 of 4 words practiced. Choose one word to repeat.” with single-choice options `hola`, `casa`, `niño`, `está` in that order and “Repeat selected word”, disabled until a choice is made. This required chosen repeat uses the same model → speak → editable result/retry flow. Do not substitute a fifth random word or require a particular recognition result.
7. After a result on the chosen repeat, “Finish speaking practice” replaces continue. It shows “Speaking practice complete — 4 words practiced and 1 word repeated. This is practice completion, not a pronunciation grade.” with “Practice again”. Completion is possible with uncertain/mismatched recognition; it is not a claim of correct speech. Restart clears all speaking progress and transcript state, not A/B.

During the guided pass show “Word {i} of 4 · {n} of 4 practiced”. During selection show “4 of 4 words practiced · Choose a repeat”; during the repeat show “Repeat: {word} · 4 of 4 words practiced”. Never show a correctness percentage.

### Speech review and editable-text contract

Task 5 must use the submitted audio for qualitative feedback; a transcript-only model or a text-only LLM cannot claim to evaluate pronunciation. Keep A (transcription/target recognition) separate from B (audio-grounded, qualitative coaching): A's recognized/mismatched states come from transcript comparison, not pronunciation quality, and B may be available or uncertain independently of A. For open responses, report a transcript without an exact-target match state. Tests inject both results rather than call a live service. The adapter must distinguish a usable final transcript, an explicitly uncertain result (including ambiguous/absent audio evidence), and operational failure. Do not treat ASR confidence as pronunciation quality or invent a universal confidence threshold; document and test the selected service's interpretation. Interim results are not final answers.

B should provide as much useful qualitative coaching as the selected evaluator can substantiate, such as word intelligibility, clarity, or syllable stress; suggestions must be concise and actionable. Do not return numeric grades, phoneme-level diagnosis, accent-likeness scores, or confident claims that a learner made a particular sound error. If evidence is insufficient, say so. The configured review request must support both a fixed target (this lesson) and, for future lessons only, an open-ended prompt plus lesson-supplied feedback criteria; do not require an exact reference sentence for open responses. This change does not activate speaking practice in other lessons.

For this lesson's isolated words, do not infer or label a regional variety from one short word. For longer future samples a possible variety may be mentioned only when the selected reviewer has enough evidence; phrase it tentatively and never mark a valid variety as incorrect.

For a usable final result or an explicit text check, compare the entire trimmed transcript after Unicode NFC normalization, case folding, collapsing whitespace, and removing leading/trailing punctuation. Preserve diacritics, ñ, and internal word boundaries: `¡HOLA!` matches `hola`, decomposed `está` matches `está`, but `ola`, `nino`, `esta`, `la casa`, and multiple target words do not match their single-word target. Uncertain recognition takes precedence over text similarity, even if its text happens to equal the target.

| Input/result | Feedback and available path |
| --- | --- |
| Usable final transcript comparison matches the fixed target | Show the transcript and cautious recognition copy such as “The service heard {word}.” Do not claim perfect pronunciation. Show audio-grounded coaching independently when available; offer replay, edit, retry, or continue/finish. |
| Usable final transcript comparison differs from the target | “The service heard ‘{transcript}’, which may not match {word}. Recognition can make mistakes; this does not mean you said it wrong.” Show audio-grounded coaching independently when available. Show the target/model; allow replay, edit, retry, or continue/finish. |
| Recognition is uncertain, empty/no speech, or has no usable transcript | “I couldn’t confidently understand this recording. That doesn’t mean you said it wrong.” Display tentative text without marking it correct/incorrect. Keep any independently supported audio coaching; if that review is uncertain too, do not invent a correction. Offer replay, edit, retry, or continue/finish. |
| Edited text checked and equals target | “Your edited text matches {word}. This text check does not change the audio review.” Keep original audio feedback separate; never relabel edited text as recognized speech. |
| Edited text checked and differs | “Your edited text does not match {word}.” Keep original audio feedback separate; this is a text comparison, not a new speech-quality assessment. |

Ordinary regional pronunciations that retain the word are valid attempts. Never penalize a regional variety. Do not make phoneme-level or numeric accent-quality claims; a service mismatch remains a **possible recognition mismatch**, not a regional pronunciation judgment. A detected variety is optional, tentative feedback only, and not appropriate for the short isolated Chapter 1 words.

### Operational states (not wrong answers)

- Permission denied: “Microphone access is needed to try speaking. You can still listen to the models.” Allow replay and an explicit “Try microphone again”; do not repeatedly request automatically or claim success. If access remains blocked, retain the explanation without a prompt loop.
- Recording/service/network failure: “Speaking recognition could not finish. Try again. You can still listen to the model.” Return to idle after releasing capture; no transcript invented and no practiced increment. Retry is explicit.
- Unsupported/unavailable recognition: “Speaking recognition is not available here. You can still listen and practice aloud.” Permit model replay; disable start, show no completion, and do not offer manual text entry as a simulated spoken attempt. The learner may leave or read subsequent content without completing speaking.
- Cancel or leave during recording/processing: release capture, discard pending audio/transcript, and ignore late results. Cancel returns to the current ready item with no new progress. Leaving/unmounting clears activity state.
- Privacy: do not persist audio, transcripts, or permission outcomes in app storage or logs/analytics; keep only current attempt text in memory and discard it on retry, advance, restart, or exit. Do not retain past attempts. Before a future external service is used, disclose any off-device processing and document its retention policy; do not promise that a third-party service retains nothing without verification.

### Acceptance cases

- **C1:** Exact intro, fixed four-word order, word/grouping, model-before-recording gate, and item/repeat progress appear. No microphone access on mount or replay. A failed model playback cannot start recording.
- **C2:** For each target, inject usable match, mismatch, uncertainty, and empty/no-speech outcomes with qualitative review feedback. Assert transcript/result/coaching stay distinct, feedback is audio-grounded and cautious, no numeric grade/phoneme diagnosis/dialect penalty appears, uncertainty is never marked wrong, and each result allows explicit continue.
- **C3:** Test normalization examples above, plus unchanged ñ/á and extra words. Editable text clears the prior comparison; blank check is disabled; matching/differing edits give only text-comparison feedback, not upgraded recognition claims.
- **C4:** Multiple retries leave the same word active, clear the previous attempt, and never increment progress. Continue increments once per guided word, clears the transcript, and never auto-advances twice from repeated activation.
- **C5:** Four explicit continues reach repeat selection, not completion. Test each of the four repeat choices; selection is required, playback precedes recording, retries stay on the chosen word, and a result plus explicit finish completes. Mismatched and uncertain paths can complete with the honest non-grade summary. Restart resets only C.
- **C6:** Inject permission denied, persistently blocked permission, service unavailable, network/recording error, cancel while listening, cancel while processing, and exit while processing. Assert messages, usable replay/retry where specified, microphone cleanup, no increment, no false completion, and ignored late results. Unsupported recognition is not a failure of the decoding/stress activities if their models work.
- **C7:** Assert no attempt history or storage/log writes and that audio/transcript references are cleared on the defined transitions. Supported-device permissions, real playback, service behavior, and regional-variant usability need later platform verification; mocks alone do not verify them.

## Accessibility contract and cross-cutting acceptance cases

These are rendered names/semantics to assert in future UI tests, not a requirement to change shared renderer APIs in this task. Visible copy may supply the accessible name when identical.

| Element | Accessible name/state |
| --- | --- |
| Activity sections | Headings “Letter and sound practice”, “Word stress practice”, “Speaking practice”, in lesson order |
| Prompt/progress | Full prompt readable as text; the complete visible progress string is readable, not color/icon-only |
| Word/grouping | Spanish word with Spanish language metadata where supported; grouping labeled “Syllables: ho, la”, “Syllables: ca, sa”, “Syllables: ni, ño”, or “Syllables: es, tá” rather than relying on how a reader pronounces hyphens |
| Decoding options | Single-select group “Sound clue for {word}”; each choice uses its full visible sentence and exposes selected/unselected state |
| Stress options | Group “Strongest part of {word}”; options “First syllable: {syllable}” and “Last syllable: {syllable}”, with selected state |
| Accent options | Group “Written accent in {word}”; options use their full visible labels, with selected state |
| Replay/retry model | “Play pronunciation model for {word}” / “Retry pronunciation model for {word}”; expose loading/disabled state |
| Check/retry/navigation/reset | Visible labels specified above, scoped within the named activity; “Practice again” has accessible name “Practice {activity heading} again”. Disabled controls expose disabled state, not just muted styling |
| Speaking controls | “Start speaking {word}”, “Stop speaking”, “Cancel recording”, “Check transcript”, “Continue practice”, “Finish speaking practice”, “Try microphone again” as applicable |
| Transcript | Editable field “What was heard for {word}”; uncertainty/edit status also readable, not conveyed by field color alone |
| Repeat selection | Single-select group “Choose a word to repeat”, word options with selected state; button “Repeat selected word” |
| Feedback/completion | Full textual result/explanation/completion available to screen readers, announced once per user-triggered transition; no color-only success/error indication |

- **X1 — prerequisite/order:** With unreviewed or missing models, all three practices stay gated and cannot complete. With models available, preceding explanations/models and A → B → C order remain intact. Audio attribution/source notes and answer keys never appear as extra learner-facing blocks.
- **X2 — focus/announcements:** Keyboard and assistive-technology users can reach/select every choice and action without touch-only gestures. Check announces outcome/explanation without losing the current item context; retry returns focus to the prompt/first choice (or speaking start); next/restart announces the new prompt/progress; completion moves focus to the summary. Passive scrolling never steals focus. Do not announce every partial transcript or timer tick.
- **X3 — layout:** Controls have at least 44-by-44 logical-unit touch targets. At compact phone width and enlarged text, Spanish words, prompts, choices, transcript editing, feedback, and next/finish controls remain readable and reachable via the main lesson scroll, without clipped text, overlap, horizontal scrolling, nested scroll areas, or keyboard-obscured actions. Never use fixed-height feedback boxes.
- **X4 — state:** Replay, repeated taps, component re-render, retries, and completion/restart obey the local counts above. Exit and reentry reset all practice without storage. Completing one activity does not alter another or affect existing English previews or later Spanish lessons.

## Explicitly out of scope

- Implementing UI, recognition adapters, audio sources, dependencies, or navigation in task 1. This document defines future tests; it is not evidence those tests or device walkthroughs have passed.
- Unintroduced letter rules (including c with other vowels, g rules), exhaustive phonetics/alphabet drills, vowel-quality scoring, syllable segmentation quizzes, or extra words such as `día`, `qué`, `tú`, or `Buenos días`.
- Teaching grammar, meanings, conjugation, hiatus, diacritical accents, or every regional pronunciation distinction. Preserve the qualified beginner stress guide rather than presenting a universal rule.
- Perfect recognition, accent scores, phoneme-level diagnosis, rejecting regional variants, treating an edited transcript as verified speech, or treating uncertainty/service errors as learner errors.
- Saving words, spaced review, persistent completion, grading, attempt histories, microphone checks in A/B, or unrelated renderer/catalog changes.

## Verification handoff

When implementing, write the relevant A/B/C and X acceptance tests first. Use deterministic injected speech/playback states for logic tests and real UI assertions for labels, disabled states, feedback, and focus. Record native/mobile, screen-reader, large-text, audio, and live-service verification separately; explicitly report anything unavailable rather than infer it from mocked tests.
