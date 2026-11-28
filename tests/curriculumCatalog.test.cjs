const assert = require('node:assert/strict');
const { test } = require('node:test');

const { readFileSync } = require('node:fs');
const path = require('node:path');
const { runInThisContext } = require('node:vm');
const ts = require('typescript');

// Use the existing TS compiler, not an RN runtime or an additional test framework.
function loadTypeScript(file, imports = {}) {
  const filename = path.join(__dirname, '..', file);
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    fileName: filename,
  });
  const module = { exports: {} };
  const load = (id) => Object.hasOwn(imports, id) ? imports[id] : require(id);
  runInThisContext(`(function(require, module, exports) {${outputText}\n})`, { filename })(
    load, module, module.exports,
  );
  return module.exports;
}

const LetterSoundPractice = () => null;
const InitialPronunciationExamples = () => null;
const StressPronunciationExamples = () => null;
const decodingBlock = () => ({
  id: 'letter-sound-practice', kind: 'activity',
  children: require('react/jsx-runtime').jsx(LetterSoundPractice, {}),
});

const builder = loadTypeScript('src/data/createCurriculumCatalog.ts');
const { createCurriculumCatalog } = builder;

function loadBundledCatalogs() {
  // Activity components are not rendered: stub only the native UI leaves.
  const alphabetModule = loadTypeScript('src/lessons/alphabet.tsx', {
    '@/components/AlphabetPreview': { AlphabetPreview: () => null },
  });
  const grammarModule = loadTypeScript('src/lessons/grammar.tsx', {
    '@/components/ClassificationPracticePreview': { ClassificationPracticePreview: () => null },
    '@/components/ConversationPracticePreview': { ConversationPracticePreview: () => null },
  });
  const fixtureModule = loadTypeScript('src/fixtures/toneCurriculum.tsx', {
    '@/components/AlphabetPreview': { AlphabetPreview: () => null },
    '@/components/ClassificationPracticePreview': { ClassificationPracticePreview: () => null },
    './StaticToneGraphic': { StaticToneGraphic: () => null },
  });
  const spanishModule = loadTypeScript('src/lessons/spanish/01-spanish-sounds-and-spelling.tsx', {
    './LetterSoundPractice': { LetterSoundPractice },
    './AudioBackedLetterSoundPractice': { AudioBackedLetterSoundPractice: LetterSoundPractice },
    './PronunciationExamples': { InitialPronunciationExamples, StressPronunciationExamples },
  });
  const { curriculumCatalog: catalog, lessonListCatalog } = loadTypeScript('src/data/curriculumCatalog.ts', {
    '../fixtures/toneCurriculum': fixtureModule,
    '../lessons/alphabet': alphabetModule,
    '../lessons/grammar': grammarModule,
    '../lessons/spanish/01-spanish-sounds-and-spelling': spanishModule,
    './createCurriculumCatalog': builder,
  });
  return { catalog, lessonListCatalog, spanishModule, alphabetModule, grammarModule };
}

const { catalog, lessonListCatalog, spanishModule, alphabetModule, grammarModule } = loadBundledCatalogs();

