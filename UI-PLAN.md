# Speaking Practice UI Refactor Plan

## Decisions to implement

- Build one screen that matches the desktop compositions in `docs/ui-refactor-mockups/` and reflows for small phones.
- Use `init-practice.png` for the initial freestyle state and `init-practice-sentence.png` for the initial sentence state. Sentence text is user-editable; its refresh control picks a random prompt from the existing Tatoeba data. Do not display Tatoeba attribution on this screen.
- While recording, show `Recording...` above the microphone control. Show recording failures in that status area too.
- `New Session` clears the current attempt and follow-up state and returns to ready-to-record. Retain selected language, mode, and prompt, consistent with the existing reset behavior.
- Follow-up composition and answers live in the results panel, as shown in `practice-follow-up.png` and `practice-follow-up-response.png`. Cancel closes the composer and returns to results without a draft. Allow ongoing exchanges and make the history area scroll when it grows.
- Preserve the GPT-generated feedback text. Word-score popups use concise copy such as `Score: 50`, with no provider terminology.

## Numbered implementation tasks

### 1. Replace the current screen composition

- [x] **1.1** Refactor `src/screens/SpeakingPracticeScreen.tsx` to render these explicit states: ready/freestyle, ready/sentence, recording, transcript review, results, follow-up composition, and results with follow-up history.
- [x] **1.2** Replace the current eyebrow, introductory copy, and separate setup/recording cards with the hierarchy shown in `init-practice.png`: back control, “Speaking Practice” title, language/mode/session controls, then one main state panel.
- [x] **1.3** Keep the existing back-to-lessons behavior. Preserve invalidation/cancellation of pending capture and provider work when leaving the screen.
- [x] **1.4** Reuse the existing recording, transcription, assessment, review, and follow-up logic. Do not change the feedback policy or service request semantics except where this plan explicitly calls for lifting the follow-up turn limit.

### 2. Implement the shared responsive header and visual system

- [x] **2.1** Update `src/speaking/PracticeUI.tsx` and add small reusable components outside `src/app/` as needed for the screen header, language selector, segmented mode selector, `New Session` button, panel, and microphone control.
- [x] **2.2** Match the visual treatment shown in `init-practice.png`, `init-practice-sentence.png`, `practice-transcription.png`, and `pratcice-results.png`: white page, centered narrow content column, geometric heading, muted gray rounded panel, dark selected/primary buttons, and light inactive controls.
- [x] **2.3** At desktop widths, center the content in a compact column similar to the approximately 640 px-wide panel in the supplied screenshots. Place language and mode controls beneath the heading and align `New Session` at the right of that control row.
- [x] **2.4** At phone widths, use the available width, wrap or stack the control row as needed, and prevent horizontal overflow. Keep controls touch-sized and keep the main panel and its text readable without desktop-only fixed widths.
- [x] **2.5** Preserve `ScreenShell` safe-area and page-scroll behavior. Add accessible labels, roles, focus states, and live announcements for controls and status changes.

### 3. Implement ready, prompt-editing, and recording states

- [x] **3.1** For freestyle-ready, render the “Start speaking…” prompt and prominent circular microphone action shown in `init-practice.png`.
- [x] **3.2** For sentence-ready, render the “Prompt” heading and prompt row shown in `init-practice-sentence.png`. Display the current English sentence and an edit affordance; activating it lets the user edit the sentence in place.
- [x] **3.3** Put a refresh/random-prompt control at the right side of the sentence prompt row, as in `init-practice-sentence.png`. Wire it to `pickRandomTatoebaPrompt` in `src/speaking/tatoebaPairs.ts` and replace the displayed English prompt with the selected sentence.
- [x] **3.4** Keep sentence text and selected target-language context in the existing `PracticeContext` passed to the reviewer. Do not render Tatoeba attribution, source links, or license text on this screen.
- [x] **3.5** Make the microphone action start capture from either ready state and stop capture while recording. While capture is active, show `Recording...` above the microphone control; stopping proceeds to transcription.
- [x] **3.6** Show start/stop/capture errors in that same status location above the microphone control. Keep controls disabled or relabeled during pending work to prevent duplicate submissions.
- [x] **3.7** Make `New Session` invoke the existing reset flow, clear the attempt, transcript, result, and follow-up exchange/composer state, and return to ready-to-record while retaining language, mode, and prompt.

### 4. Implement transcript review and results panels

