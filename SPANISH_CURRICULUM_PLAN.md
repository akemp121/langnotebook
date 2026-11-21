# Spanish Curriculum Build Plan

Work on **one lesson at a time**, in chapter order. Each lesson targets about 15 minutes. This plan specifies both the work and the file updated at each step. Detailed lesson design is stored in one Markdown file per lesson; no app code is written during curriculum design.

## Completed foundation

- [x] **Set the curriculum file locations.** Planning files live in `docs/curricula/spanish/`; original resources remain in `materials/spanish/`; approved app lessons will later use the bundled TSX/catalog system.
- [x] **Collect and document the sources.** FSI Spanish Basic Volumes 1–4, Wiktionary-derived `frequency.csv`, and Tatoeba English–Spanish pairs are in `materials/spanish/`; provenance is in `materials/spanish/SOURCES.md`.
- [x] **Check FSI text access.** All four PDFs have extractable text. Volume 1 OCR was tested and is imperfect; the original PDF remains authoritative. Do not rerun OCR unless a passage is not legible/extractable.
- [x] **Agree on the high-level chapter sequence.** The 30-chapter proposal and ~15-minute target are in `docs/curricula/spanish/chapter-map.md`.
- [x] **Record the current variety assumption.** Working direction: broadly Latin American Spanish, with *vosotros* labeled as a Spain variant. Confirm before a lesson depends on this choice.

## Files used for every lesson

- `docs/curricula/spanish/README.md` — chapter/lesson status table and decisions still open.
- `docs/curricula/spanish/chapter-map.md` — approved chapter sequence; only change it if the user approves a sequence revision.
- `docs/curricula/spanish/lessons/NN-<chapter-slug>.md` — the complete design record for one lesson, filled in step by step below. It must separate `## Learner-facing explanations` from `## Author/source notes (not shown to learners)`. `NN` is the chapter number, and the slug comes from the chapter map.
- `docs/curricula/spanish/vocabulary-ledger.csv` — cumulative vocabulary tracking: `lemma_or_form`, `part_of_speech`, `frequency_count`, `frequency_rank`, `first_lesson`, `reused_in_lessons`, `variety_or_usage_note`, and `source`.
- `materials/spanish/` — read-only source materials and provenance. Do not edit originals or copy whole datasets into lesson files.

Create the lesson file and vocabulary ledger when starting the first lesson; update the same files as each later lesson is designed. Use exact source references (FSI volume/unit/page; Tatoeba sentence IDs; frequency-list word/row) in the lesson file.

## Repeat these steps for each lesson, in chapter order

Do not start the next lesson until the current lesson is reviewed and approved.

### [x] 1. Set the lesson target and create its file

Read the matching entry in `chapter-map.md`. Create `docs/curricula/spanish/lessons/NN-<chapter-slug>.md` with a `## Target and prerequisites` section. Record chapter number/title, one observable learner outcome, prerequisites, estimated duration (about 15 minutes), and how it builds on the previous lesson. If the mapped topic cannot fit the time or has no clear outcome, propose a split/reorder and get approval before continuing.

**Done when:** the outcome is specific enough to determine both what to explain and what the learner will practice.

### [x] 2. Assemble and record the lesson source packet

Fill `### Source packet` under `## Author/source notes (not shown to learners)` in that lesson file before writing the lesson:

- **FSI:** record volume, unit, page(s), and the relevant concept/pattern. Check the PDF page image whenever extracted/OCR text is uncertain.
- **Frequency list:** record candidate high-frequency words, part of speech, count/rank, and their role in the outcome. Prefer useful high-frequency items and vocabulary already taught; do not force unsuitable words into examples.
- **Tatoeba:** record candidate pair IDs and English/Spanish text. Check translation, naturalness, level, and variety; reject unsuitable pairs and quarantine malformed rows. Note attribution requirements.
- **Gaps or conflicts:** record anything the sources do not establish, disagree on, or require another reference to settle.

**Done when:** every intended sourced claim/example has a traceable location, selected vocabulary is justified, and gaps are visible before drafting.

### [x] 3. Lay out the lesson sequence and timing

Fill `### Notebook sequence` under `## Author/source notes (not shown to learners)` in the lesson file as an ordered list of blocks. For each block, specify its purpose, content focus, and estimated minutes; mark each as explanation, correct worked/model example, or application activity. **Teach and model the correct pronunciation/pattern before asking the learner to apply it.** Put explanations and correct examples before the related activities; do not use cold-start pronunciation attempts, unscored warm-ups, or diagnostic quizzes as activities. For each activity, point back to the explanation/model that prepares the learner for it. Use a progression that fits the outcome, not a forced template.

