# Temporary recording test screen

Open the app's home screen and select **Temporary tool: test microphone recording** (route `/recording-test`). This diagnostic does not activate lesson speaking practice and does not upload audio or call a provider. Remove the temporary route, home link, and diagnostic components before release.

## Web

Run `npm run web`, open the localhost page, then open the temporary tool. Microphone access needs localhost or HTTPS. Use a current Chrome browser initially.

## Android / Pixel

Use a development build, not Expo Go. Enable USB debugging on the Pixel, connect by USB, accept its debugging prompt, and confirm `adb devices` lists it as `device` (not `unauthorized`). With Android Studio's SDK installed, run `npx expo run:android --device` and choose the Pixel. Expo generates the native project; don't hand-edit it. `app.config.js` supplies the default Android ID `com.langnotebook.app`; override with `ANDROID_PACKAGE` only if needed. If Metro cannot connect over USB, run `adb reverse tcp:8081 tcp:8081`. No provider credentials are needed. Web and Android are the intended manual checks here; no iOS verification is claimed.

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

## Owner-reported manual results

- **Web: PASS (owner-reported).** The project owner reports completing the Web checklist and says recording and playback worked well. Browser, OS, and version were not recorded, so this is a manual owner report without environment details.
- **Android / Pixel 8a: PASS (owner-reported playback smoke test).** The development build opens, a local recording is saved, and playback works after explicit Android audio-mode setup. Exact WAV-header details, OS version, and native logs were not recorded. This is a playback smoke test, not completion of every manual checklist item or verification of transcription/Azure assessment.
- **iOS: out of scope** per project owner; no iOS verification is required or claimed.

For future runs, record browser/Android version, PASS/FAIL header details, whether replay sounded normal, and which checklist steps failed. Do not share personal audio. Mocked tests are not evidence of real device/browser success. Temporary file deletion is covered by automated mocks; the disappearing preview alone is not proof of filesystem deletion.
