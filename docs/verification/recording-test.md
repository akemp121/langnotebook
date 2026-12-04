# Temporary recording test screen

Open the app's home screen and select **Temporary tool: test microphone recording** (route `/recording-test`). This diagnostic does not activate lesson speaking practice and does not upload audio or call a provider. Remove the temporary route, home link, and diagnostic components before release.

## Web

Run `npm run web`, open the localhost page, then open the temporary tool. Microphone access needs localhost or HTTPS. Use a current Chrome browser initially.

## Android / Pixel

Use a development build, not Expo Go. Enable USB debugging on the Pixel, connect by USB, accept its debugging prompt, and confirm `adb devices` lists it as `device` (not `unauthorized`). With Android Studio's SDK installed, run `npx expo run:android --device` and choose the Pixel. Expo generates the native project; don't hand-edit it. `app.config.js` supplies the default Android ID `com.langnotebook.app`; override with `ANDROID_PACKAGE` only if needed. If Metro cannot connect over USB, run `adb reverse tcp:8081 tcp:8081`. No provider credentials are needed. Web and Android are the intended manual checks here; no iOS verification is claimed.

### Android playback issue: diagnosis and plan

**Current diagnosis (code inspection; underlying native failure not yet identified):** The Pixel build launches and the recording test UI renders, but the owner reports that the saved recording cannot be played. `RecordingPreview` disables **Replay recording** until `expo-audio` reports `status.isLoaded`; it does not display `status.error` or any other player-loading state. Its play handler also does not catch/report errors from seeking or playback. Consequently, a native source-load failure can appear as an inert replay control, and a playback failure after loading can lack a useful visible explanation. This is a confirmed diagnostics gap, not proof that the WAV or player source is the root cause. The screen's WAV-header check and the exact player status/error have not yet been reported for this Android attempt.

**Plan to resolve:**
1. On the Pixel, record a short clip and note the complete WAV-header result, whether **Replay recording** is enabled, and whether the phone shows any error. Do not treat a plausible header alone as proof playback works.
2. Improve the temporary preview's diagnostics: show loading/loaded/error state and `status.error`, and catch/display errors from seek and play. Preserve the exact local recording URI until playback and deletion are complete.
3. Use those results to isolate the fault: if the player never loads, verify the saved URI still points to an existing readable file and test the URI/source-loading path; if it loads but is silent or errors on play, check Android audio mode/focus, playback status, output route and device volume. Compare against a known-good local WAV through the same player to distinguish recording/container issues from Android player setup.
4. Apply the smallest fix indicated by the evidence, then rebuild/reload as needed and repeat record → inspect → replay → pause → delete on the Pixel. Record the header result and whether audible playback and pause both pass. Also rerun lint and typecheck after code changes.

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
- **Android / Pixel 8a: in progress.** A development build was installed and the app opens on the phone. The owner reports that recording playback does not work; the header result and player error/status have not yet been recorded. See the diagnosis and plan under **Android / Pixel** above.
- **iOS: out of scope** per project owner; no iOS verification is required or claimed.

For future runs, record browser/Android version, PASS/FAIL header details, whether replay sounded normal, and which checklist steps failed. Do not share personal audio. Mocked tests are not evidence of real device/browser success. Temporary file deletion is covered by automated mocks; the disappearing preview alone is not proof of filesystem deletion.
