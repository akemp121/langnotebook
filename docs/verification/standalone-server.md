# Standalone server boundary (6f)

SDK checked: Expo 58, standard Request/Response API routes:
https://docs.expo.dev/router/web/api-routes/ and
https://docs.expo.dev/versions/v58.0.0/.
Reviewer request format checked against https://developers.openai.com/api/docs/models/gpt-6-luna
and https://developers.openai.com/api/reference/resources/responses/methods/create.

## Contracts

- Transcription accepts only `es` or `it`; existing lesson adapter still defaults
  to `es`, and `createSpeakingApi` permits either language.
- Assessment accepts Spanish/Italian locales only when explicitly in
  `AZURE_SPEECH_SUPPORTED_LOCALES`. The configured `westus2` resource was live-tested
  with `it-IT` on 2026-12-04 using a 1.36-second synthesized Italian phrase: the
  assessment route returned HTTP 200, Azure `Success`, and three parsed word results.
  The local `.env` allowlist now includes `es-MX,it-IT`; deploy that allowlist only to
  environments using a verified resource. No fallback locale is selected.
- The current Azure short-audio Pronunciation Assessment REST endpoint supports at
  most 30 seconds, even though our WAV upload/transcription contract permits up to
  60 seconds. Recordings over 30 seconds therefore need continuous assessment or a
  separately designed approach before the one-minute limit is fully supported.
- Both upload endpoints enforce canonical WAV metadata and at most 60 seconds.
  Body bytes are counted while streaming, including without Content-Length:
  1,930,000 audio bytes plus 32,000 multipart overhead maximum.
- `POST /api/review-speaking` accepts the approved ReviewerInput only, rejecting
  unknown fields recursively. It verifies language/locale/reference consistency,
  text/array/score bounds and configured locale. No URI, Blob or audio is forwarded.
  The reviewer uses gpt-6-luna, medium reasoning, strict structured prose/decision
  output, 2,000 output-token cap, 60-second timeout and `store: false`.
- Review context is capped at 64,000 streamed bytes. Refusals, incomplete/malformed
  outputs and network/provider errors are operational failures, never scores.
  Canonical-target disclosure without a misunderstanding decision is rejected
  when a literal target appears in the prose; semantic compliance also relies on
  the review policy. No model-output filter guarantees semantic compliance.
- Keys are server environment variables, never public Expo variables. Successful
  responses and safe errors use no-store. No route logs or persists attempt data.
  Provider-side retention policies are separate from application storage.

## Follow-up contract (6g)

`POST /api/followup-speaking` accepts `{ attempt, summary, messages, question }`.
`attempt` is the same validated ReviewerInput as the initial review; `messages`
is at most 12 `{ question, answer }` turns. Questions are nonempty and at most
2,000 characters, answers/summary at most 6,000; the same 64 KB streamed request
cap, locale allowlist, rate budget, model/token/timeout limits and no-store rules
apply. Unknown fields, including audio, are rejected. No provider conversation
IDs or server history are created. Conversation text is untrusted model input.

Render `FollowupPanel` only after complete feedback. It resets on attempt changes
and unmount, supports safe retry of a failed question, and caps local turns at 12.
Its original-prompt callback returns a copied PracticeContext, not old audio or
transcripts. The 6h screen must reset its CombinedFeedbackSession and capture
owner (releasing the old WAV), preserve that context, and begin a fresh recording;
never reroll a random translation sentence for this retry. On navigation exit,
unmount the panel and reset/release the attempt. Existing feedback may remain
visible on a follow-up failure; the failed follow-up adds no invented answer.
This is in-memory only, not saved history. Mocked session/route tests are not
manual keyboard, screen-reader, device, or paid-provider verification.

## Release gates / cost controls

The existing shared per-instance request cap applies to all three endpoints
(default 30/minute, configurable up to 120). Together with duration/body/token
caps this bounds spend per instance, **not aggregate distributed spend**. Public
release requires hosting-level distributed rate limits, authentication/abuse
controls and provider project budgets; do not claim this in-memory limiter is a
production global budget. Set the HTTPS API origin and server secrets in hosting,
not client bundles. Configure provider retention settings separately.

Two short synthesized Italian audio requests were sent to the configured Azure Speech
resource for locale and route verification; no user recording was sent. OpenAI model entitlement,
current per-request prices, provider retention settings and distributed hosting
limits remain deployment/6i verification gates. Neither this test nor mocked tests
verify those account-specific facts. Existing 30-second lesson capture is unchanged;
standalone 60-second capture and client reviewer integration are 6h.
