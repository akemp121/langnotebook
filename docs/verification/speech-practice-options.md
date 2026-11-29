# Speaking-practice architecture research

Research snapshot: 2026-11-28. Prices, model availability, retention settings, and API formats change; verify them again before choosing/deploying a provider.

## Product decisions recorded

- The speaking feature must provide **B: qualitative, actionable pronunciation feedback**, not just a transcript. **A: an editable transcript and target-word recognition result** is also useful, especially for future free-response prompts and sentences.
- **C is not the goal:** do not expose numeric pronunciation/accent grades or claim calibrated phoneme-level diagnosis. A general audio model's judgment is coaching, not a measurement.
- Cloud processing is approved. All app platforms—web, iOS, and Android—must have a speaking path; a platform/service failure must be clearly communicated, not silently treated as a bad attempt.
- Do not penalize legitimate regional Spanish. A short isolated word is insufficient evidence to identify a dialect; only mention a *possible* variety when the sample and model support it, and never present that label as a correctness judgment.
- Reuse should be a small configured speaking-practice component and an injectable provider boundary—not a general activity framework. This lesson remains fixed-target word practice; future lessons may configure open-ended sentence prompts and principle-specific review criteria.
- Keep app/backend request state and logs free of audio/transcripts. Cloud providers necessarily process the submitted clip and may have their own documented abuse/security retention; disclose the selected provider's current policy. Never promise zero retention unless the selected endpoint/settings establish it.

## Candidate comparison

| Candidate | What it can do for this feature | Indicative published cost at research time | Limitations / data considerations |
| --- | --- | --- | --- |
| **OpenAI `gpt-audio-1.5`** | Direct audio-input model through Chat Completions can be prompted to return a transcript and qualitative feedback (candidate for B). | Listed audio input: $32 per 1M audio tokens; billing for a short clip depends on its tokenization, so benchmark actual requests. | This is not a dedicated calibrated Spanish pronunciation assessor. Validate qualitative feedback against human reviewers. Chat Completions is not used for model training by default; default abuse-monitoring retention is up to 30 days, with ZDR eligibility subject to account/endpoint limits. The project owner's API key must remain server-side. |
| **OpenAI `gpt-transcribe`** | Dedicated Spanish-capable file transcription for A; useful baseline for editable transcript and fixed-target recognition. | $0.0045 per audio minute. | Transcript alone cannot judge how the learner formed sounds or provide B. A text-only reviewer after transcription must not pretend to have heard the recording. OpenAI documents no abuse-monitoring/application-state retention for its transcription endpoint in the current data-control table; recheck before use. |
| **Groq Whisper Large V3 Turbo** | Very low-cost transcript baseline for A; endpoint is OpenAI-compatible. | $0.04 per audio hour on Developer; free plan has organization-level quotas (published 20 requests/minute, 2,000/day, 2 hours of audio/hour and 8 hours/day). | Transcription only; another audio-capable evaluator is needed for B. Groq says inference data is not retained by default, but may be logged up to 30 days for reliability/abuse monitoring unless ZDR is enabled. Free quotas are not an availability guarantee. |
| **OpenRouter transcription models** | One API can expose multiple transcription models; Whisper Large V3 Turbo was listed at about $0.00018/minute. | Provider/model/route-dependent and subject to change. | Transcription remains A, not B. The model provider receives audio; retention and routing differ by provider. Do not allow unreviewed fallback/routing for voice data. |
| **Azure Speech Pronunciation Assessment** | Dedicated assessment for `es-ES` and `es-MX`, including word/phoneme assessment results. | Usage-based Speech pricing; verify current region and account rates. | Designed for the numeric/phoneme-level C direction that the owner does not want surfaced. Spanish phoneme labels/prosody support have limitations. Not the initial recommendation. |

**Current direction, not a final provider selection:** prototype/evaluate direct OpenAI audio input first because the owner has an OpenAI API key and wants B. Compare it against an OpenAI transcription-only baseline and a Groq/OpenRouter transcript baseline for A. Select a provider only after checking the owner's actual model access, qualitative-feedback quality, Spanish behavior, cost per attempt, file-format support, retention settings, and all-platform reliability. If an evaluator cannot reliably give B, do not manufacture sound-specific corrections from its transcript.

## Platform and security implications

- The project is Expo SDK 58 with `expo-audio` installed. The versioned [SDK 58 Audio docs](https://docs.expo.dev/versions/v58.0.0/sdk/audio/) document `useAudioRecorder` on Android, iOS, and web. Web recording needs a secure context; browser MIME/encoding and native recording formats can differ. Validate the actual output/upload formats and normalize server-side if required.
- Any call to OpenAI/Groq/OpenRouter must go through a server-side endpoint. A secret embedded in an Expo web/mobile bundle is extractable. The repository currently has no configured speech API/backend; the deployment/secret-hosting target is a task 5 decision, not something the client can safely guess.
- Use learner-initiated recording only; release the recorder on stop, cancel, route exit, permission denial, and exceptions. Delete temporary local audio after upload/result/cancel. Never persist audio/transcripts in app storage, logs, analytics, or backend application storage. Apply request size/time limits and rate/cost controls on the server.
- Distinguish a cloud reviewer’s uncertainty/service failure from a learner error. Validate the provider output against a strict typed schema. Keep transcript/result classification separate from qualitative feedback. For this lesson compare the whole word without stripping `ñ`/written accents; never declare a dialect incorrect because transcription differed.

## Source links

- OpenAI [audio chat completions](https://developers.openai.com/api/docs/guides/audio-chat-completions), [`gpt-audio-1.5`](https://developers.openai.com/api/docs/models/gpt-audio-1.5), [speech-to-text](https://developers.openai.com/api/docs/guides/speech-to-text), [pricing](https://platform.openai.com/pricing/), [data controls](https://developers.openai.com/api/docs/guides/your-data), and [API key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety).
- Groq [speech-to-text/pricing](https://console.groq.com/docs/speech-to-text), [rate limits](https://console.groq.com/docs/rate-limits), and [data handling](https://console.groq.com/docs/your-data).
- OpenRouter [speech-to-text models](https://openrouter.ai/collections/speech-to-text-models), [privacy](https://openrouter.ai/privacy/), and [provider routing/ZDR](https://learn.openrouter.ai/courses/control-routing/provider-selection).
- Microsoft [Spanish pronunciation assessment support](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=speaker-recognition) and [assessment capabilities/limitations](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment).
