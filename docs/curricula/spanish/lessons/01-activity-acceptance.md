# Chapter 1 activity behavior and acceptance cases

Status: acceptance contract for PLAN tasks 1 and 5a. Letter/sound activity A and stress activity B are implemented; speaking C remains unimplemented. Mocked tests cover A/B and their bundled playback wiring; native playback and device/accessibility walkthroughs are not verified.

Authority: [approved lesson](01-spanish-sounds-and-spelling.md), especially “Notebook sequence” and “Activity specifications.” This document translates that approval into testable interactions; it does not replace the approved explanations. The audio prerequisite is resolved with the bundled, owner-approved clips documented in [pronunciation-model status](01-pronunciation-models.md). Answer tables and case IDs here are author/test material, not additional learner-facing content.

## Shared learner flow and boundaries

1. Retain the existing Chapter 1 lesson ID, explanations, and shared lesson route. Show letter/sound explanations and reviewed models for `hola`, `casa`, `niño`, then stress explanation/models for `casa`, `niño`, `está`, before **any** practice. Keep the written-accent explanation before practice too.
2. Place the activities in order: letter/sound → stress → speaking, at the existing three placeholder positions after the explanations/models. They remain in the continuous lesson scroll, not separate routes or nested scrolling panels. Activities do not lock access to later lesson content or require completion of the previous activity.
3. Use only these words, preserving `ñ` and `á`. Display Spanish spelling separately from syllable and stress cues; uppercase stress cues are not alternative spellings. Reading aloud in decoding/stress is invited, not microphone-checked.
4. Every practice depends on reviewed, playable pronunciation models for **all four** words. If that prerequisite is unavailable, show “Practice is not available yet. Reviewed pronunciation models are needed first.” and do not enable answers, recording, or completion. Do not treat text syllables as audio. FSI text is not an audio source. The four owner-approved MeloTTS clips are now bundled; web playback is verified and native verification was waived for this release. Decoding A and stress B are enabled behind the readiness gate; speaking C also requires its recording and configured speech services to be available.
5. A transient playback failure retains the current item, answers, and progress. Show “The model could not play. Try again.” with “Retry model” and block checking/recording until that item's model plays successfully. Previously completed items remain complete; no fallback invented model or automatic answer success. Initial practice starts only once the preceding reviewed models have been presented; each item also offers replay.
6. Keep state only in the mounted lesson session. Re-renders, replay, and retries do not reset progress. Leaving/unmounting and reopening starts fresh. No persistent storage, backend progress, saved audio/transcripts/assessment results, cross-device continuity, aggregate grade, streaks, or lesson-completion badge. Current-attempt Azure estimates are shown only as specified for speaking. No automatic advance on an answer or a timer.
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

Introductory prompt: **“Say hola, casa, niño, and está after the model. Choose one to repeat.”** Supporting copy: “The transcript is what the service heard, not a pronunciation grade. Azure scores are estimates for the selected locale and the text you confirm; they can be wrong and are not a measure of accent legitimacy or overall language ability. You can edit the text before assessment.”

### Guided pass and chosen repeat