- [x] **4.1** Render the post-transcription state shown in `practice-transcription.png`: a “Transcription” heading, editable transcript, `Get Feedback` action, and `Re-Record` action.
- [x] **4.2** Wire `Get Feedback` to the existing transcript-confirmation and assessment/review flow. Wire `Re-Record` to discard the current recording/transcript and return to the recording-ready state without changing the selected setup.
- [x] **4.3** Render results in the main panel as shown in `pratcice-results.png`: “Results” heading, word-level score colors, and the existing GPT-generated feedback prose unchanged.
- [x] **4.4** Preserve the current conditional canonical-example behavior when review approves it, but do not render Tatoeba attribution or source links.
- [x] **4.5** Remove technical/provider-facing explanatory copy from the redesigned screen, including Azure terminology and implementation caveats. Do not rewrite or post-process the GPT-generated prose or follow-up answers.
- [x] **4.6** Change the word popup text in `src/speaking/WordFeedback.tsx` (and related tests) to `Score: <value>`. Keep the existing score colors, popup positioning, dismissal, and tap/hover/focus access across native and web.
- [x] **4.7** Keep `Retry` available in the results state, as shown in `pratcice-results.png`; wire it to the existing reset/retry behavior.

### 5. Implement the inline follow-up composer and history

- [x] **5.1** In the normal results state, show `Ask Question` and `Retry` actions beneath the results panel, matching `pratcice-results.png`.
- [x] **5.2** On `Ask Question`, show the follow-up composer within the results panel, matching `practice-follow-up.png`: a follow-up heading, editable question field, and `Cancel` / `Send` actions.
- [x] **5.3** On `Cancel`, close the composer and return to the normal results state shown in `pratcice-results.png`; discard the unsent draft and do not add an empty turn to history.
- [x] **5.4** On `Send`, call the existing follow-up adapter/session and show the submitted user question and returned answer inside the results panel, matching `practice-follow-up-response.png`.
- [x] **5.5** Keep `Ask Question` available after an answer so the user can continue the conversation. Render every submitted question/answer pair in order and retain earlier pairs when a later request fails.
- [x] **5.6** Remove the 12-turn cap and cap-specific UI from `src/speaking/FollowupPanel.tsx`, `src/speaking/followupSession.ts`, and the follow-up validation in `src/server/reviewHandler.ts`. Retain request-size and per-field safety validation, and show existing service errors without losing prior history.
- [x] **5.7** Constrain the follow-up history area when needed and make that area vertically scrollable so long exchanges remain reachable without expanding the entire page indefinitely. Keep the page itself scrollable on phones.
- [x] **5.8** Keep `Retry` in the answered state shown in `practice-follow-up-response.png`; it starts a fresh attempt using the existing retry behavior.

### 6. Update tests and verify the implementation

- [x] **6.1** Update `tests/speakingPracticeTatoebaScreen.test.cjs` for the new prompt presentation, editable/random Tatoeba prompt behavior, hidden attribution, and `New Session`/re-record reset behavior.
- [x] **6.2** Update `tests/followupPanel.test.cjs` and `tests/followupSession.test.cjs` for inline composition, Cancel discarding the draft, Send preserving the question/answer sequence, repeated exchanges beyond 12 turns, errors retaining prior exchanges, and retry behavior.
- [x] **6.3** Update `tests/wordPopup.test.cjs` to assert the `Score: <value>` label while retaining native/web dismissal and positioning coverage.
- [x] **6.4** Run the relevant tests: `node --test tests/speakingPracticeTatoebaScreen.test.cjs tests/followupPanel.test.cjs tests/followupSession.test.cjs tests/wordPopup.test.cjs tests/practiceBackNavigation.test.cjs`.
- [x] **6.5** Replace the two-button target-language menu in `src/screens/SpeakingPracticeScreen.tsx` with a native/platform dropdown or a dropdown component from an established framework. The control should open a single selectable menu for Spanish and Italian, not render both languages as simultaneous buttons. Update the screen test to verify selection and menu dismissal.
  - Implemented with the SDK-compatible `@react-native-picker/picker` platform selector on web/Android and a native action sheet on iOS; selection/cancellation and screen selection/dismissal regression tests pass.
- [x] **6.6** Put the target-language dropdown, Freestyle/Sentence mode selector, and `New Session` action in one shared control row with an explicit common height. Verify their tops and bottoms align on desktop; allow the row to wrap on narrow phones without changing control heights. Remove extra instructional/status copy not present in the relevant mockups—including “Transcription ready for review”—while retaining the state labels and actions shown in `practice-transcription.png` and the recording/error status requested for this refactor.
- [ ] **6.7** Update `src/speaking/WordFeedback.tsx` and `src/speaking/ScorePopup.web.tsx` so the score tooltip appears on word hover and disappears automatically when the pointer leaves the word and tooltip; do not require an outside click or a close control. Remove the visible `Close` text/button. Preserve keyboard-focus and touch access on platforms without hover, and update `tests/wordPopup.test.cjs` for automatic hover dismissal and the absence of a close control.
