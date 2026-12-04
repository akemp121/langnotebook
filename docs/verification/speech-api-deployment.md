# Speech API routes and deployment configuration

Implementation status: the two Expo Router server routes are implemented and locally mocked. No server host, provider secrets, Azure locale allowlist, or live provider calls are configured in this repository.

## SDK 58 routing decision

`package.json` uses Expo SDK `~58.0.23` and Expo Router `~58.0.30`. SDK 58 supports Expo Router API routes. The exact versioned API-route URL `https://docs.expo.dev/versions/v58.0.0/router/web/api-routes/` returned 404 during implementation; the versioned SDK 58 Router and Server references plus the current API Routes guide confirm the behavior. SDK 58 requires `web.output: "server"` (or static output with API routes explicitly enabled). This app selects server output, which enables the API handlers by default.

`app.config.js` adds `web.output: "server"` and configures Expo Router's `origin` from `EXPO_PUBLIC_API_ORIGIN`. In development the origin is omitted so the Expo dev server handles relative API requests. Production config fails unless a deployed HTTPS origin is provided. Set the same origin in native build and server deployment configuration; this project does not yet select a hosting provider or hostname. The build serves the Expo Router server bundle, not only static assets.

References:

- [Expo Router API Routes](https://docs.expo.dev/router/web/api-routes/)
- [Expo SDK 58 Router reference](https://docs.expo.dev/versions/v58.0.0/sdk/router/)
- [Expo SDK 58 Server reference](https://docs.expo.dev/versions/v58.0.0/sdk/server/)
- [SDK 57 → 58 Router migration](https://docs.expo.dev/router/migrate/sdk-57-to-58/)

## Routes

- `POST /api/transcribe`: multipart `audio` (WAV) and `language=es`; validates PCM WAV structure/metadata; forwards to OpenAI `/v1/audio/transcriptions` using `gpt-transcribe`; returns only `{ "text": string }`.
- `POST /api/assess-pronunciation`: multipart `audio`, non-empty `referenceText`, and a configured `locale`; validates the WAV and locale allowlist; calls the Azure Speech short-audio detailed endpoint with HundredMark, Phoneme granularity, and `EnableMiscue: "True"`; returns only the parsed safe subset of overall scores, word accuracy/error types, and phoneme accuracy details.

Both require a mono 16 kHz, 16-bit PCM WAV no longer than 30 seconds and at most 1,000,000 bytes. Malformed input, unknown locale, missing configuration, network/provider errors, and malformed provider output return safe JSON error objects; credentials and upstream payloads are never returned. Optional score fields remain omitted when absent. The routes do not persist or log audio, text, provider payloads, or credentials. Provider credentials are read only from server `process.env`.

A per-handler-module sliding-window cap limits provider calls to 30/minute by default; `SPEECH_API_MAX_REQUESTS_PER_MINUTE` may lower/raise it up to 120. This is defense in depth, not a global or distributed limit: each route/worker instance can have its own counter. Before public deployment configure host-level distributed rate limiting and provider billing/usage caps, along with request-body limits. Audio byte/duration caps are enforced in the handlers as well.

## Server secrets and production setup

Use `.env.example` as a names/placeholders reference. The example selects `es-MX` for the active lesson because the curriculum's current direction is broadly Latin American; verify that locale against the chosen Azure resource and Pronunciation Assessment endpoint before live use. Keep the server `AZURE_SPEECH_SUPPORTED_LOCALES` allowlist and client `EXPO_PUBLIC_AZURE_SPEECH_LOCALE` selection consistent. The server allowlist may contain comma-separated additional verified Spanish locales later; the current lesson UI selects one locale. Configure real `OPENAI_API_KEY`, `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, and the locale allowlist as **server runtime environment/secrets**. Do not put provider keys in `EXPO_PUBLIC_*`, app config, the native bundle, logs, or client requests. Unsupported locales fail closed without fallback.

Set `EXPO_PUBLIC_API_ORIGIN=https://<deployed-host>` only in the Expo production build environment. This is a public server origin, not a credential. The dynamic app config rejects non-HTTPS values and production builds without it. Development can omit it and use the Expo dev server API handlers.

No production deploy, key provisioning, resource-specific Azure locale verification, provider pricing/retention verification, or host-level rate limiting has been performed. Do not treat mocked endpoint tests as service/deployment verification.