1. Visit `hola`, `casa`, `niño`, `está` in that order. Show `ho-la`, `ca-sa`, `ni-ño`, `es-tá` respectively, and a “Play model” control. Item prompt: “Listen to {word}, then say it in Spanish.” Successfully play the current model before enabling “Start speaking”. Replays are unlimited, and retries on that word do not require another full playback, although feedback invites it.
2. “Start speaking” requests microphone access only after learner action; it does not auto-start when scrolling or entering the activity. Record one local canonical 16 kHz, mono, 16-bit PCM WAV. While active show “Listening…” and “Stop speaking” / “Cancel recording”. Stopping caches that recording's local URI and begins transcription; cancel discards it without a result or progress. Prevent simultaneous recordings, model playback during recording, and duplicate submissions.
3. Send the cached WAV to transcription first. Show the returned `{ text }` as “What was heard” and an editable confirmation field, including an empty field if the service returned no usable text. Keep the original transcription result immutable and separate from the editable `referenceText`; editing changes only the value to be sent for assessment. Require explicit “Confirm text” and non-empty reference validation before enabling pronunciation assessment. An empty transcript remains editable, but cannot be submitted as Azure `ReferenceText` until the learner supplies text. Do not characterize transcript text as proof of what was spoken.
4. “Check Pronunciation” sends the *same cached WAV URI/file* plus the learner-confirmed `referenceText` and configured Azure locale to pronunciation assessment. Keep the attempt audio until assessment finishes or the attempt is retried/cancelled/left. Show available Azure overall scores and word accuracy/miscue results, with the source and caveat below; absence of an optional score is not zero. Parse phoneme-granularity data in memory, but do not expand the learner UI beyond overall and word-level results. Keep “Play model”, “Try again”, and “Continue practice” available after a completed assessment. An edited reference affects only Azure's assessment reference; it never rewrites the transcription result or establishes that the edited text was spoken.
5. “Try again” releases/deletes the cached WAV and clears transcription, edited reference, and assessment result before returning to ready on the same word. It does not change completed counts or keep attempt history. No limit or penalty. “Continue practice” counts this word as **practiced**, not correct, and advances only after the assessment request has returned a parsed result. Permission, validation, network, transcription-provider, assessment-provider failures, and cancellation are operational states; they do not count.
6. After continuing from all four, show “4 of 4 words practiced. Choose one word to repeat.” with single-choice options `hola`, `casa`, `niño`, `está` in that order and “Repeat selected word”, disabled until a choice is made. This required chosen repeat uses the same model → record → transcribe → confirm/edit reference → assess flow. Do not substitute a fifth random word or require a particular score/result.
7. After an assessment result on the chosen repeat, “Finish speaking practice” replaces continue. It shows “Speaking practice complete — 4 words practiced and 1 word repeated. This is practice completion, not a pronunciation grade.” with “Practice again”. Completion is not a claim of correct speech or a score. Restart releases local audio and clears all speaking progress, transcript, reference, and assessment state, not A/B.

During the guided pass show “Word {i} of 4 · {n} of 4 practiced”. During selection show “4 of 4 words practiced · Choose a repeat”; during the repeat show “Repeat: {word} · 4 of 4 words practiced”. Never show a correctness percentage.

### Speech review and editable-text contract

The two provider stages have distinct contracts. Stage A posts the recorded WAV to `/api/transcribe` and returns exactly `{ text }`; it does not classify pronunciation. Keep that transcription result unchanged for the lifetime of the attempt. Initialize a separate editable `referenceText` from its text. The learner may correct it, including Spanish spelling/diacritics, and must explicitly confirm it. Stage B posts the same cached WAV plus the non-empty, validated, confirmed `referenceText` and the configured BCP-47 locale to `/api/assess-pronunciation`. An empty draft cannot be confirmed or submitted. Edits change only `referenceText`; they never rewrite Stage A's `{ text }` or claim that the revised text was spoken. Stage B is not called before confirmation. A future open-response prompt supplies learner-facing instructions and a locale but does not require a fixed expected sentence; its confirmed transcript is still used as the Azure reference.

The Azure request uses HundredMark grading and phoneme granularity. Parse available overall pronunciation, accuracy, fluency, and completeness scores; word-level accuracy and miscue/error fields; and any returned phoneme-level details into the typed result. Scores are optional fields: missing values stay missing and are never displayed as zero. Retain parsed phoneme data in memory, but the learner UI shows only the available overall and word-level results until acceptance is revised. Do not infer a speech result from transcription alone or convert provider/network/validation failures into a score.

Display the source and this caveat next to overall and word-level scores: **“Azure Speech estimates for the selected locale and the text you confirmed. They can be wrong and are not a measure of accent legitimacy or overall language ability.”** Name individual values as Azure pronunciation/accuracy/fluency/completeness estimates, not grades. They are fallible and reference-dependent, not calibrated universal measures; never treat them as a correctness percentage, reject regional pronunciation, or claim an exact phoneme error solely from a low score. Preserve Azure miscue fields as provider results, not findings that the learner spoke incorrectly.

The lesson supplies a BCP-47 Spanish locale through its prompt configuration. The deployment must maintain an explicit allowlist of locales verified for the actual Azure resource and Pronunciation Assessment endpoint. Offer/accept only those configured locales; never silently substitute a locale, infer one from a short word, or convert an unsupported-locale response into another locale's assessment. Report unsupported locale/provider capability as an operational error with no score and allow the learner to leave or retry when configuration changes. Include legitimate Spanish varieties when selecting verified locales; a provider score or transcript mismatch is not a dialect judgment. Chapter 1 uses its configured supported locale consistently. Future locale choices must be limited to the verified allowlist.

