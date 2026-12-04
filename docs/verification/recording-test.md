# Temporary recording test screen

Open the app's home screen and select **Temporary tool: test microphone recording** (route `/recording-test`). This diagnostic does not activate lesson speaking practice and does not upload audio or call a provider. Remove the temporary route, home link, and diagnostic components before release.

## Web

Run `npm run web`, open the localhost page, then open the temporary tool. Microphone access needs localhost or HTTPS. Use a current Chrome browser initially.

## Android / Pixel

Use a development build, not Expo Go. Enable USB debugging on the Pixel, connect by USB, accept its debugging prompt, and confirm `adb devices` lists it as `device` (not `unauthorized`). With Android Studio's SDK installed, run `npx expo run:android --device` and choose the Pixel. Expo generates the native project; don't hand-edit it. `app.config.js` supplies the default Android ID `com.langnotebook.app`; override with `ANDROID_PACKAGE` only if needed. If Metro cannot connect over USB, run `adb reverse tcp:8081 tcp:8081`. No provider credentials are needed. Web and Android are the intended manual checks here; no iOS verification is claimed.

### Android playback issue: diagnosis and plan

**Current diagnosis (based on owner report):** After recording, the player shows `ready`; tapping Replay briefly changes the state, then it returns immediately to `ready`. This indicates the source loaded (`status.isLoaded` is true), so a source-load failure is less likely. If the transient state was `playing`, the player may be reaching completion immediately or playback may be stopping; the current UI does not show playback position, duration, or completion status, so those cases cannot yet be distinguished. No native player error has been reported. The WAV-header result and whether the sound is silent versus extremely brief are still unknown.

**Actionable fix plan (assistant-executable except for the final physical-device check):**
1. **Implemented; device verification pending.** Updated `src/screens/RecordingPreview.tsx` to show distinct player states (`loading`, `ready`, `playing`, and `error`), render `status.error`, and catch/report seek rejections and synchronous play/pause errors (native asynchronous playback errors are shown via `status.error`). The current URI and WAV-header diagnostic remain visible so player failures can be compared with file-read/header failures. Validation passed: `npx expo lint`, `npx tsc --noEmit`, and the two existing `tests/recordingTestScreen.test.cjs` tests; those tests mock the preview and do not verify these new diagnostics. The focused preview tests are now covered by step 2.
2. **Completed.** Added six tests in `tests/recordingPreview.test.cjs`, following the existing TypeScript-transpile/VM pattern. Mocked `expo-audio` coverage includes the `ready → playing → ready` sequence, loading/native error display, replay availability, waiting for seek before play, rejected seek and retry, pause availability, and synchronous play/pause failures. Status updates are supplied explicitly; these tests do not establish audible playback or reproduce the native failure. Header-reading effects are outside this test's scope.
3. **Completed.** All six focused tests passed via `node --test tests/recordingPreview.test.cjs`; `npx expo lint` and `npx tsc --noEmit` also passed.
4. Add playback diagnostics for `status.currentTime`, `status.duration`, and `status.didJustFinish`, then use them alongside the displayed WAV-header duration to isolate the runtime behavior. If playback reaches the end immediately or the player duration is zero/much shorter than the WAV duration, investigate source duration/seek behavior and add a regression test. If position does not advance and playback stops without completion, inspect Android playback/audio-mode handling and surface any `status.error`. Only investigate URI/file loading again if a player error or file-read failure appears.
5. Rebuild/reload the Android app if needed and ask the owner to do the final Pixel check: short record, compare header and player durations, replay audibly, pause, and delete. Record the result in **Owner-reported manual results**. A real audible playback check requires the phone and cannot be established by mocked tests or this repo alone.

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
- **Android / Pixel 8a: in progress.** A development build was installed and the app opens on the phone. After recording, the player shows `ready`; Replay briefly changes the player state and then returns to `ready`, but the transient state, header duration, player duration/position, and audible result have not been recorded. See the diagnosis and plan under **Android / Pixel** above.
- **iOS: out of scope** per project owner; no iOS verification is required or claimed.

For future runs, record browser/Android version, PASS/FAIL header details, whether replay sounded normal, and which checklist steps failed. Do not share personal audio. Mocked tests are not evidence of real device/browser success. Temporary file deletion is covered by automated mocks; the disappearing preview alone is not proof of filesystem deletion.
