# Temporary recording test screen

Open the app's home screen and select **Temporary tool: test microphone recording** (route `/recording-test`). This diagnostic does not activate lesson speaking practice and does not upload audio or call a provider. Remove the temporary route, home link, and diagnostic components before release.

## Web

Run `npm run web`, open the localhost page, then open the temporary tool. Microphone access needs localhost or HTTPS. Use a current Chrome browser initially.

## Android / Pixel

Use a development build, not Expo Go. Enable USB debugging on the Pixel, connect by USB, accept its debugging prompt, and confirm `adb devices` lists it. With Android Studio's SDK installed, run `npx expo run:android --device` and choose the Pixel. Expo generates the native project; don't hand-edit it. If Metro cannot connect over USB, run `adb reverse tcp:8081 tcp:8081`. No provider credentials are needed. Web and Android are the intended manual checks here; no iOS verification is claimed.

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
- **Android / Pixel 8a: pending.** The USB-C cable used did not support data transfer, so the device could not be connected. No Android capture test has been performed yet.
- **iOS: out of scope** per project owner; no iOS verification is required or claimed.

For future runs, record browser/Android version, PASS/FAIL header details, whether replay sounded normal, and which checklist steps failed. Do not share personal audio. Mocked tests are not evidence of real device/browser success. Temporary file deletion is covered by automated mocks; the disappearing preview alone is not proof of filesystem deletion.