| Stage/outcome | Required behavior |
| --- | --- |
| Capture succeeds | Cache one local canonical PCM WAV. Keep its exact URI/file through both requests; do not record or normalize a second clip between A and B. |
| Transcription succeeds | Store immutable `{ text }` separately from editable `referenceText`; show both as confirmation/editing UI. A mismatch from the prompt target is not a pronunciation verdict. |
| Learner edits/confirms | Send only a non-empty confirmed text as Azure `ReferenceText`. Preserve the original transcription unchanged even if edits differ. An empty edit stays a draft and fails validation; do not call assessment until non-empty text is explicitly confirmed. Never label an edit as verified speech. |
| Assessment succeeds | Show available overall estimates and word-level accuracy/miscue fields with the Azure source and caveat. Preserve optional/missing values; phoneme data is parsed but not exposed in the learner UI. Assessment against an edited reference is still not proof of what was spoken. |
| Any score or word result seems poor | Present neutral provider-relative results only. Do not say the learner is wrong, has a bad accent, or lacks language ability; do not penalize regional variants. |
| Transcription or assessment fails | Show an operational retry message, never fabricated transcript/score or a learner-error message. Do not count the item as practiced until an assessment result exists. |

Ordinary regional pronunciations that retain the word are valid attempts. Never penalize a regional variety. Azure scores and miscues are locale/reference-dependent estimates, not numeric accent-quality claims; a low score or service mismatch is not a regional pronunciation judgment. Phoneme data is retained only as parsed provider detail and not shown as a diagnosis. Do not infer a variety from these short isolated words.

### Operational states (not wrong answers)

- Permission denied: “Microphone access is needed to try speaking. You can still listen to the models.” Allow replay and an explicit “Try microphone again”; do not repeatedly request automatically or claim success. Permission errors do not call either provider or count as practice.
- WAV or reference validation failure: report that the recording could not be prepared or the reference text is empty, and offer an explicit correction/retry; do not upload malformed audio or send an empty Azure reference.
- Network, timeout, transcription-provider, or malformed transcription response: show “Transcription could not finish. Try again. You can still listen to the model.” Release capture, do not invent `{ text }`, and do not enable assessment or progress. Retry is explicit.
- Network, timeout, unsupported-locale, assessment-provider, or malformed assessment response: show “Pronunciation assessment could not finish. Try again.” Do not show partial values as a completed assessment, change the transcription/reference, or increment progress. Unsupported locales never fall back silently.
- Cancel or leave during recording/processing: release capture, delete/discard the cached WAV and attempt text, and ignore late results from either request. Cancel returns to the current ready item with no new progress. Leaving/unmounting clears activity state.
- Privacy: do not persist audio, transcript, reference text, or assessment results in app storage or logs/analytics. Keep attempt data only in memory/local temporary cache and discard it on retry, advance, restart, cancel, or exit. Do not retain past attempts. Disclose off-device OpenAI/Azure processing and provider retention settings; do not promise third-party zero retention without verification.

### Acceptance cases

