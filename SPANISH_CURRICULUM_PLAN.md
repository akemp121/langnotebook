# Spanish Curriculum Build Plan

Build and approve **one lesson at a time**, in chapter order. Each lesson is designed as a roughly 15-minute notebook experience. This document is the working checklist; detailed lesson drafts and citations belong in `docs/curricula/spanish/lessons/<lesson-id>.md`. No app code is part of this phase.

## Completed foundation

- [x] **Set the content workflow location.** Planning/review documents live in `docs/curricula/spanish/`; source files remain under `materials/spanish/`; approved app content will later use bundled lesson modules and the existing catalog.
- [x] **Collect the initial sources.** FSI Spanish Basic Volumes 1–4, Wiktionary-derived `frequency.csv`, and English–Spanish Tatoeba pairs are present. `materials/spanish/SOURCES.md` records provenance.
- [x] **Check that FSI text is extractable.** All four PDFs already contain extractable text. Volume 1 OCR was tested; OCR is imperfect, so the original PDF remains authoritative. Do not redo OCR unless a specific passage cannot be extracted/read.
- [x] **Agree on the provisional chapter map.** The 30-chapter, approximately 15-minute core is in `docs/curricula/spanish/chapter-map.md`. It prioritizes sentence construction, person-by-person verb forms, early question words, and repeated teaching of high-value function words.
- [x] **Record the remaining curriculum-level decision.** Working direction is broadly Latin American Spanish, with *vosotros* noted as a Spain variant. Confirm this before it affects a lesson’s forms or examples.

## Repeat for each lesson, in order

Do not draft the next lesson until the current lesson passes the review and is approved.

### 1. Set the lesson target

Use the approved chapter map to record the lesson ID/title, place in sequence, prerequisite knowledge, and **one main learner outcome**. Identify what the learner should understand or be able to say/do by the end. Keep the target achievable in about 15 minutes; split an overloaded topic rather than cramming it in.

**Record:** outcome, prerequisites, approximate time, and how this lesson connects to earlier/later lessons.

### 2. Gather lesson-specific source evidence

Create a short source packet before writing explanations or examples:

- **FSI:** identify the relevant volume, unit, and page(s). Use it to ground the grammar explanation, sequencing, and patterns. Verify extracted text against the PDF image when OCR is uncertain.
- **Frequency list:** select useful high-frequency words/forms that fit the outcome. Record the exact row/word, part of speech, count/rank, and why it belongs here. Prefer reusing appropriate words from earlier lessons; do not force an awkward word just to hit a rank.
- **Tatoeba:** find candidate English–Spanish pairs for examples or practice. Record sentence IDs and both texts; check that the translation is accurate, natural, level-appropriate, and suitable for the chosen variety. Quarantine malformed rows and reject unsuitable examples. Preserve required attribution.
- **Gaps/conflicts:** note claims the sources do not support, disagree on, or leave unclear. Flag a need for another reference instead of inventing certainty.

**Record:** source locations/IDs, chosen and rejected examples, vocabulary selections, rights/attribution notes, and unresolved questions. Use source references rather than copying whole datasets into the lesson draft.

### 3. Approve the high-level lesson sequence

Before writing full prose, sketch the lesson from start to finish as ordered notebook blocks. For every block, state its purpose and approximate time. Show where explanations stop and activities begin; alternate explanation and practice where useful. Include a brief recap or retrieval moment if it fits.

A sequence may use patterns such as:

`context/prior knowledge → explanation → worked example → supported practice → explanation/contrast → production practice → recap`

Choose the sequence that teaches this outcome; this is a guide, not a rigid template. Keep the full lesson within the time budget.

**Review gate A:** approve the outcome, source packet, and block/activity placement before polishing the lesson text.

### 4. Write and source-check explanations and examples

Write concise English explanations for the intended learner. Build from known sentence structure to the new pattern; show useful verb forms side by side across persons when relevant. Explain why examples have their forms, not just what phrase to memorize. Introduce high-frequency function words where they naturally help build or connect sentences, then reuse them later. Label regional or context-sensitive meanings (for example, *ya* or *ahorita*) rather than implying a single universal translation.

For every grammar claim and target-language example, add a source reference or mark it as an original example. Check Spanish spelling, accents, agreement, translation, variety, and any OCR-derived text against the source. Avoid copying source explanations verbatim.

### 5. Choose activities that test the outcome

Select any activity format that directly practices the lesson target, not a fixed exercise quota. Options include sound/listening discrimination, classification, matching, word ordering, gap-fill, form selection, sentence construction, transformation, translation, dialogue, recall, and open-ended speaking. Use supported practice before less-scaffolded production when appropriate. Specify correct answers and acceptable alternatives; explain why an answer works.

**Speaking default:** include at least one speaking/role-play activity when the lesson has a meaningful oral outcome. If speaking is not appropriate, state why. For an AI-speaking activity, document:

- learner scenario, prompt, and expected communicative goal;
- sample acceptable responses and likely valid variants;
- what feedback should cover (meaning and lesson grammar/vocabulary; do not promise reliable accent scoring);
- how transcription uncertainty or a learner correction is handled.

Curriculum design specifies the activity; AI, audio, and interaction implementation happen later.

### 6. Check vocabulary reuse and lesson fit

Check that selected frequency words support the outcome and that useful words recur across lessons instead of appearing once and disappearing. Maintain a simple vocabulary ledger in `docs/curricula/spanish/outcomes-and-evidence.md` (or its interim source tracker): word/lemma, part of speech, frequency evidence, first lesson, later reuse, and regional notes. Check the lesson’s reading/practice load, estimated duration, prerequisite order, and content density.

### 7. Review and revise the complete lesson draft

Review the lesson as a learner would. Verify the explanation against the source packet; check examples and answer keys independently; check activity instructions, response variants, source attribution, and pacing. Look for unexplained forms, vocabulary introduced before it is needed, and examples that do not actually demonstrate the rule. Record unresolved issues explicitly.

**Review gate B:** the lesson is ready only when sources and examples are traceable, the outcome is taught and practiced, timing is plausible, and factual/linguistic uncertainties are resolved or labeled. Get user approval before moving on.

### 8. Save the approved lesson and update tracking

Save the complete approved design in `docs/curricula/spanish/lessons/<lesson-id>.md`, including the outcome, source packet, ordered block sequence, explanation draft, activity specifications/answers, vocabulary ledger updates, timing, and open issues. Mark the chapter/lesson status in `README.md` or a small progress table. Then begin the next lesson using steps 1–8.

## Per-lesson completion checklist

- [ ] One clear, appropriately scoped outcome and prerequisites.
- [ ] FSI explanation/pattern references and verified examples recorded.
- [ ] High-frequency vocabulary selected intentionally and tracked for reuse.
- [ ] Tatoeba candidates checked and cited by sentence ID, or reason for not using them recorded.
- [ ] Ordered notebook blocks and activity locations approved before prose is finalized.
- [ ] Activity type(s), expected answers, valid variants, and feedback specified.
- [ ] Speaking activity included when appropriate; otherwise rationale recorded.
- [ ] Timing, explanation, source accuracy, dialect, and attribution reviewed.
- [ ] User approves the lesson before work proceeds to the next one.

## Later implementation

After the curriculum lessons are designed and approved, implement the selected content in the existing bundled TSX lesson/catalog system. Functional activities, AI/audio services, persistence, and learner personalization are separate implementation work; lesson plans must not imply these previews already function.
