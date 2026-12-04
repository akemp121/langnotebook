# Standalone translation and combined feedback (6e)

## Sourcing decision

Use a **bundled, reviewed subset**, not runtime Tatoeba searches. Tatoeba's
[downloads page](https://tatoeba.org/en/downloads) provides bilingual pair exports
and sentence/link exports, including English–Spanish and English–Italian selection.
Availability of an export is not evidence that every pair is correct or suitable.
The [FAQ](https://en.wiki.tatoeba.org/articles/show/faq) describes attribution.
Text downloads are identified as CC BY 2.0 FR; audio has separate licenses and is
not used here. Preserve the license URL https://creativecommons.org/licenses/by/2.0/fr/,
Tatoeba credit, sentence links/IDs, contributor credit where available, and modification
notices with each imported pair. Show attribution alongside the English prompt;
never expose the target through an attribution label before feedback.

No corpus has been imported or quality-reviewed in this slice. Random selection
must remain unavailable until 6h imports reviewed pairs for both languages. Do not
invent Tatoeba IDs or silently substitute generated sentences. Review direct links,
correct language, faithful meaning, natural contemporary wording, punctuation,
length and suitability; reject offensive/private, ambiguous, malformed, duplicate,
and context-dependent entries. Record review date, contributor credits, source
snapshot and any changes in the eventual bundle. Runtime has no Tatoeba dependency.

## Shared contract

`src/speaking/combinedFeedback.ts` supplies the text-only review policy and an
injectable ephemeral session. The screen (6h) must show only English before the
attempt, never a target answer. Transcription remains editable confirmation, not
feedback. Azure uses that confirmed text, not the Tatoeba target. The reviewer gets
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
Screen integration and provider validation remain 6f/6h, not live verification.