- **C1:** Exact intro, four-word order, word/grouping, model-before-recording gate, and item/repeat progress appear. No microphone access on mount or replay. A failed model playback cannot start recording.
- **C2:** Inject permission grant/denial, capture failure/cancel, a valid cached PCM WAV, and transcription `{ text }` success/failure. Assert no recording without learner action, no assessment before transcription and explicit confirmation, and no progress on capture/transcription errors.
- **C3:** Assert transcription is `{ text }` and stays immutable; the separate editable reference starts from the transcript and can differ or preserve diacritics. An empty draft is allowed while editing but cannot be confirmed/submitted; validation keeps assessment disabled until non-empty text is confirmed. Edits never mutate/relabel the transcription result.
- **C4:** For each supported locale in configuration, mock assessment results with all scores, partial/missing optional scores, word accuracy/miscue fields, and phoneme details. Assert correct parsing, absent scores are not zero, phoneme data is retained in typed/in-memory results, and no unconfigured/unsupported locale is silently substituted.
- **C5:** Assert the exact same cached WAV URI/file is sent to transcription and assessment; assessment receives the confirmed reference and configured locale. Edits between stages do not recapture/re-encode audio. Retry/replacement/cancel/unmount release the clip and discard both stages; late responses cannot update a later attempt.
- **C6:** Inject malformed WAV/request validation, network/timeout, provider HTTP errors, malformed `{ text }`, malformed Azure details, and unsupported locale. Assert safe operational messages, retry paths, no partial/false assessment, no progress, and no provider payload/key leakage.
- **C7:** Verify overall and word-level UI labels name Azure and include the locale/reference-dependent estimate caveat; missing metrics stay absent, phoneme values are not shown, and no output implies accent legitimacy or general proficiency. Completion requires an assessment result but is never a pronunciation grade; restart resets only C.
- **C8:** Assert no attempt history or storage/log writes and that audio/transcript/reference/result references are cleared on defined transitions. Supported-device permissions, real playback, service behavior, and regional-variant usability need later platform verification; mocks alone do not verify them.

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
| Speaking controls | “Start speaking {word}”, “Stop speaking”, “Cancel recording”, “Confirm text”, “Check Pronunciation”, “Continue practice”, “Finish speaking practice”, “Try microphone again” as applicable |
| Transcript/reference | Immutable “What was heard for {word}” transcription result and separately labeled editable “Confirm the text for {word}” reference field; empty reference exposes validation and disables assessment; edits are not announced as corrected speech |
| Assessment | Azure source, locale/reference caveat, and each available named estimate/word result announced as text; missing values omitted and phoneme details not exposed |
| Repeat selection | Single-select group “Choose a word to repeat”, word options with selected state; button “Repeat selected word” |
| Feedback/completion | Full textual result/explanation/completion available to screen readers, announced once per user-triggered transition; no color-only success/error indication |

- **X1 — prerequisite/order:** With unreviewed or missing models, all three practices stay gated and cannot complete. With models available, preceding explanations/models and A → B → C order remain intact. Audio attribution/source notes and answer keys never appear as extra learner-facing blocks.
- **X2 — focus/announcements:** Keyboard and assistive-technology users can reach/select every choice and action without touch-only gestures. Check announces outcome/explanation without losing the current item context; retry returns focus to the prompt/first choice (or speaking start); next/restart announces the new prompt/progress; completion moves focus to the summary. Passive scrolling never steals focus. Do not announce every partial transcript or timer tick.
- **X3 — layout:** Controls have at least 44-by-44 logical-unit touch targets. At compact phone width and enlarged text, Spanish words, prompts, choices, transcript editing, feedback, and next/finish controls remain readable and reachable via the main lesson scroll, without clipped text, overlap, horizontal scrolling, nested scroll areas, or keyboard-obscured actions. Never use fixed-height feedback boxes.
- **X4 — state:** Replay, repeated taps, component re-render, retries, and completion/restart obey the local counts above. Exit and reentry reset all practice without storage. Completing one activity does not alter another or affect existing English previews or later Spanish lessons.

## Explicitly out of scope

- Implementing UI, provider adapters, audio capture, dependencies, or navigation in tasks 1 and 5a. This document defines acceptance behavior; it is not evidence implementation, provider calls, or device walkthroughs have passed.
- Unintroduced letter rules (including c with other vowels, g rules), exhaustive phonetics/alphabet drills, vowel-quality scoring, syllable segmentation quizzes, or extra words such as `día`, `qué`, `tú`, or `Buenos días`.
- Teaching grammar, meanings, conjugation, hiatus, diacritical accents, or every regional pronunciation distinction. Preserve the qualified beginner stress guide rather than presenting a universal rule.
- Perfect recognition, calibrated/universal pronunciation grades, accent-legitimacy scores, exposing phoneme details in the learner UI, rejecting regional variants, treating an edited reference as verified speech, or treating uncertainty/service errors as learner errors.
- Saving words, spaced review, persistent completion, grading, attempt histories, microphone checks in A/B, or unrelated renderer/catalog changes.

## Verification handoff

When implementing, write the relevant A/B/C and X acceptance tests first. Use deterministic injected speech/playback states for logic tests and real UI assertions for labels, disabled states, feedback, and focus. Record native/mobile, screen-reader, large-text, audio, and live-service verification separately; explicitly report anything unavailable rather than infer it from mocked tests.
