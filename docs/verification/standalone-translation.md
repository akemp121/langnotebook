# Standalone translation and combined feedback (6e)

## Sourcing decision

Use a **bundled, reviewed subset**, not runtime Tatoeba searches. `src/speaking/tatoebaPairs.ts` now contains 50 hand-selected English–Spanish and 50 English–Italian sentence pairs from `materials/spanish/Sentence pairs in English-Spanish - 2026-11-20.tsv` and `materials/italian/Sentence pairs in English-Italian - 2026-12-04.tsv`. The source exports remain in `materials/`; only the small prompt bundle ships with the app. Selection emphasizes common everyday exchanges (greetings, introductions, directions, food, help, and basic conversation) and avoids the raw export's duplicates and long/context-heavy examples. This is a practical curated starter set, not a claim of independent native-speaker certification.

Tatoeba text is identified as CC BY 2.0 FR; audio has separate licenses and is not used. The [FAQ](https://en.wiki.tatoeba.org/articles/show/faq) describes attribution. Each bundled pair retains both sentence IDs and direct sentence links; the screen credits Tatoeba and links the license at the English prompt without showing the target. The pair exports do not contain contributor usernames. License: https://creativecommons.org/licenses/by/2.0/fr/. No runtime Tatoeba dependency is used. The source and target are semantic references; the English prompt is the only sentence shown before the attempt.

## Shared contract

`src/speaking/combinedFeedback.ts` supplies the text-only review policy and an
injectable ephemeral session. The screen shows only English before the attempt;
Tatoeba source attribution does not expose the target answer. Transcription remains
editable confirmation, not feedback. Azure uses that confirmed text, not the Tatoeba target. The reviewer gets
original transcript, separate confirmed text, semantic reference and parsed Azure
feedback, never audio. Meaning-preserving alternatives are accepted. A structured
misunderstanding decision gates the separate canonical example. The server reviewer
adapter (6f) must enforce the policy: prose must not leak the target otherwise.

Only `complete.feedback` may render assessment/review. Pending stages and failures
contain no partial feedback. Errors name the failed service with safe retry copy;
confirmation retry reruns assessment and review on the same clip; transcription
retry calls start again. Reset/exit discards text/context and ignores late results;
the capture owner still releases the recording. Word numeric scores stay behind
the 6d/6h disclosure interaction; do not render an always-visible score table.
The bundle, random selection, prompt attribution, target-reference handling, and screen tests are implemented. Full platform/provider verification remains 6i; tests do not independently verify every translation with a native speaker.
