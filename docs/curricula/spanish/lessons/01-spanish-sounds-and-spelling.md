# Chapter 1 — Spanish sounds and spelling

## Target and prerequisites

- **Learner outcome:** Given a short set of familiar Spanish words, read them aloud using core Spanish letter–sound correspondences and written stress cues.
- **Prerequisites:** None; assume the learner can read English but has no prior Spanish knowledge.
- **Estimated duration:** About 15 minutes.
- **Connection to the next lesson:** Prepare the learner to read the Spanish words used while learning how sentences are built in Chapter 2.
- **Scope boundary:** Focus on useful spelling-to-sound patterns and stress for reading simple words. Do not attempt exhaustive phonetics, perfect accent imitation, or every regional pronunciation difference in this first lesson.

## Learner-facing explanations

### Spanish letters give you helpful clues

Many Spanish letters look like English letters, but don’t assume they always sound the same. Listening to a clear Spanish example helps. In *hola*, the **h** is silent. In *casa*, **c** has a k-like sound. **Ñ** is its own letter and sound, as in *niño*.

Spanish has five vowel letters: **a, e, i, o, u**. Try to keep each vowel clear throughout the word, even when it is not the strongest part.

### Listen for the strongest part of a word

One part of a word often stands out a little more. In *casa*, say **CA**-sa; in *niño*, say **NI**-ño. As a first guide, words ending in a vowel, **n**, or **s** usually emphasize the part before the last one. Words ending in another consonant usually emphasize the last part.

### A small mark can show where the stronger part goes

In *está*, the last part is strongest: es-**TÁ**. The small mark over **á** helps show that. This is a useful first guide; Spanish has other spelling patterns that we can learn later.

## Author/source notes (not shown to learners)

### Source packet

#### FSI Basic — explanation and pronunciation evidence

Use the original student-text PDFs as the authority; printed page labels below are the book's pagination.

- **Volume 1, Introduction, pp. 0.3–0.4:** rationale for prioritizing pronunciation early, English-speaker pronunciation challenges, and a warning that sound realizations vary by region. Use as course-design context, not as a lesson rule to copy wholesale.
- **Volume 1, Unit 1, §1.1 “Basic Sentences—Useful phrases,” p. 1.1 onward:** includes short phrases such as *Buenos días*. Candidate source for words/phrases to read aloud.
- **Volume 1, Unit 1, §1.2 “Drills on Pronunciation,” §1.21 weak-stressed vowel contrasts (starts p. 1.6), and §1.22 “The stress system in Spanish” (listed at p. 1.16):** directly relevant to vowels and stress. Select only a small beginner-appropriate piece; the full drills exceed this lesson's scope.
- **Volume 1, Unit 2, §2.2 pronunciation drills (starts p. 2.8), including §2.23 /r/ and /rr/ (p. 2.15), §2.24 vowel nuclei (p. 2.18), §2.27 /h/ and related consonant contrasts (p. 2.23 onward), and §2.28 nasals/palatals (p. 2.27):** optional references for particular sound/letter examples, not a commitment to cover all these topics in Chapter 1.

The FSI student texts describe an instructor/imitation-based course and refer to recordings, but the provided files are text only. Do not imply that the source material provides usable audio.

#### RAE — alphabet, letter sounds, and written accentuation