test('the bundled catalogs resolve Spanish Chapter 1 and preserve preview behavior', () => {
  assert.deepEqual(catalog.curricula.map(({ id }) => id), [
    'notebook-preview', 'synthetic-tone-lab', 'spanish',
  ]);
  assert.deepEqual(lessonListCatalog.curricula.map(({ id }) => id), ['notebook-preview', 'spanish']);
  for (const bundledCatalog of [catalog, lessonListCatalog]) {
    assert.deepEqual(bundledCatalog.getCurriculum('spanish'), {
      id: 'spanish',
      title: 'Spanish',
      instructionLanguage: { tag: 'en', script: 'Latn' },
      targetLanguage: { tag: 'es', script: 'Latn' },
      lessonIds: ['spanish-sounds-and-spelling'],
    });
    assert.deepEqual(bundledCatalog.getLessons('spanish'), [spanishModule.spanishSoundsAndSpellingLesson]);
    assert.equal(bundledCatalog.getLesson('spanish', 'spanish-sounds-and-spelling'),
      spanishModule.spanishSoundsAndSpellingLesson);
    assert.equal(bundledCatalog.getLesson('spanish', 'alphabet'), undefined);
    assert.equal(bundledCatalog.getLesson('spanish', 'unknown'), undefined);
  }
  assert.equal(catalog.getCurriculum('spanish'), lessonListCatalog.getCurriculum('spanish'));
  assert.equal(catalog.getLesson('notebook-preview', 'alphabet'), alphabetModule.alphabetPreviewLesson);
  assert.equal(catalog.getLesson('notebook-preview', 'grammar'), grammarModule.grammarPreviewLesson);
  assert.deepEqual(catalog.getLessons('notebook-preview').map((lesson) => lesson.id), ['alphabet', 'grammar']);
  assert.equal(catalog.getLesson('notebook-preview', 'unknown'), undefined);
  assert.equal(catalog.getLesson('unknown', 'alphabet'), undefined);

  const { lessonPreviews } = loadTypeScript('src/data/lessonPreviews.ts', {
    './curriculumCatalog': { lessonListCatalog },
  });
  assert.deepEqual(lessonPreviews.map((entry) => entry.id), [
    JSON.stringify(['notebook-preview', 'alphabet']),
    JSON.stringify(['notebook-preview', 'grammar']),
    JSON.stringify(['spanish', 'spanish-sounds-and-spelling']),
  ]);
  assert.deepEqual(lessonPreviews[2], {
    id: JSON.stringify(['spanish', 'spanish-sounds-and-spelling']),
    title: 'Spanish sounds and spelling',
    eyebrow: 'Spanish · Chapter 1',
    summary: 'Learn core Spanish letter–sound patterns, clear vowels, word stress, and written accent cues. Letter and sound practice is available; word stress and speaking practice are coming later.',
    layoutNote: 'Letters and vowels → word stress → written accents → letter/sound practice → stress and speaking practice',
    estimatedLength: 'About 15 minutes',
    href: {
      pathname: '/lessons/[curriculumId]/[lessonId]',
      params: { curriculumId: 'spanish', lessonId: 'spanish-sounds-and-spelling' },
    },
  });
  const { curriculumId, lessonId } = lessonPreviews[2].href.params;
  assert.equal(catalog.getLesson(curriculumId, lessonId), spanishModule.spanishSoundsAndSpellingLesson);
  assert.deepEqual(lessonPreviews.slice(0, 2).map(({ id, href, ...copy }) => copy), [
    alphabetModule.alphabetPreviewLesson.listDisplay,
    grammarModule.grammarPreviewLesson.listDisplay,
  ]);
  assert.deepEqual(lessonPreviews.slice(0, 2).map((entry) => entry.href), ['alphabet', 'grammar'].map((lessonId) => ({
    pathname: '/lessons/[curriculumId]/[lessonId]',
    params: { curriculumId: 'notebook-preview', lessonId },
  })));
});

test('registered Spanish Chapter 1 preserves approved learner text and section/block order', () => {
  const lesson = catalog.getLesson('spanish', 'spanish-sounds-and-spelling');
  // Deliberately independent of the implementation: changes to approved copy,
  // missing/duplicate blocks, and reordered explanations must fail this check.
  assert.deepEqual(lesson.sections, [
    {
      id: 'spanish-letter-clues',
      title: 'Spanish letters give you helpful clues',
      blocks: [
        {
          id: 'familiar-letters-and-sounds', kind: 'text',
          paragraphs: [
            'Many Spanish letters look like English letters, but don’t assume they always sound the same. Listening to a clear Spanish example helps. In hola, the h is silent. In casa, c has a k-like sound. Ñ is its own letter and sound, as in niño.',
          ],
        },
        {
          id: 'pronunciation-example-controls', kind: 'activity', withCard: false,
          children: require('react/jsx-runtime').jsx(InitialPronunciationExamples, {}),
        },
        {
          id: 'five-clear-vowels', kind: 'text',
          paragraphs: [
            'Spanish has five vowel letters: a, e, i, o, u. Try to keep each vowel clear throughout the word, even when it is not the strongest part.',
          ],
        },
      ],
    },
    {
      id: 'word-stress',
      title: 'Listen for the strongest part of a word',
      blocks: [
        {
          id: 'basic-stress-patterns', kind: 'text',
          paragraphs: [
            'One part of a word often stands out a little more. In casa, say CA-sa; in niño, say NI-ño. As a first guide, words ending in a vowel, n, or s usually emphasize the part before the last one. Words ending in another consonant usually emphasize the last part.',
          ],
        },
      ],
    },
    {
      id: 'written-accent-marks',
      title: 'A small mark can show where the stronger part goes',
      blocks: [
        {
          id: 'accent-mark-stress-cue', kind: 'text',
          paragraphs: [
            'In está, the last part is strongest: es-TÁ. The small mark over á helps show that. This is a useful first guide; Spanish has other spelling patterns that we can learn later.',
          ],
        },
        {
          id: 'stress-pronunciation-example-controls', kind: 'activity', withCard: false,
          children: require('react/jsx-runtime').jsx(StressPronunciationExamples, {}),
        },
        decodingBlock(),
        {
          id: 'stress-practice-placeholder', kind: 'text',
          paragraphs: ['Word stress practice — not available yet.',
            'Practice is not available yet. Reviewed pronunciation models are needed first.'],
        },
        {
          id: 'speaking-practice-placeholder', kind: 'text',
          paragraphs: ['Speaking practice — not available yet.',
            'Practice is not available yet. Reviewed pronunciation models are needed first.'],
        },
      ],
    },
  ]);
});

