# Temporary recording test screen

Open the app's home screen and select **Temporary tool: test microphone recording** (route `/recording-test`). This diagnostic does not activate lesson speaking practice. Capture/replay stays local until you press **Transcribe saved phrase**; that uploads the cached WAV to OpenAI via the same transcription adapter and server route used by the lesson. After reviewing/editing the transcript, **Check with Azure Speech** sends the same WAV and confirmed text to Azure. Provider calls may incur charges. Remove the temporary route, home link, and diagnostic components before release.

## Web

Run `npm run web`, open the localhost page, then open the temporary tool. Microphone access needs localhost or HTTPS. Use a current Chrome browser initially.

## Android / Pixel

Use a development build, not Expo Go. Enable USB debugging on the Pixel, connect by USB, accept its debugging prompt, and confirm `adb devices` lists it as `device` (not `unauthorized`). With Android Studio's SDK installed, run `npx expo run:android --device` and choose the Pixel. Expo generates the native project; don't hand-edit it. `app.config.js` supplies the default Android ID `com.langnotebook.app`; override with `ANDROID_PACKAGE` only if needed. If Metro cannot connect over USB, run `adb reverse tcp:8081 tcp:8081`. No provider credentials are needed for capture/replay. For transcription, configure `OPENAI_API_KEY` in the API server environment. For Azure, configure `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, and matching `AZURE_SPEECH_SUPPORTED_LOCALES` / `EXPO_PUBLIC_AZURE_SPEECH_LOCALE` values (the current selection is `es-MX`, subject to resource verification). Restart Expo after changing environment values. Local development does not need `EXPO_PUBLIC_API_ORIGIN`; production native builds need the deployed HTTPS API origin. Web and Android are the intended manual checks here; no iOS verification is claimed.

### Android playback issue: diagnosis and plan

**Outcome / diagnosis:** The owner reports playback now works on the Pixel after the preview explicitly configures Android audio mode (`allowsRecording: false`, `playsInSilentMode: true`, `interruptionMode: 'doNotMix'`) before playback. This makes Android audio-mode/focus setup the likely fix for the earlier loaded-but-not-playing symptom, though no native log was captured to prove which internal gate was responsible. Replay is diagnostic-only; the actual speaking-practice flow sends the saved recording to transcription and assessment and does not require learner playback.

**Resolution steps:**
1. **Diagnostics implemented.** `src/screens/RecordingPreview.tsx` displays player loading/error/state, WAV header and URI, playback position/duration, and completion. All seven focused tests, lint, and typecheck passed when these diagnostics were added.
2. **Behavior tests implemented.** `tests/recordingPreview.test.cjs` now has nine tests covering loading/native errors, ready/playing transitions, seek-before-play, seek rejection/retry, pause/play errors, timing/completion, duplicate commands, a stalled-start timeout, and ignoring a late seek result. All nine tests pass; they mock status and do not prove Android playback.
3. **Stalled-start guard implemented and tested on Pixel.** Replay is disabled during starting/playing, displays `Starting…`/`Playing…`, and prevents duplicate seek/replay taps. If the player does not report `playing` within three seconds, it pauses and shows a retryable timeout. The owner confirmed this timeout appears on the Pixel. This confirms the symptom, but because the timeout begins before `seekTo` resolves, does not yet locate the stall.
4. **Implemented and owner-verified on Pixel.** Replay exposes the last stage, sets explicit Android playback mode before seeking/playback, and preserves web's synchronous press-gesture play. The owner reports playback works on the Pixel with this change. All 12 focused tests, lint, and typecheck passed. The exact native reason the change fixed playback is unconfirmed, but no further playback investigation is needed for this diagnostic.
5. **No additional playback investigation planned.** The owner has confirmed Pixel playback works. A complete repeat of the temporary checklist (permission denial, cancel, leave, cutoff) is not required to proceed; hook lifecycle cases have automated mocked coverage. If a playback regression appears later, use the displayed stage/error and capture Android logs then.

## Checklist

1. Deny microphone permission on the first attempt. Confirm a visible error and no active recording. Re-enable permission in browser/site settings or Android app permissions, then retry.
2. Start, say a few words, and stop after 2–5 seconds. Confirm the microphone indicator turns off. Expect **PASS: PCM WAV · 16000 Hz · 1 channel · 16 bit**, a plausible duration, and nonzero bytes. These numbers are read from the saved WAV header.
3. Replay: confirm your voice is audible and sounds normal, not sped up or slowed down. Playback may take a moment to load. Pause should stop playback.
4. Delete: confirm the preview disappears. Start another attempt to check replacement/retry.
5. Start, then cancel. Confirm the microphone indicator turns off and no preview remains.
6. Start, then use **Leave recording test** or Android Back. Confirm the microphone turns off. Reopen the tool: it should be fresh with no clip.
7. Leave while the permission dialog is pending or while stop is processing. A later result must not restart capture or restore a preview.
8. Record for 30 seconds without stopping. The hook discards the clip and releases the microphone. The temporary screen does not receive cutoff status; press Stop once to clear its recording state (an error is expected), then Start to retry.

## Phrase transcription verification (5g)

1. Open the existing recording test, press **Start recording**, and say a natural Spanish phrase for 3–10 seconds. Permission already granted means no new OS/browser prompt is expected. A denial must show an error; enable microphone access in site/Android app settings to recover. Web requires localhost or HTTPS.
2. Press **Stop and inspect**. Confirm the PCM header PASS and replay the clip to establish that capture contains audible speech before investigating transcription.
3. Press **Transcribe saved phrase**. Confirm an uploading state followed by a non-empty transcript. Transcription is not a pronunciation score. Empty text is explicitly reported separately from HTTP/provider failures. Error status and allowlisted server error code help distinguish missing server configuration, upload problems, and provider failure without exposing credentials or provider payloads.
4. Retry transcription without recording again; the same cached URI is reused. Delete/cancel and confirm transcript and preview disappear. Cancel during upload or leave the screen; a late response must not restore attempt data.
5. Record browser/OS or Android version and PASS/FAIL for capture, header, replay, and live transcription. Do not include personal audio, keys, or full provider payloads in evidence.
6. Edit the confirmed reference if needed, then press **Check with Azure Speech**. Confirm the UI identifies the selected locale and Azure Speech, displays available overall/word-level estimates with the reference caveat, and distinguishes operational errors from scores. Do not treat scores as accent legitimacy or general proficiency. This makes a real Azure request and may incur charges.

**Current status:** diagnostic transcription and Azure assessment UI plus mocked tests pass. The owner reports phrase transcription worked, but platform/version details were not recorded. No live Azure assessment has been verified by the coding agent. The earlier lesson no-prompt/no-transcript report has no established root cause; an already granted permission explains why a prompt may not recur, but does not by itself verify capture or transcription.

## Local Azure failure diagnostic (5h1)

For the owner-reported 502 `invalid-response`, add `SPEECH_API_DIAGNOSTICS=1` to the local API server's environment and restart Expo in development. Do not use an `EXPO_PUBLIC_*` variable for this switch or enable it on a publicly reachable development server. It is ignored unless `NODE_ENV=development`; production responses remain generic. No diagnostic is written to disk or logged by the app, and error responses use `Cache-Control: no-store`.

Retry **Check with Azure Speech**. The visible error now includes `Local Azure diagnostic:` with safe structural metadata: HTTP status, allowlisted content type, known recognition status, allowlisted top-level key names (unknown names are suppressed), `NBest` presence/type/count, and the fixed validation-check name. Share only this diagnostic, not your audio, reference, keys or raw upstream response. `json-decode-failed` identifies a non-JSON HTTP-success response; other fixed checks identify parser rejection. Unknown statuses/fields are deliberately not echoed. Remove the switch after diagnosing. **Owner-reported live result:** HTTP 200 JSON, `RecognitionStatus: Success`, one `NBest` item, failed check `Invalid Azure phoneme`. This pinpoints the parser predicate that rejects a phoneme entry with an absent, non-string, or empty `Phoneme` label; the exact value remains hidden. With `es-MX`, Azure may provide phoneme scores without supported named phoneme symbols. This is an identified parser/locale-capability mismatch, not proof of the exact hidden entry shape. The separate REST-vs-SDK score nesting mismatch still needs fixing in 5h2.

## Owner-reported manual results

- **Web: PASS (owner-reported).** The project owner reports completing the Web checklist and says recording and playback worked well. Browser, OS, and version were not recorded, so this is a manual owner report without environment details.
- **Android / Pixel 8a: PASS (owner-reported playback smoke test).** The development build opens, a local recording is saved, and playback works after explicit Android audio-mode setup. Exact WAV-header details, OS version, and native logs were not recorded. This is a playback smoke test, not completion of every manual checklist item or verification of transcription/Azure assessment.
- **Azure assessment: PASS (owner-reported).** The owner reports a live assessment completed and word-level scores displayed after the REST parser fix. Platform/browser/OS was not specified, so this confirms one test environment only and is not cross-platform evidence. No audio, transcript, credentials, or raw provider response were provided.
- **iOS: out of scope** per project owner; no iOS verification is required or claimed.

For future runs, record browser/Android version, PASS/FAIL header details, whether replay sounded normal, and which checklist steps failed. Do not share personal audio. Mocked tests are not evidence of real device/browser success. Temporary file deletion is covered by automated mocks; the disappearing preview alone is not proof of filesystem deletion.