Use the Real Academia Española, *Diccionario del estudiante*, “Ortografía” appendix ([PDF](https://www.rae.es/diccionario-estudiante/docs/ortografia.pdf)); provenance is recorded in `materials/spanish/SOURCES.md`.

- **§1, “Abecedario y uso de las letras,” printed pp. 1515–1519:** alphabet and letter-to-sound information, including *ñ*, *h*, and context-dependent letter values. The letter chart begins on p. 1515; §1.3 “Letra h” is pp. 1518–1519.
- **§3.1, “Reglas generales de acentuación gráfica,” printed p. 1526:** general written-accent rules for agudas, llanas, and esdrújulas.
- **§§3.2.1–3.2.3, printed pp. 1526–1527:** diphthongs, triphthongs, and hiatus. These details are available if needed; avoid teaching the full vowel-sequence system in this short lesson.

#### Frequency-list candidates (not yet selected for teaching)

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

#### Tatoeba sentence candidates (not yet approved examples)

The TSV has no header; each four-field row is English sentence ID/text followed by Spanish sentence ID/text. Candidate pairs found in the supplied file:

| English (ID) | Spanish (ID) | Possible use |
| --- | --- | --- |
| “Hello!” (`373330`) | *Hola.* (`431975`) | Short greeting; potential *h* example. |
| “What?” (`36088`) | *¿Qué?* (`461022`) | Short item with written accent and question marks. |
| “Good morning.” (`2258234`) | *Buenos días.* (`2258235`) | Phrase with an accented vowel; also appears in FSI Unit 1. |
| “I don't know.” (`349064`) | *No sé.* (`376608`) | Short phrase with an accented form; meaning/grammar may be beyond this lesson, so use only as a pronunciation example if appropriate. |

These are candidates only. Check naturalness, translation, variety, level, and attribution before using them; do not teach sentence grammar in this lesson merely because a pair is available. `materials/spanish/SOURCES.md` records Tatoeba's primary CC-BY 2.0 FR terms; check the individual sentence/license details and retain attribution. Two malformed rows in the supplied TSV should remain excluded from selection.

#### Remaining source cautions

- The alphabet/orthography gap is now covered by the RAE reference above. Use its stated sections for exact spelling and written-accent claims; do not extend a simplified beginner rule beyond its scope.
- Check each selected FSI passage and extracted text against the original PDF page image where OCR/layout is uncertain.
- The FSI student texts contain no usable audio. Reviewed MeloTTS models for all four practice words were generated and approved separately; their provenance and distribution decision are documented in `docs/audio/README.md` and `assets/audio/manifest.json`. Never attribute them to FSI.

### Notebook sequence

Planned duration: **15 minutes**. The words below are examples from the source packet, not a final selection. Keep the lesson focused on decoding and reading a short set aloud; do not attempt an exhaustive alphabet or phonetics survey.

| Order | Block type | Purpose and content focus | Time |
| ---: | --- | --- | ---: |
| 1 | Explanation | Introduce Spanish vowel clarity and a small set of verified letter/sound anchors, such as *h* in *hola*, *ñ* in *niño*, and *c* before *a* in *casa*. Avoid a full alphabet lecture. | 4 min |
| 2 | Correct model / worked examples | Present and explain the correct pronunciation of *hola*, *casa*, and *niño*, with syllable cues and a reviewed audio/TTS model. Learners see/hear all practice targets before any activity. | 3 min |
| 3 | Explanation / correct model | Explain the basic default stress pattern and written accent cue; model *casa*, *niño*, and *está*. Defer special cases such as hiatus and diacritical accents. | 3 min |
| 4 | Application activity — guided decoding | Learners apply the taught letter/sound cues to the selected words and receive corrective feedback. | 2 min |
| 5 | Application activity — stress | Learners mark the stressed syllable/accent cue and read the words; give answer explanations and a retry. | 1.5 min |
| 6 | Application activity — AI speaking | Learners repeat the already-modeled words aloud; provide recognition/transcription feedback and a retry, not accent scoring. | 1.5 min |

The planned times total 15 minutes. All activities follow explanations and correct pronunciation models. Keep examples selected from the source packet and avoid using *día* or *qué* to teach accentuation unless their special rules are explicitly in scope. A reviewed pronunciation model for all practice words—not only the AI speaking activity—is a prerequisite for practice; the supplied FSI student texts do not include audio, so models must be supplied separately. This prerequisite is resolved for the app with the owner-approved clips recorded in `assets/audio/manifest.json`.

**Gate A:** The user’s request to proceed to this step is taken as approval of the target, source packet, and sequence.

### Source-grounded explanation notes

### Read Spanish using Spanish sound patterns

Spanish uses a 27-letter alphabet; *ch* and *ll* are written digraphs, not separate alphabet letters. The letter-to-sound relationship is not perfectly one-to-one, so do not assume that a familiar-looking letter always has its English sound. The RAE’s “Abecedario y uso de las letras” describes this and gives the alphabet/letter values (RAE, *Diccionario del estudiante*, “Ortografía,” §1, pp. 1515–1519). FSI also cautions English-speaking learners that familiar symbols do not guarantee identical sounds (FSI, Vol. 1, Introduction, pp. 0.3–0.4).

Use a few clear examples rather than memorizing the whole alphabet here:

- In standard Spanish, written *h* normally represents no sound; the RAE notes exceptions for some foreign words/names (RAE, “Ortografía,” §1.3, pp. 1518–1519). FSI pairs the spelling *hola* with a pronunciation respelling that omits *h* (FSI, Vol. 1, Unit 1, §1.1, pp. 1.1–1.3).
- *Ñ* is a distinct letter, not an *n* with decoration, and represents a distinct sound; see the RAE alphabet chart (RAE, “Ortografía,” §1, p. 1515). It appears in the common word *niño* (frequency list, rank 150).
- In *casa*, *c* before *a* has the /k/ value shown in the RAE letter chart (RAE, “Ortografía,” §1, p. 1515; *casa* is rank 91 in the frequency list).

### Keep vowel contrasts clear, including in weak syllables

The FSI identifies weak-stressed vowels as a common difficulty for English-speaking learners and drills contrasts in that position (FSI, Vol. 1, Unit 1, §1.21, beginning p. 1.6). Keep the vowel quality clear throughout a word instead of letting an unstressed vowel fade toward an English-like reduced sound. The provided FSI text emphasizes listening and imitation; its phonetic “Aid to Listening” is not Spanish spelling (FSI, Vol. 1, Introduction, pp. 0.3–0.4).

### Notice syllable stress and written accents

A word has a prominent syllable. Moving that stress can change meaning; FSI demonstrates stress contrasts and warns that misplaced stress can cause misunderstanding (FSI, Vol. 1, Unit 1, §1.22, pp. 1.16–1.19). For a first reading rule, most polysyllabic words without a written accent mark have penultimate stress when they end in a vowel, *n*, or *s*, and final stress when they end in another consonant. The RAE gives the full general rules and exceptions (RAE, “Ortografía,” §3.1, p. 1526).

A written accent mark helps show stress where Spanish spelling rules require one. Compare *casa* (CA-sa; no written accent, penultimate stress) and *está* (es-TÁ; final stress marked with *á*). The latter appears in FSI Unit 1 (§1.1, pp. 1.1–1.3); both the stress rule and spelling are covered by the RAE’s §3.1. This lesson will teach only the basic pattern; hiatus (*día*) and diacritical accents (*qué*, *tú*) are special cases to defer or label as examples, not derive from the basic rule (RAE, “Ortografía,” §§3.2.1–3.2.3, pp. 1526–1527, and §3.1).

### Learner examples and source-only candidates

The learner-facing copy and activities use *hola*, *casa*, *niño*, and *está*. *Buenos días* and *qué* remain source-packet candidates only; they are not in the learner copy because their written accents involve special cases outside this lesson's target.

Check the original FSI page images for OCR/layout-sensitive details before final approval.

### Vocabulary contribution

New pronunciation/spelling targets for this lesson (frequency data and source details are in `../vocabulary-ledger.csv`):

- *hola* (rank 111), *casa* (rank 91), and *niño* (rank 150): common words used to apply the *h*, *c*, and *ñ* cues.
- *estar*, represented by the form *está* (lemma rank 10; the frequency file reports 2,627,414 uses of this form): used only to apply stress and the written-accent cue. Meaning and conjugation are deferred.
There are no earlier lessons to reuse vocabulary from. Reuse of these items in later lessons is not yet assigned; update the ledger when those lessons are designed. This selection prioritizes useful frequent items without forcing a word into the lesson when it distracts from pronunciation.

### Activity specifications

### Block 4 — Apply letter/sound cues (2 minutes)

- **Pre-teaching:** blocks 1–3 explain the cues and provide a reviewed pronunciation model for every word before this task begins.
- **Type/location:** apply letter/sound correspondences to the modeled words; select the cue and read the word.
- **Prompt/data:** *hola* — *h* has no sound in standard Spanish; *casa* — *c* before *a* has the /k/ value; *niño* — *ñ* is a distinct letter/sound. Show syllable groups *ho-la*, *ca-sa*, *ni-ño*.
- **Expected answers:** all three cue-to-word pairings and syllable groupings as shown. Do not ask learners to apply unintroduced *c* or *g* rules to other vowels.
- **Feedback:** give the correct cue and a pronunciation model on an error, then let the learner retry the affected item.

### Block 5 — Apply the stress rule (1.5 minutes)

- **Pre-teaching:** block 3 explains and models the basic stress rule and written accent cue before this task begins.
- **Type/location:** mark the stressed syllable and whether the spelling has a written accent; then read the word.
- **Prompt/data:** *casa*, *niño*, *está*.
- **Answer key:** *casa* → **CA**-sa, no written accent; *niño* → **NI**-ño, no written accent; *está* → es-**TÁ**, written accent on *á*.
- **Feedback:** explain the first two as default penultimate stress and *está* as final stress marked under the general rule; allow a retry. Do not generalize this task to special cases such as *día* or *qué*.

### Block 6 — Apply pronunciation in AI speaking (1.5 minutes)

- **Pre-teaching:** show/hear reviewed target pronunciations in blocks 2–3 before the learner speaks.
- **Type/location:** short AI-supported oral application with immediate recognition feedback.
- **Prompt/data:** “Say *hola*, *casa*, *niño*, and *está* after the model. Choose one to repeat.”
- **Expected response:** the target word(s) spoken in Spanish. Accept ordinary regional pronunciation variants that do not change the target word.
- **Feedback/limits:** Show the speech-to-text result for learner confirmation/editing, then assess the same recording against that confirmed reference with Azure Pronunciation Assessment. Show available overall and word-level scores/miscues as fallible, locale- and reference-dependent Azure estimates, not a measure of accent legitimacy or overall language ability. Retain parsed phoneme-granularity data, but do not expose phoneme-level diagnoses in the learner UI. If transcription or assessment is uncertain/unavailable, say so rather than mark the learner wrong. Never penalize a regional variety; do not infer one from an isolated word.
- **Dependency:** a suitable Spanish pronunciation model (for example, reviewed TTS/audio) must be supplied before any practice; FSI student-text PDFs contain no audio.

### Review and approval

- **Content/source check:** learner-facing explanations contain no source names or citations. Pronunciation, spelling, and stress claims are supported by the FSI/RAE references in the author notes; frequency ranks/counts are recorded in the vocabulary ledger.
- **Sequence and timing:** the explanations and correct models precede every activity; planned blocks total 15 minutes.
- **Activity check:** decoding and stress apply taught material and provide feedback/retry. Speaking transcribes the recording, lets the learner confirm/edit an assessment reference, then reports available Azure estimates and word-level miscue data with honest locale/reference caveats; phoneme data is parsed but not displayed. Scores are not treated as an accent or proficiency grade.
- **Learner-level check:** jargon and source discussion remain in author notes; the learner copy uses plain descriptions and examples. Prerequisites and vocabulary load are appropriate for a first lesson.
- **Implementation dependency (resolved):** reviewed pronunciation audio/TTS for all practice words was required before activities; owner-approved clips are now bundled. Native iOS/Android playback remains unverified under a release waiver; see `AUDIO_PLAN.md`.
- **Status: Approved for curriculum design.** App implementation is tracked separately in `../README.md`; letter/sound and stress practice are implemented, while speaking practice remains planned work.