test('registered Spanish Chapter 1 excludes author/source notes and internal guidance', () => {
  const lesson = catalog.getLesson('spanish', 'spanish-sounds-and-spelling');
  // Check the runtime Lesson, not its source file (which may contain comments).
  // An extra introduction, eyebrow, or notes field must not bypass the copy check.
  assert.deepEqual(Object.keys(lesson).sort(), ['id', 'listDisplay', 'sections', 'title']);
  assert.doesNotMatch(JSON.stringify(lesson),
    /author|source|FSI|RAE|Tatoeba|frequency|citation|answer key|Gate A|OCR|TTS|https?:\/\/|materials\/|\.pdf|§/i);
});

test('Spanish decoding occupies the first approved practice position; later activities remain gated placeholders', () => {
  const lesson = catalog.getLesson('spanish', 'spanish-sounds-and-spelling');
  const blocks = lesson.sections.flatMap((section) => section.blocks);
  assert.deepEqual(blocks.slice(-6).map((block) => block.id), [
    'basic-stress-patterns',
    'accent-mark-stress-cue',
    'stress-pronunciation-example-controls',
    'letter-sound-practice',
    'stress-practice-placeholder',
    'speaking-practice-placeholder',
  ]);
  assert.deepEqual(blocks.slice(-3), [
    decodingBlock(),
    {
      id: 'stress-practice-placeholder', kind: 'text',
      paragraphs: ['Word stress practice — not available yet.',
        'Practice is not available yet. Reviewed pronunciation models are needed first.'],
    },
    {
      id: 'speaking-practice-placeholder', kind: 'text',
      paragraphs: ['Speaking practice — not available yet.',
        'Practice is not available yet. Reviewed pronunciation models are needed first.'],
    },
  ]);
  assert.equal(blocks.filter((block) => block.kind === 'activity').length, 3);
  assert.deepEqual(blocks.at(-3).children.props, {});
});

const alphabet = { id: 'alphabet', title: 'Alphabet', sections: [] };
const grammar = { id: 'grammar', title: 'Grammar', sections: [] };
const curriculum = {
  id: 'preview',
  title: 'Preview',
  instructionLanguage: { tag: 'en' },
  targetLanguage: { tag: 'es' },
  lessonIds: ['alphabet', 'grammar'],
};
const register = (metadata = curriculum, lessons = [alphabet, grammar]) => ({
  curriculum: metadata,
  lessons,
});

const { getLessonPreviews } = loadTypeScript('src/data/lessonPreviews.ts', {
  './curriculumCatalog': { lessonListCatalog: createCurriculumCatalog([]) },
});

test('new catalog lessons automatically receive ordered cards and parameterized links', () => {
  const newLesson = {
    id: 'new-lesson', title: 'New lesson', introduction: ['First.', 'Second.'],
    sections: [{ id: 'section', title: 'New section', blocks: [] }],
  };
  const catalog = createCurriculumCatalog([
    register({ ...curriculum, lessonIds: ['grammar', 'new-lesson', 'alphabet'] },
      [alphabet, newLesson, grammar]),
    register({ ...curriculum, id: 'second', lessonIds: ['alphabet'] }, [alphabet]),
  ]);
  const entries = getLessonPreviews(catalog);
  assert.deepEqual(entries.map((entry) => entry.title), ['Grammar', 'New lesson', 'Alphabet', 'Alphabet']);
  assert.equal(new Set(entries.map((entry) => entry.id)).size, 4);
  assert.deepEqual(entries[1], {
    id: JSON.stringify(['preview', 'new-lesson']),
    title: 'New lesson', eyebrow: 'Preview', summary: 'First. Second.',
    layoutNote: 'New section', estimatedLength: 'Preview only',
    href: {
      pathname: '/lessons/[curriculumId]/[lessonId]',
      params: { curriculumId: 'preview', lessonId: 'new-lesson' },
    },
  });
  for (const entry of entries) {
    const { curriculumId, lessonId } = entry.href.params;
    assert.ok(catalog.getLesson(curriculumId, lessonId));
  }
});

