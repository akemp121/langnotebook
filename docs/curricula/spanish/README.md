# Spanish Curriculum

## Status

The provisional beginner core has an agreed structure of **30 chapters**, planned at about 15 minutes each (roughly 7.5 hours total). This is a manageable foundation, not a promise of fluency. See [chapter-map.md](chapter-map.md).

The map captures the learner’s preferences: explain how sentences are built, show useful verb forms across persons early, teach question words early, and introduce high-value function words/connectors throughout. Individual explanations, activities, examples, and source references will be developed and checked chapter by chapter. No app lessons have been implemented.

## Materials

Original sources and provenance are kept in [`materials/spanish/`](../../../materials/spanish/), including `SOURCES.md`. Cite selected source locations (FSI volume/unit/page, frequency-list entries, Tatoeba sentence IDs); do not copy full source datasets into the app.

## Decisions to confirm during lesson design

- Spanish variety and pronoun policy. Current working direction: broadly Latin American usage, with *vosotros* labeled as a Spain variant; confirm before authoring examples.
- Specific content, ordering adjustments, and time allocation after source mapping.

## Working files

- `chapter-map.md` — agreed high-level sequence; lesson-specific source maps live in each lesson file.
- `lessons/NN-<chapter-slug>.md` — one canonical design record per lesson, filled in and reviewed step by step.
- `vocabulary-ledger.csv` — cumulative high-frequency vocabulary, parts of speech, first introduction, reuse, and sources.
- This README tracks lesson status and links each lesson file as work proceeds.

## Lesson progress

Track curriculum-design approval independently from app implementation. An approved
design does not mean its lesson is available in the app. App lesson modules belong
in `src/lessons/spanish/`; see the [authoring guide](../../lesson-authoring.md).
App-implementation status covers bundled learner-facing content and catalog
registration, not functional practice, audio, AI, scoring, or persistence.

Update the two status columns independently:
- **Curriculum-design status:** `Not started`, `In progress`, or `Approved` based
  on review of the canonical lesson design record.
- **App-implementation status:** `Not implemented`, `In progress`, or
  `Implemented`. Mark a lesson implemented only when its approved learner-facing
  content is in a module under `src/lessons/spanish/` and registered in the app
  catalog and lesson order. Design approval alone does not change this status.

| Chapter | Lesson file | Curriculum-design status | App-implementation status |
| --- | --- | --- | --- |
| 1. Spanish sounds and spelling | [01-spanish-sounds-and-spelling.md](lessons/01-spanish-sounds-and-spelling.md) | Approved (steps 1–7 complete) | Not implemented |
| 2–30 | — | Not started | Not implemented |

The ledger tracks Chapter 1 target words with frequency evidence, source references, and usage notes; planned reuse in later lessons remains to be assigned. Chapter 1 has passed its curriculum-design review and is marked approved in its lesson file. A reviewed pronunciation model for all practice words remains a prerequisite for app implementation. See the [pronunciation source review and blocked playback decision](lessons/01-pronunciation-models.md): a candidate TTS source is documented, but final clips have not been generated/listened to and all three practices explicitly remain gated. Activities are curriculum specifications, not implemented app behavior.
