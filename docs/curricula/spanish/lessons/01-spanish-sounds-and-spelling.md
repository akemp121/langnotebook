# Chapter 1 — Spanish sounds and spelling

## Target and prerequisites

- **Learner outcome:** Given a short set of familiar Spanish words, read them aloud using core Spanish letter–sound correspondences and written stress cues.
- **Prerequisites:** None; assume the learner can read English but has no prior Spanish knowledge.
- **Estimated duration:** About 15 minutes.
- **Connection to the next lesson:** Prepare the learner to read the Spanish words used while learning how sentences are built in Chapter 2.
- **Scope boundary:** Focus on useful spelling-to-sound patterns and stress for reading simple words. Do not attempt exhaustive phonetics, perfect accent imitation, or every regional pronunciation difference in this first lesson.

## Source packet

### FSI Basic — explanation and pronunciation evidence

Use the original student-text PDFs as the authority; printed page labels below are the book's pagination.

- **Volume 1, Introduction, pp. 0.3–0.4:** rationale for prioritizing pronunciation early, English-speaker pronunciation challenges, and a warning that sound realizations vary by region. Use as course-design context, not as a lesson rule to copy wholesale.
- **Volume 1, Unit 1, §1.1 “Basic Sentences—Useful phrases,” p. 1.1 onward:** includes short phrases such as *Buenos días*. Candidate source for words/phrases to read aloud.
- **Volume 1, Unit 1, §1.2 “Drills on Pronunciation,” §1.21 weak-stressed vowel contrasts (starts p. 1.6), and §1.22 “The stress system in Spanish” (listed at p. 1.16):** directly relevant to vowels and stress. Select only a small beginner-appropriate piece; the full drills exceed this lesson's scope.
- **Volume 1, Unit 2, §2.2 pronunciation drills (starts p. 2.8), including §2.23 /r/ and /rr/ (p. 2.15), §2.24 vowel nuclei (p. 2.18), §2.27 /h/ and related consonant contrasts (p. 2.23 onward), and §2.28 nasals/palatals (p. 2.27):** optional references for particular sound/letter examples, not a commitment to cover all these topics in Chapter 1.

The FSI student texts describe an instructor/imitation-based course and refer to recordings, but the provided files are text only. Do not imply that the source material provides usable audio.

### Frequency-list candidates (not yet selected for teaching)

Ranks below are row positions in `materials/spanish/frequency.csv` (sorted by count). Counts and POS come from that file. These are candidates for sound/spelling exemplars; selection belongs to the later lesson-design steps.

| Rank | Entry | POS | Count | Possible relevance |
| ---: | --- | --- | ---: | --- |
| 18 | *tú* | pronoun | 4,822,239 | Written accent; contrast with unaccented *tu* only if useful and properly explained. |
| 21 | *qué* | pronoun | 4,351,664 | Acute accent and question form. |
| 32 / 35 | *si* / *sí* | conjunction / pronoun | 2,676,145 / 2,459,145 | Accent distinction; potentially a compact orthographic example. |
| 36 / 65 | *como* / *cómo* | conjunction / adverb | 2,404,116 / 935,449 | Accent distinction; include only if the difference is in scope. |
| 72 | *día* | noun | 850,540 | Written accent and vowel sequence. The `usage` field also lists plural and unaccented variants; preserve standard spelling. |
| 91 | *casa* | noun | 706,292 | Common short word for basic letter/sound examples. |
| 111 | *hola* | interjection | 603,263 | Common greeting; useful candidate for silent written *h*. |
| 150 | *niño* | noun | 396,930 | Common word containing *ñ*. |

These frequency counts guide selection, not pronunciation difficulty or a mandate to teach every listed form. The dataset includes POS distinctions and variant/duplicate entries; retain the relevant record rather than merging blindly.

### Tatoeba sentence candidates (not yet approved examples)

The TSV has no header; each four-field row is English sentence ID/text followed by Spanish sentence ID/text. Candidate pairs found in the supplied file:

| English (ID) | Spanish (ID) | Possible use |
| --- | --- | --- |
| “Hello!” (`373330`) | *Hola.* (`431975`) | Short greeting; potential *h* example. |
| “What?” (`36088`) | *¿Qué?* (`461022`) | Short item with written accent and question marks. |
| “Good morning.” (`2258234`) | *Buenos días.* (`2258235`) | Phrase with an accented vowel; also appears in FSI Unit 1. |
| “I don't know.” (`349064`) | *No sé.* (`376608`) | Short phrase with an accented form; meaning/grammar may be beyond this lesson, so use only as a pronunciation example if appropriate. |

These are candidates only. Check naturalness, translation, variety, level, and attribution before using them; do not teach sentence grammar in this lesson merely because a pair is available. Two malformed rows in the supplied TSV should remain excluded from selection.

### Gaps to resolve during lesson design

- The cited FSI sections support pronunciation practice and stress, but do not provide a simple, complete alphabet/orthography reference for a beginner lesson. Before drafting that explanation, either narrow the target to the FSI-supported sound/stress focus or add a suitable authoritative reference for Spanish letter names and spelling-to-sound rules.
- `materials/spanish/SOURCES.md` links to Tatoeba but does not yet record its specific license/attribution terms. Verify those before incorporating sentence pairs into reusable curriculum content.
- Check each selected FSI passage and extracted text against the original PDF page image where OCR/layout is uncertain.

## Notebook sequence

Planned duration: **15 minutes**. The words below are examples from the source packet, not a final selection. Keep the lesson focused on decoding and reading a short set aloud; do not attempt an exhaustive alphabet or phonetics survey.

| Order | Block type | Purpose and content focus | Time |
| ---: | --- | --- | ---: |
| 1 | Activity — warm-up | Invite the learner to try reading a few familiar-looking words (candidate set may include *hola, casa,* and *día*); surface English-based guesses without scoring them. | 1 min |
| 2 | Explanation | Introduce the core sound-to-spelling anchors needed for the lesson: Spanish vowel consistency plus a small, verified set of useful letter/sound examples. Final choices depend on an authoritative spelling reference. | 4 min |
| 3 | Activity — guided decoding | Have the learner map written letters to syllable-sized sound chunks, then read a few short words with support. | 3 min |
| 4 | Explanation / worked example | Explain how to identify the stressed syllable and use a written accent mark as a cue; demonstrate on a small set of words. The exact rules and examples require source verification. | 3 min |
| 5 | Activity — stress check | Have the learner identify or mark the stressed syllable/accent cue, then read the word aloud. | 2 min |
| 6 | Activity — speaking | Short oral-production check: read a few selected words or a very short phrase aloud. Later activity design will specify the prompt and feedback; do not promise accent scoring. | 1.5 min |
| 7 | Recap / retrieval | Ask the learner to recall the key decoding/stress cues and apply one to a fresh short word. | 0.5 min |

The planned times total 15 minutes. The sequence uses candidates such as *qué* or *Buenos días* only if they fit the verified rules and do not introduce distracting sentence grammar. The speaking block needs an appropriate pronunciation model; the supplied FSI student texts do not include audio, so this must be addressed when the activity is specified.

**Gate A status:** sequence recorded for user review. Do not draft polished explanations or detailed activity specifications until the outcome, source packet, and sequence are approved. The alphabet/orthography source gap identified above remains open.