**Done when:** every activity follows teaching and a correct model of the material it tests, the order teaches the outcome rather than presenting disconnected phrases, and the total planned time is about 15 minutes.

**Review gate A:** show the target, source packet, and notebook sequence for review before writing polished explanations or activity details.

### [x] 4. Draft explanations and examples

Write the actual lesson copy in `## Learner-facing explanations`. Address the learner directly in simple, conversational English, as a helpful tutor would. Explain the idea with clear examples before asking the learner to apply it. Use everyday words; omit source names, citations, editorial caveats, and unnecessary grammar terminology. When a term is useful, define it in plain language. Show relevant verb forms side by side by person and explain pronoun use when needed. Introduce and reuse high-frequency words naturally.

Keep evidence separate in `## Author/source notes (not shown to learners)`, under `### Source-grounded explanation notes`. Put source citations next to the claims/examples they support, record original examples as such, and keep technical details, OCR uncertainty, dialect caveats, and unresolved issues here—not in learner copy. Check spelling, accents, agreement, translation, and variety against cited sources; do not copy FSI explanations verbatim.

**Display rule:** only reviewed learner-facing text is eligible for the app lesson. Citations, source packet, sequence notes, vocabulary tracking, answer keys, and author/agent guidance are not rendered. Keep those notes available as separate grounding context for a future help agent.

**Done when:** learner copy is friendly and easy to follow, examples demonstrate the point, and every factual claim is traceable in the non-visible source notes or clearly marked for resolution.

### [x] 5. Specify each activity and its answers/feedback

Fill `### Activity specifications` under `## Author/source notes (not shown to learners)` in the same lesson file. Choose formats based on the outcome; possible types include listening/sound discrimination, classification, matching, word ordering, gap-fill, form selection, sentence construction, transformation, translation, dialogue, recall, or open response. Every activity must require the learner to **apply something just taught** and provide **useful feedback** (for example, a correct answer with rationale, a targeted correction, or a retry). If either application or feedback is missing, redesign or remove the activity. For every activity, record its location, the preceding explanation/model, learner instructions, prompt/data, expected answer(s), acceptable variants, answer rationale, and feedback behavior. Do not ask learners to guess or pronounce material before they have been shown the correct way.

**Speaking default:** include at least one speaking/role-play activity after a correct pronunciation/model has been presented when oral production can serve the outcome; otherwise record why it is not applicable. In `### Activity specifications`, specify the scenario, prompt, communicative goal, acceptable responses/variants, feedback scope, and handling of transcription uncertainty or learner corrections. Feedback may address meaning and the lesson target; do not promise reliable accent scoring. This is a curriculum specification only—AI/audio implementation comes later.

**Done when:** every activity has both an application target and a useful feedback response, follows the relevant teaching/model block, and a reviewer can tell what counts as success and why.

### [x] 6. Update the cumulative vocabulary ledger

After selecting lesson vocabulary, add or update rows in `docs/curricula/spanish/vocabulary-ledger.csv`. Record lemma/form, POS, source frequency count/rank, first lesson, later lesson reuse, usage/variety notes, and source reference. In the lesson file’s `### Vocabulary contribution` section under author/source notes, list the new/reused items and explain how they support this lesson. Track inflections separately only when useful for learning; preserve lemma and POS distinctions.

**Done when:** the ledger shows what is introduced and where high-value vocabulary recurs, without requiring every lesson to force a fixed number of words.

### [ ] 7. Review, revise, and record approval

Complete `### Review and approval` under author/source notes in the lesson file. Check source alignment, grammar and translations, activity answers/variants, variety and attribution, prerequisites, vocabulary load, sequence, and realistic timing. Confirm that correct pronunciation/patterns are explained and modeled before any activity applies them, every activity provides both application and feedback, and no citations, source names, editorial notes, or unexplained jargon have leaked into learner-facing copy. Note corrections and unresolved questions; resolve them or label them before approval. Review as a learner would, confirming there are no unexplained forms or phrases that the lesson expects the learner to infer.

After user approval, mark the lesson **Approved** in its file and update that chapter’s status in the table in `docs/curricula/spanish/README.md` (include the lesson-file link). Only then proceed to the next chapter.

**Done when:** the user approves a traceable, paced lesson whose explanations and activities support its outcome.

## Later app implementation

Only after the lesson designs are approved should selected content be implemented in the existing bundled TSX lesson/catalog system. Functional activities, AI/audio services, persistence, and personalization are separate work; design documents must not imply those features already function.
