# PLAN — SPEC Part 3: Implement the Spanish curriculum

Part 3 puts approved curriculum content into the existing lesson notebook UI: learner-facing explanations and section order appear in the app, with smooth navigation and scrolling. **Do not implement functional practices, AI, audio, scoring, or persistence here**; those belong to later SPEC parts. Use the existing routes, catalog, `Lesson` types, and layout—do not create a parallel renderer.

Only Chapter 1 is currently approved for curriculum design. Implement it first; implement each later chapter only after its lesson file is approved. Never invent missing lesson content from the high-level chapter map. Keep citations, answer keys, frequency/source notes, and author/agent guidance out of learner-rendered content. Source and authoring references: `docs/curricula/spanish/`, `SPANISH_CURRICULUM_PLAN.md`, and `docs/lesson-authoring.md`.

## Tasks

- [x] **1. Align file and progress conventions** *(15–25 min).* Document `src/lessons/spanish/` as the home for Spanish lesson modules in `docs/lesson-authoring.md`. Extend the progress table in `docs/curricula/spanish/README.md` to show curriculum-design status separately from app-implementation status. Done when: the implementation path and status tracking are clear, and Chapter 1 is marked design-approved/app-not-implemented.

- [x] **2. Register Spanish curriculum metadata** *(15–25 min).* Add a stable Spanish curriculum ID with English instruction-language metadata and Spanish target-language metadata. Register it in both `lessonListCatalog` and `curriculumCatalog` in `src/data/curriculumCatalog.ts` with an empty lesson order initially; preserve the existing preview and synthetic fixture registrations. Done when: the valid empty Spanish curriculum resolves without changing existing list or route behavior.

- [x] **3. Implement Chapter 1’s learner-facing content** *(20–30 min).* Create `src/lessons/spanish/01-spanish-sounds-and-spelling.tsx` as a `Lesson` definition, then add its stable lesson ID to the Spanish registration/order. Transfer only the approved `Learner-facing explanations` from its Markdown design into ordered plain-text blocks and sections with explicit stable IDs. Do not copy author/source notes. Done when: Chapter 1 resolves through the catalog and renders its approved copy in order, with no citations, research notes, or internal caveats visible.

- [x] **4. Represent practice positions without implementing practice** *(15–25 min).* At approved activity positions, use a consistent static, noninteractive placeholder (or omit the activity body if the lesson reads better). Do not enable existing controls or imply AI, audio, scoring, or feedback already works. Done when: future practice positions are clear while every control is absent or disabled and no working behavior is claimed.

- [x] **5. Add the Spanish lesson to the learner list** *(15–25 min).* Add accurate Chapter 1 list display metadata and confirm the home entry uses the existing parameterized route. Keep the notebook preview entries and their compatibility URLs intact. Done when: the Spanish lesson appears in catalog order with accurate title, summary, and approximate duration, and opens the shared lesson screen.

- [ ] **6. Add initial catalog and content tests** *(20–30 min).* Extend existing Node tests to verify Spanish curriculum/lesson lookup, explicit ordering, list link, and learner-visible text/section order. Check that author/source notes are not part of the registered `Lesson` content. Done when: tests catch missing/duplicate registration or incorrect order and pass for Chapter 1; no new test framework is added.

- [ ] **7. Implement each remaining approved lesson** *(15–30 min per lesson; repeat for Chapters 2–30 as they are approved).* For the next approved lesson file, create one TSX module under `src/lessons/spanish/`, transfer only its learner-facing text and section order, add static practice placeholders, and add its stable ID to the Spanish lesson order and both catalogs. Update that chapter’s app status in `docs/curricula/spanish/README.md`. Stop if its design is not approved; do not fill gaps from a chapter title. Done when: all 30 design-approved lessons have registered modules matching their source documents, in order, with author/source notes excluded. Mark this step complete only after all 30 are implemented.

- [ ] **8. Verify curriculum/catalog completeness** *(15–25 min).* Compare the Spanish catalog IDs and home-list order against `docs/curricula/spanish/chapter-map.md` and approved lesson files. Done when: all 30 stable lesson IDs appear exactly once in the intended order and existing preview curricula remain unchanged.

- [ ] **9. Audit learner-visible copy boundaries** *(15–25 min).* Compare registered lesson content and rendered lessons against the Markdown designs. Confirm that only learner-facing explanations and generic static placeholder copy reach the app; source citations, frequency counts, activity prompts/answers, and agent notes remain internal. Done when: every visible paragraph is approved plain-language copy and no research-only material appears in the UI.

- [ ] **10. Check section flow and long-form layout** *(15–25 min).* Open representative early, middle, and later lessons through the shared route; verify text/placeholder order, continuous scrolling, section headings, and transitions. Done when: lessons read as one notebook flow and long content has no nested-scroll or content-loss problems.

- [ ] **11. Check mobile sizing and text scaling** *(15–30 min).* Review compact and larger mobile viewports, long paragraphs, Spanish diacritics/ñ, and large system text using available verification tooling. Adjust lesson content or appropriate existing styles only; avoid broad shell redesign. Done when: text wraps without clipping/overlap, safe areas and touch targets remain sound, and unavailable device checks are recorded honestly.

- [ ] **12. Verify routing and back behavior** *(15–25 min).* Open Spanish lessons from the list and by direct parameterized URL; check back behavior and unknown/malformed lesson IDs. Done when: Spanish navigation uses the shared route/screen, returns as expected, and missing IDs fail safely without affecting existing routes.

- [ ] **13. Review accessibility and reading order** *(15–25 min).* Check headings, paragraph order, static placeholder labels, and accessibility text using existing mobile patterns. Done when: screen-reader order follows the lesson and placeholders cannot be mistaken for active controls.

- [ ] **14. Run automated project checks** *(15–30 min).* Run `npm run lint`, `npm run typecheck`, and `node --test tests/*.test.cjs`; fix regressions introduced by curriculum integration. Done when: all commands pass and results are recorded.

- [ ] **15. Run the Part 3 walkthrough and close the milestone** *(20–30 min).* Walk from the home list through representative Spanish lessons and back; inspect early/middle/late content, scrolling, static practice placeholders, and original preview routes. Update the README with final implementation status and visual/device coverage. Done when: all 30 approved lesson explanations/sections are visible in-app, author notes stay hidden, navigation/UX are smooth, tests pass, and functional practices/AI/audio/saved words remain explicitly deferred to later SPEC parts.