test('empty catalogs and empty curricula produce no cards; minimal lessons have safe copy', () => {
  assert.deepEqual(getLessonPreviews(createCurriculumCatalog([])), []);
  assert.deepEqual(getLessonPreviews(createCurriculumCatalog([
    register({ ...curriculum, lessonIds: [] }, []),
  ])), []);
  const [entry] = getLessonPreviews(createCurriculumCatalog([
    register({ ...curriculum, lessonIds: ['alphabet'] }, [alphabet]),
  ]));
  assert.equal(entry.summary, '');
  assert.equal(entry.layoutNote, '');
});

test('lookup uses curriculum/lesson identity and explicit lessonIds order', () => {
  const catalog = createCurriculumCatalog([register(curriculum, [grammar, alphabet])]);
  assert.equal(catalog.getCurriculum('preview'), curriculum);
  assert.equal(catalog.getLesson('preview', 'alphabet'), alphabet);
  assert.equal(catalog.getLesson('preview', 'grammar'), grammar);
  assert.deepEqual(catalog.getLessons('preview'), [alphabet, grammar]);
  assert.deepEqual(catalog.curricula, [curriculum]);
});

test('unknown IDs return undefined, including object-prototype property names', () => {
  const catalog = createCurriculumCatalog([register()]);
  for (const id of ['unknown', '', '__proto__', 'constructor']) {
    assert.equal(catalog.getCurriculum(id), undefined);
    assert.equal(catalog.getLesson(id, 'alphabet'), undefined);
    assert.equal(catalog.getLesson('preview', id), undefined);
    assert.equal(catalog.getLessons(id), undefined);
  }
});

test('lesson IDs may repeat across curricula; curricula retain registration order', () => {
  const other = { ...curriculum, id: 'other', lessonIds: ['alphabet'] };
  const otherLesson = { ...alphabet, title: 'Other alphabet' };
  const catalog = createCurriculumCatalog([register(), register(other, [otherLesson])]);
  assert.equal(catalog.getLesson('preview', 'alphabet'), alphabet);
  assert.equal(catalog.getLesson('other', 'alphabet'), otherLesson);
  assert.deepEqual(catalog.curricula, [curriculum, other]);
});

test('duplicate curriculum IDs include the offending identity in the error', () => {
  assert.throws(() => createCurriculumCatalog([register(), register()]),
    /Duplicate curriculum ID "preview"/);
});

test('duplicate lesson registrations are rejected within their curriculum', () => {
  assert.throws(() => createCurriculumCatalog([register(curriculum, [alphabet, alphabet])]),
    /Duplicate lesson ID "alphabet" in curriculum "preview"/);
});

test('duplicate ordering references are rejected', () => {
  assert.throws(() => createCurriculumCatalog([
    register({ ...curriculum, lessonIds: ['alphabet', 'alphabet'] }, [alphabet]),
  ]), /Duplicate lesson reference "alphabet" in curriculum "preview"/);
});

test('missing lesson references identify the curriculum and missing lesson', () => {
  assert.throws(() => createCurriculumCatalog([register(curriculum, [alphabet])]),
    /Curriculum "preview" references missing lesson "grammar"/);
});

test('registered lessons cannot silently disappear from the ordered catalog', () => {
  assert.throws(() => createCurriculumCatalog([
    register({ ...curriculum, lessonIds: ['alphabet'] }),
  ]), /Lesson "grammar" is not listed in curriculum "preview" lessonIds/);
});

test('an empty catalog and an empty curriculum are valid', () => {
  assert.deepEqual(createCurriculumCatalog([]).curricula, []);
  const catalog = createCurriculumCatalog([register({ ...curriculum, lessonIds: [] }, [])]);
  assert.deepEqual(catalog.getLessons('preview'), []);
});
