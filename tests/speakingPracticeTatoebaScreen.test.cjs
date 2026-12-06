const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function loadTs(path, mocks = {}) {
  const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  new Function('exports', 'require', 'module', source)(module.exports, id => mocks[id] ?? require(id), module);
  return module.exports;
}
const pairs = loadTs('src/speaking/tatoebaPairs.ts');
const feedback = loadTs('src/speaking/combinedFeedback.ts');

function mount(adapters, captureOverrides = {}, pickPrompt = language => pairs.getTatoebaPrompts(language)[0]) {
  const slots = []; let hookIndex = 0; let tree; let menuOpen = false;
  const element = (type, props) => {
    if (typeof type === 'function') return type(props);
    if (type === 'Picker') return { type, props: { ...props, title: props.accessibilityLabel } };
    if (type === 'Pressable') return { type: 'Button', props: { ...props, title: props.accessibilityLabel ?? props.children?.props?.children } };
    return { type, props: props ?? {} };
  };
  const jsxRuntime = { jsx: element, jsxs: element, Fragment: 'Fragment' };
  const react = {
    useCallback: (fn, deps) => react.useMemo(() => fn, deps),
    useState(initial) {
      const index = hookIndex++;
      if (!slots[index]) slots[index] = { value: initial };
      return [slots[index].value, value => { slots[index].value = typeof value === 'function' ? value(slots[index].value) : value; }];
    },
    useRef(initial) {
      const index = hookIndex++;
      if (!slots[index]) slots[index] = { value: { current: initial } };
      return slots[index].value;
    },
    useReducer(reducer, initial) {
      const index = hookIndex++;
      if (!slots[index]) slots[index] = { value: initial };
      return [slots[index].value, action => { slots[index].value = reducer(slots[index].value, action); }];
    },
    useMemo(factory, deps) {
      const index = hookIndex++;
      const slot = slots[index];
      if (!slot || deps.some((dep, i) => dep !== slot.deps[i])) slots[index] = { deps, value: factory() };
      return slots[index].value;
    },
    useEffect(effect, deps) {
      const index = hookIndex++;
      const slot = slots[index];
      if (!slot || deps.some((dep, i) => dep !== slot.deps[i])) {
        slot?.cleanup?.();
        slots[index] = { deps, cleanup: effect() };
      }
    },
  };
  const audio = { uri: 'private-attempt.wav' };
  const capture = { async start() {}, async stop() { return audio; }, async cancel() {}, ...captureOverrides };
  const ui = loadTs('src/speaking/PracticeUI.tsx', {
    '@react-native-picker/picker': { Picker: Object.assign(props => element('Picker', props), { Item: 'PickerItem' }) },
    react: { useState: value => [value, () => {}], useEffect() {} },
    'react/jsx-runtime': jsxRuntime,
    'react-native': { Platform: { OS: 'web' }, useWindowDimensions: () => ({ width: 390, fontScale: 1 }), TextInput: 'Input', Text: 'Text', View: 'View', Pressable: 'Pressable', StyleSheet: { create: value => value } },
    '../components/DarkButton': { DarkButton: ({ label, ...props }) => element('Button', { ...props, title: label }) },
    '../styles/theme': { fonts: {}, palette: {}, radii: {}, spacing: {} },
  });
  const mocks = {
    react,
    'react/jsx-runtime': jsxRuntime,
    'expo-router': { Link: 'Link' },
    'react-native': { Button: 'Button', Text: 'Text', TextInput: 'Input', View: 'View' },
    '../speaking/PracticeUI': ui,
    '../hooks/useLessonBackNavigation': { useLessonBackNavigation: before => async () => { await before(); } },
    '../components/ScreenShell': { ScreenShell: 'ScreenShell' },
    '../lessons/spanish/useSpeakingRecording': { useSpeakingRecording: () => capture },
    '../lessons/spanish/speakingApi': { createSpeakingApi: () => ({ transcribe: async () => ({ text: '' }), assess: async () => ({}) }) },
    '../lessons/spanish/speakingPracticeContract': {},
    '../speaking/combinedFeedback': feedback,
    '../speaking/FollowupPanel': { FollowupPanel: props => element('View', { children: [props.renderPanel(null), element('FollowupPanel', props)] }) },
    '../speaking/WordFeedback': { WordFeedback: 'WordFeedback' },
    '../speaking/tatoebaPairs': { ...pairs, pickRandomTatoebaPrompt: pickPrompt },
  };
  const { SpeakingPracticeScreen } = loadTs('src/screens/SpeakingPracticeScreen.tsx', mocks);
  const nodeList = node => !node || typeof node !== 'object' ? [] : Array.isArray(node) ? node.flatMap(nodeList) : [node, ...nodeList(node.props?.children)];
  const h = {
    render() { hookIndex = 0; tree = SpeakingPracticeScreen({ adapters }); return h; },
    nodes() { return nodeList(tree); },
    text() { return h.nodes().filter(node => node.type === 'Text').map(node => node.props.children).flat().filter(value => typeof value === 'string').join(' '); },
    async press(title) {
      const picker = h.nodes().find(node => node.type === 'Picker');
      if (picker && title === picker.props.accessibilityLabel) { assert.notEqual(picker.props.enabled, false); menuOpen = true; return; }
      if (menuOpen && ['Spanish', 'Italian'].includes(title)) { picker.props.onValueChange(title); menuOpen = false; h.render(); return; }
      const button = h.nodes().find(node => node.type === 'Button' && node.props.title === title);
      assert.ok(button, `button not found: ${title}`); assert.notEqual(button.props.disabled, true);
      await button.props.onPress(); h.render();
    },
    menuOpen: () => menuOpen,
    inputValue(label) { return h.nodes().find(node => node.type === 'Input' && node.props.accessibilityLabel === label)?.props.value; },
    async input(label, value) {
      const input = h.nodes().find(node => node.type === 'Input' && node.props.accessibilityLabel === label);
      assert.ok(input, `input not found: ${label}`); input.props.onChangeText(value); h.render();
    },
    unmount() { for (const slot of slots) slot?.cleanup?.(); },
  };
  return h.render();
}

test('language selection uses one platform picker and dismisses its menu after selection', async () => {
  const h = mount({});
  assert.equal(h.nodes().filter(node => node.type === 'Picker').length, 1);
  assert.ok(!h.nodes().some(node => node.type === 'Button' && ['Spanish', 'Italian'].includes(node.props.title)));
  await h.press('Target language: Spanish');
  assert.equal(h.menuOpen(), true);
  await h.press('Italian');
  assert.equal(h.menuOpen(), false);
  assert.equal(h.nodes().find(node => node.type === 'Picker').props.selectedValue, 'Italian');
  await h.press('Target language: Italian'); await h.press('Spanish');
  assert.equal(h.menuOpen(), false);
  assert.equal(h.nodes().find(node => node.type === 'Picker').props.selectedValue, 'Spanish');
  await h.press('Start recording');
  assert.equal(h.nodes().find(node => node.type === 'Picker').props.enabled, false);
  h.unmount();
});

test('freestyle ready shows only the speaking prompt and one enabled microphone action', async () => {
  let starts = 0;
  const h = mount({ transcribe() { throw Error('must not transcribe before stopping'); } }, {
    start: async () => { starts++; },
  });
  assert.match(h.text(), /Start speaking…/);
  assert.doesNotMatch(h.text(), /Your recording|Record up to|provider charges|microphone permission|Web requires/);
  const nodes = h.nodes();
  const prompt = nodes.find(node => node.type === 'Text' && node.props.children === 'Start speaking…');
  assert.equal(prompt.props.accessibilityRole, 'header');
  const microphones = nodes.filter(node => node.props?.accessibilityLabel === 'Start recording');
  assert.equal(microphones.length, 1);
  assert.equal(microphones[0].props.accessibilityRole, 'button');
  assert.equal(microphones[0].props.disabled, false);
  assert.ok(nodes.indexOf(prompt) < nodes.indexOf(microphones[0]));
  await h.press('Start recording');
  assert.equal(starts, 1);
  assert.doesNotMatch(h.text(), /Start speaking…/);
  assert.ok(h.nodes().some(node => node.props?.title === 'Stop and transcribe'));
  h.unmount();
});

for (const mode of ['Freestyle', 'Sentence']) {
  test(`${mode} microphone starts capture, shows recording status above stop, and stops into transcription`, async () => {
    const calls = [];
    let finishStart; let finishStop; let finishTranscription;
    const audio = { uri: 'shared-recording.wav' };
    const h = mount({
      transcribe: value => { calls.push('transcribe'); assert.equal(value, audio); return new Promise(resolve => { finishTranscription = resolve; }); },
      assess: async () => { throw Error('assessment requires transcript confirmation'); },
    }, {
      start: () => { calls.push('start'); return new Promise(resolve => { finishStart = resolve; }); },
      stop: () => { calls.push('stop'); return new Promise(resolve => { finishStop = resolve; }); },
    });
    if (mode === 'Sentence') { await h.press('Sentence'); await h.press('Use a random Tatoeba sentence'); }
    const startButton = h.nodes().find(node => node.props?.title === 'Start recording');
    const start = h.press('Start recording');
    await startButton.props.onPress(); // A second tap before the next paint must be ignored.
    h.render();
    assert.deepEqual(calls, ['start']);
    assert.doesNotMatch(h.text(), /Recording\.\.\./);
    finishStart(); await start;
    const nodes = h.nodes();
    const status = nodes.find(node => node.type === 'Text' && node.props.children === 'Recording...');
    const stop = nodes.find(node => node.props?.title === 'Stop and transcribe');
    assert.ok(status); assert.ok(stop);
    assert.equal(status.props.accessibilityLiveRegion, 'polite');
    assert.ok(nodes.indexOf(status) < nodes.indexOf(stop));
    assert.ok(!nodes.some(node => node.props?.title === 'Start recording'));
    assert.doesNotMatch(h.text(), /Start speaking…|Your recording|provider charges/);
    const stopping = h.press('Stop and transcribe');
    await stop.props.onPress();
    h.render();
    assert.deepEqual(calls, ['start', 'stop']);
    assert.doesNotMatch(h.text(), /Recording\.\.\./);
    assert.ok(!h.nodes().some(node => node.props?.title === 'Stop and transcribe'));
    finishStop(audio); await Promise.resolve(); h.render();
    assert.deepEqual(calls, ['start', 'stop', 'transcribe']);
    finishTranscription({ text: 'My recorded words' }); await stopping;
    assert.equal(h.inputValue('Confirmed transcript'), 'My recorded words');
    assert.deepEqual(calls, ['start', 'stop', 'transcribe']);
    h.unmount();
  });
}

test('transcript review presents editable words and feedback/re-record actions', async () => {
  let cancellations = 0;
  const h = mount({ transcribe: async () => ({ text: 'Original transcript' }) }, {
    cancel: async () => { cancellations++; },
  });
  await h.press('Sentence'); await h.press('Edit English sentence');
  await h.input('English sentence to translate', 'Retain this prompt.'); await h.press('Done editing');
  await h.press('Start recording'); await h.press('Stop and transcribe');
  const nodes = h.nodes();
  assert.ok(nodes.some(node => node.type === 'Text' && node.props.children === 'Transcription' && node.props.accessibilityRole === 'header'));
  assert.doesNotMatch(h.text(), /Review your words|Confirm or correct the transcript for Azure|Transcription ready for review/);
  const input = nodes.find(node => node.type === 'Input' && node.props.accessibilityLabel === 'Confirmed transcript');
  assert.equal(input.props.editable, true);
  assert.equal(input.props.multiline, true);
  assert.equal(input.props.maxLength, 1000);
  await h.input('Confirmed transcript', '   ');
  assert.equal(h.nodes().find(node => node.props?.title === 'Get Feedback').props.disabled, true);
  await h.input('Confirmed transcript', 'Edited transcript');
  assert.equal(h.nodes().find(node => node.props?.title === 'Get Feedback').props.disabled, false);
  await h.press('Re-Record');
  assert.equal(cancellations, 1);
  assert.equal(h.inputValue('Confirmed transcript'), undefined);
  assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === 'Retain this prompt.'));
  assert.ok(h.nodes().some(node => node.props?.title === 'Start recording'));
  h.unmount();
});

for (const mode of ['Freestyle', 'Sentence']) {
  for (const previousStage of ['confirmation', 'assessment-failure', 'review-failure']) {
    test(`${mode}: Re-Record from ${previousStage} discards audio and Get Feedback uses only the new attempt`, async () => {
      const recordings = [{ uri: 'discarded.wav' }, { uri: 'replacement.wav' }];
      const calls = [];
      let recording = 0; let reviewed; let release;
      const h = mount({
        transcribe: async audio => { calls.push(['transcribe', audio]); return { text: `Original words ${recording}` }; },
        assess: async (audio, reference) => {
          calls.push(['assess', audio, reference]);
          if (recording === 1 && previousStage === 'assessment-failure') throw Error('failed');
          return { words: [], locale: 'it-IT', referenceText: reference };
        },
        review: async input => {
          calls.push(['review', input]);
          if (recording === 1 && previousStage === 'review-failure') throw Error('failed');
          reviewed = input; return { prose: 'Fresh feedback', misunderstanding: false };
        },
      }, {
        start: async () => { recording++; },
        stop: async () => recordings[recording - 1],
        cancel: () => { calls.push(['release']); return new Promise(resolve => { release = resolve; }); },
      });
      await h.press('Target language: Spanish'); await h.press('Italian');
      const prompt = pairs.getTatoebaPrompts('Italian')[0];
      if (mode === 'Sentence') { await h.press('Sentence'); await h.press('Use a random Tatoeba sentence'); }
      await h.press('Start recording'); await h.press('Stop and transcribe');
      await h.input('Confirmed transcript', 'Discard these edits');
      if (previousStage !== 'confirmation') {
        await h.press('Get Feedback');
        assert.ok(h.nodes().some(node => node.props?.accessibilityRole === 'alert'));
      }
      const rerecord = h.press('Re-Record'); h.render();
      assert.deepEqual(calls.at(-1), ['release']);
      assert.equal(h.inputValue('Confirmed transcript'), undefined);
      assert.ok(!h.nodes().some(node => node.props?.title === 'Start recording'));
      release(); await rerecord;
      assert.ok(h.nodes().some(node => node.props?.title === 'Target language: Italian'));
      assert.equal(h.nodes().find(node => node.props?.title === mode).props.accessibilityState.checked, true);
      if (mode === 'Sentence') assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === prompt.english));
      assert.ok(!h.nodes().some(node => node.props?.accessibilityRole === 'alert'));
      const firstAttemptCalls = calls.length;
      await h.press('Start recording'); await h.press('Stop and transcribe');
      assert.equal(h.inputValue('Confirmed transcript'), 'Original words 2');
      assert.equal(calls.length, firstAttemptCalls + 1, 'assessment waits for explicit confirmation');
      await h.input('Confirmed transcript', '  Confirmed new words  ');
      await h.press('Get Feedback');
      assert.deepEqual(calls.slice(firstAttemptCalls).map(call => call[0]), ['transcribe', 'assess', 'review']);
      assert.equal(calls[firstAttemptCalls][1], recordings[1]);
      assert.equal(calls[firstAttemptCalls + 1][1], recordings[1]);
      assert.equal(calls[firstAttemptCalls + 1][2], 'Confirmed new words');
      assert.equal(reviewed.transcription, 'Original words 2');
      assert.equal(reviewed.confirmedReference, 'Confirmed new words');
      assert.equal(reviewed.context.targetLanguage, 'Italian');
      if (mode === 'Sentence') {
        assert.equal(reviewed.context.translation.english, prompt.english);
        assert.equal(reviewed.context.translation.pair.target, prompt.target);
      } else assert.equal(reviewed.context.translation, undefined);
      assert.match(h.text(), /Fresh feedback/);
      h.unmount();
    });
  }
}

for (const failedStage of ['start', 'stop']) {
  test(`${failedStage} capture errors occupy the status above the microphone and clear on retry`, async () => {
    let failing = true;
    const h = mount({}, {
      start: async () => { if (failing && failedStage === 'start') throw Error('private failure'); },
      stop: async () => { if (failing) throw Error('private failure'); },
    });
    await h.press('Start recording');
    if (failedStage === 'stop') await h.press('Stop and transcribe');
    const nodes = h.nodes();
    const alerts = nodes.filter(node => node.props?.accessibilityRole === 'alert');
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].props.accessibilityLiveRegion, 'assertive');
    const mic = nodes.find(node => node.props?.title === 'Start recording');
    assert.ok(mic); assert.ok(nodes.indexOf(alerts[0]) < nodes.indexOf(mic));
    assert.doesNotMatch(h.text(), /private failure/);
    failing = false;
    await h.press('Start recording');
    assert.ok(!h.nodes().some(node => node.props?.accessibilityRole === 'alert'));
    assert.match(h.text(), /Recording\.\.\./);
    h.unmount();
  });
}

test('results panel renders scored words in order and preserves reviewer prose and follow-up summary', async () => {
  const words = [
    { word: 'Creo', accuracyScore: 95 },
    { word: 'tenemos', accuracyScore: 40 },
    { word: 'actividad', accuracyScore: 65 },
    { word: 'ahora' },
  ];
  const prose = '  The sentence flows very well.\n\nKeep practicing “tenemos” and “actividad”.\n  ';
  const h = mount({
    transcribe: async () => ({ text: 'Creo tenemos actividad ahora' }),
    assess: async () => ({ words, locale: 'es-MX' }),
    review: async () => ({ prose, misunderstanding: false }),
  });
  await h.press('Start recording'); await h.press('Stop and transcribe');
  assert.ok(!h.nodes().some(node => node.type === 'Text' && node.props.children === 'Results'));
  await h.press('Get Feedback');
  const nodes = h.nodes();
  const heading = nodes.find(node => node.type === 'Text' && node.props.children === 'Results');
  assert.equal(heading.props.accessibilityRole, 'header');
  const scored = nodes.filter(node => node.type === 'WordFeedback');
  assert.equal(scored.length, words.length);
  scored.forEach((node, index) => assert.equal(node.props.word, words[index]));
  const feedback = nodes.find(node => node.type === 'Text' && node.props.children === prose);
  assert.ok(feedback);
  assert.ok(nodes.indexOf(heading) < nodes.indexOf(scored[0]));
  assert.ok(nodes.indexOf(scored.at(-1)) < nodes.indexOf(feedback));
  assert.doesNotMatch(h.text(), /Your feedback|Azure|GPT|provider|locale|fallible|Example:|Feedback ready|Transcription ready for review/);
  assert.equal(nodes.find(node => node.type === 'FollowupPanel').props.summary, prose);
  h.unmount();
});

test('rapid feedback confirmation submits assessment and review only once', async () => {
  let assessments = 0; let reviews = 0; let resolveAssessment;
  const h = mount({
    transcribe: async () => ({ text: 'hola' }),
    assess: () => { assessments++; return new Promise(resolve => { resolveAssessment = resolve; }); },
    review: async () => { reviews++; return { prose: 'Good job!', misunderstanding: false }; },
  });
  await h.press('Start recording'); await h.press('Stop and transcribe');
  const button = h.nodes().find(node => node.props?.title === 'Get Feedback');
  const pending = button.props.onPress();
  await button.props.onPress(); h.render();
  assert.equal(assessments, 1);
  assert.ok(!h.nodes().some(node => node.props?.title === 'Get Feedback' && !node.props.disabled));
  resolveAssessment({ words: [], locale: 'es-MX' }); await pending; h.render();
  assert.equal(assessments, 1); assert.equal(reviews, 1);
  h.unmount();
});

function assertNoAttribution(h) {
  assert.ok(!h.nodes().some(node => node.type === 'Link' || node.props?.href || node.props?.accessibilityRole === 'link'));
  assert.doesNotMatch(h.text(), /Tatoeba|CC BY|licensed under|creativecommons|https?:\/\//i);
}

for (const language of ['Spanish', 'Italian']) {
  for (const customPrompt of [false, true]) {
    for (const approved of [false, true]) {
      test(`${language} ${customPrompt ? 'custom' : 'paired'} prompt: ${approved ? 'approved' : 'unapproved'} example has no attribution or source links`, async () => {
        const prompt = pairs.getTatoebaPrompts(language)[0];
        const prose = 'Reviewer feedback remains unchanged.\nThis is the second line.';
        let finishReview; let input;
        const h = mount({
          transcribe: async () => ({ text: 'Recorded words' }),
          assess: async () => ({ words: [], locale: language === 'Spanish' ? 'es-MX' : 'it-IT' }),
          review: value => { input = value; return new Promise(resolve => { finishReview = resolve; }); },
        });
        if (language === 'Italian') { await h.press('Target language: Spanish'); await h.press('Italian'); }
        await h.press('Sentence'); await h.press('Use a random Tatoeba sentence');
        if (customPrompt) {
          await h.press('Edit English sentence');
          await h.input('English sentence to translate', 'A custom English prompt.');
          await h.press('Done editing');
        }
        assert.equal(h.text().includes(prompt.target), false);
        assertNoAttribution(h);
        await h.press('Start recording'); await h.press('Stop and transcribe');
        assert.equal(h.text().includes(prompt.target), false);
        const pending = h.press('Get Feedback');
        await Promise.resolve(); h.render();
        assert.equal(typeof finishReview, 'function');
        assert.equal(h.text().includes(prompt.target), false, 'example stays hidden while review is pending');
        assertNoAttribution(h);
        finishReview({ prose, misunderstanding: approved }); await pending;
        assert.equal(input.context.targetLanguage, language);
        assert.equal(!!input.context.translation.pair, !customPrompt);
        const examples = h.nodes().filter(node => node.type === 'Text' && Array.isArray(node.props.children) && node.props.children[0] === 'Example: ');
        assert.equal(examples.length, approved && !customPrompt ? 1 : 0);
        if (examples.length) assert.equal(examples[0].props.children[1], prompt.target);
        else assert.equal(h.text().includes(prompt.target), false);
        assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === prose));
        assertNoAttribution(h);
        h.unmount();
      });
    }
  }
}

test('random prompt hides attribution while reviewer retains the pair and approved canonical example', async () => {
  let reviewed;
  const adapters = {
    transcribe: async () => ({ text: 'Hola.' }),
    assess: async (_audio, reference) => ({ provider: 'azure-speech', locale: 'es-MX', referenceText: reference, scores: {}, words: [] }),
    review: async input => { reviewed = input; return { prose: 'The meaning differs in a way that could confuse someone.', misunderstanding: true }; },
  };
  const h = mount(adapters);
  assert.match(h.text(), /Speaking Practice/);
  assert.doesNotMatch(h.text(), /YOUR SPEAKING NOTEBOOK|Set your intention|Speak freely or try a translation/);
  assert.ok(h.nodes().some(node => node.props?.title === 'New Session'));
  assert.ok(!h.nodes().some(node => node.props?.title === 'Cancel / reset attempt'));
  const freestyle = h.nodes().find(node => node.props?.title === 'Freestyle');
  assert.equal(freestyle.props.accessibilityRole, 'radio');
  assert.equal(freestyle.props.accessibilityState.selected, true);
  await h.press('Sentence');
  assert.equal(h.nodes().find(node => node.props?.title === 'Sentence').props.accessibilityState.selected, true);
  assert.equal(h.nodes().find(node => node.props?.title === 'Start recording').props.disabled, true);
  await h.press('Use a random Tatoeba sentence');
  assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === 'Prompt'));
  assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === 'Hello!'));
  assert.equal(h.inputValue('English sentence to translate'), undefined);
  await h.press('Edit English sentence');
  assert.equal(h.inputValue('English sentence to translate'), 'Hello!');
  assert.equal(h.nodes().find(node => node.type === 'Input').props.autoFocus, true);
  await h.press('Done editing');
  assert.equal(h.inputValue('English sentence to translate'), undefined);
  assert.doesNotMatch(h.text(), /Hola\./);
  assertNoAttribution(h);

  await h.press('Start recording');
  assertNoAttribution(h);
  await h.press('Stop and transcribe');
  assertNoAttribution(h);
  await h.press('Get Feedback');
  assert.equal(reviewed.context.targetLanguage, 'Spanish');
  assert.equal(reviewed.context.translation.english, 'Hello!');
  assert.equal(reviewed.context.translation.pair.target, 'Hola.');
  const prompt = pairs.getTatoebaPrompts('Spanish')[0];
  assert.deepEqual(reviewed.context.translation.pair, {
    target: prompt.target, sourceUrl: prompt.sourceUrl, targetUrl: prompt.targetUrl, attribution: prompt.attribution,
  });
  assert.match(h.text(), /Example:\s+Hola\./);
  assertNoAttribution(h);
  const followup = h.nodes().find(node => node.type === 'FollowupPanel');
  assert.deepEqual(followup.props.attempt.context, reviewed.context);
  followup.props.onRetry(reviewed.context);
  await Promise.resolve(); h.render();
  assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === prompt.english));
  assertNoAttribution(h);
  h.unmount();
});

for (const language of ['Spanish', 'Italian']) {
  for (const action of ['New Session', 'Re-Record']) {
    test(`${action} retains the displayed random ${language} prompt and its reviewer pair without attribution`, async () => {
      const prompts = pairs.getTatoebaPrompts(language);
      const pickLanguages = []; const assessments = []; let reviewed; let captures = 0; let cancellations = 0;
      const recordings = [{ uri: 'discarded.wav' }, { uri: 'retained.wav' }];
      const h = mount({
        transcribe: async () => ({ text: `Transcript ${captures}` }),
        assess: async (audio, reference) => {
          assessments.push({ audio, reference });
          return { words: [], locale: language === 'Spanish' ? 'es-MX' : 'it-IT' };
        },
        review: async input => { reviewed = input; return { prose: 'Fresh review', misunderstanding: false }; },
      }, {
        start: async () => { captures++; }, stop: async () => recordings[captures - 1],
        cancel: async () => { cancellations++; },
      }, selectedLanguage => { pickLanguages.push(selectedLanguage); return prompts[pickLanguages.length - 1]; });
      if (language === 'Italian') { await h.press('Target language: Spanish'); await h.press('Italian'); }
      await h.press('Sentence');
      for (const prompt of prompts.slice(0, 2)) {
        await h.press('Use a random Tatoeba sentence');
        assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === prompt.english));
        assert.equal(h.inputValue('English sentence to translate'), undefined);
        assertNoAttribution(h);
      }
      const prompt = prompts[1];
      assert.deepEqual(pickLanguages, [language, language]);
      await h.press('Start recording'); await h.press('Stop and transcribe');
      await h.input('Confirmed transcript', 'Discard these old transcript edits');
      await h.press(action);
      assert.equal(cancellations, 1);
      assert.equal(h.inputValue('Confirmed transcript'), undefined);
      assert.equal(h.nodes().find(node => node.props?.title === 'Sentence').props.accessibilityState.checked, true);
      assert.ok(h.nodes().some(node => node.props?.title === `Target language: ${language}`));
      assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === prompt.english));
      assert.equal(pickLanguages.length, 2, 'reset must not randomize the retained prompt');
      assertNoAttribution(h);
      await h.press('Start recording'); await h.press('Stop and transcribe');
      assert.equal(h.inputValue('Confirmed transcript'), 'Transcript 2');
      await h.input('Confirmed transcript', 'New confirmed words'); await h.press('Get Feedback');
      assert.deepEqual(assessments, [{ audio: recordings[1], reference: 'New confirmed words' }]);
      assert.equal(reviewed.transcription, 'Transcript 2');
      assert.deepEqual(reviewed.context, { targetLanguage: language, translation: { english: prompt.english, pair: {
        target: prompt.target, sourceUrl: prompt.sourceUrl, targetUrl: prompt.targetUrl, attribution: prompt.attribution,
      } } });
      assertNoAttribution(h);
      h.unmount();
    });
  }
}

test('New Session closes inline prompt editing while retaining the edited custom sentence', async () => {
  const h = mount({});
  await h.press('Sentence'); await h.press('Use a random Tatoeba sentence');
  await h.press('Edit English sentence'); await h.input('English sentence to translate', 'Keep this edited prompt.');
  await h.press('New Session');
  assert.equal(h.inputValue('English sentence to translate'), undefined);
  assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === 'Keep this edited prompt.'));
  assert.equal(h.nodes().find(node => node.props?.title === 'Start recording').props.disabled, false);
  assertNoAttribution(h);
  await h.press('Edit English sentence');
  assert.equal(h.inputValue('English sentence to translate'), 'Keep this edited prompt.');
  h.unmount();
});

test('prompt-row refresh replaces edited text using the selected language and updates reviewer context', async () => {
  const languages = [];
  let reviewed;
  const prompt = pairs.getTatoebaPrompts('Italian')[1];
  const h = mount({
    transcribe: async () => ({ text: 'ciao' }),
    assess: async () => ({ provider: 'azure-speech', locale: 'it-IT', scores: {}, words: [] }),
    review: async input => { reviewed = input; return { prose: 'Good job!', misunderstanding: false }; },
  }, {}, language => { languages.push(language); return prompt; });
  await h.press('Target language: Spanish'); await h.press('Italian');
  await h.press('Sentence'); await h.press('Edit English sentence');
  await h.input('English sentence to translate', 'Replace this draft.');
  const nodes = h.nodes();
  const refresh = nodes.find(node => node.props?.title === 'Use a random Tatoeba sentence');
  const row = nodes.find(node => node.type === 'View' && Array.isArray(node.props.children) && node.props.children.includes(refresh));
  assert.ok(row, 'refresh is a direct child of the prompt row');
  assert.equal(row.props.children.at(-1), refresh);
  await h.press('Use a random Tatoeba sentence');
  assert.deepEqual(languages, ['Italian']);
  assert.equal(h.inputValue('English sentence to translate'), undefined);
  assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === prompt.english));
  assert.doesNotMatch(h.text(), /Replace this draft/);
  await h.press('Start recording');
  assert.ok(!h.nodes().some(node => node.props?.title === 'Use a random Tatoeba sentence'));
  await h.press('Stop and transcribe'); await h.press('Get Feedback');
  assert.equal(reviewed.context.targetLanguage, 'Italian');
  assert.equal(reviewed.context.translation.english, prompt.english);
  assert.equal(reviewed.context.translation.pair.target, prompt.target);
  h.unmount();
});

test('editing a random prompt removes its Tatoeba reference before review', async () => {
  let reviewed;
  const h = mount({
    transcribe: async () => ({ text: 'ciao' }),
    assess: async (_audio, reference) => ({ provider: 'azure-speech', locale: 'es-MX', referenceText: reference, scores: {}, words: [] }),
    review: async input => { reviewed = input; return { prose: 'Good job!', misunderstanding: false }; },
  });
  await h.press('Sentence'); await h.press('Use a random Tatoeba sentence');
  await h.press('Edit English sentence');
  await h.input('English sentence to translate', 'A different prompt.');
  await h.press('Done editing');
  assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === 'A different prompt.'));
  assertNoAttribution(h);
  await h.press('Start recording'); await h.press('Stop and transcribe'); await h.press('Get Feedback');
  assert.equal(reviewed.context.translation.english, 'A different prompt.');
  assert.equal(reviewed.context.translation.pair, undefined);
  h.unmount();
});

test('screen reuses the audio pipeline and hands unchanged review context and prose to follow-up', async () => {
  const calls = [];
  const audio = { uri: 'original.wav', mimeType: 'audio/wav', sampleRateHz: 16000, channels: 1, bitsPerSample: 16 };
  const assessment = { provider: 'azure-speech', locale: 'es-MX', referenceText: 'Hola corregido', scores: {}, words: [] };
  const prose = 'Keep this feedback exactly.\nA second paragraph with punctuation!';
  let reviewerInput;
  const h = mount({
    transcribe: async value => { calls.push('transcribe'); assert.equal(value, audio); return { text: 'Hola original' }; },
    assess: async (value, reference) => {
      calls.push('assess'); assert.equal(value, audio); assert.equal(reference, 'Hola corregido'); return assessment;
    },
    review: async input => { calls.push('review'); reviewerInput = input; return { prose, misunderstanding: false }; },
  }, { stop: async () => audio });
  await h.press('Sentence');
  await h.press('Use a random Tatoeba sentence');
  await h.press('Start recording');
  assert.deepEqual(calls, []);
  await h.press('Stop and transcribe');
  assert.deepEqual(calls, ['transcribe']);
  await h.input('Confirmed transcript', '  Hola corregido  ');
  await h.press('Get Feedback');
  assert.deepEqual(calls, ['transcribe', 'assess', 'review']);
  const prompt = pairs.getTatoebaPrompts('Spanish')[0];
  assert.deepEqual(reviewerInput, {
    nativeLanguage: 'English',
    context: { targetLanguage: 'Spanish', translation: { english: prompt.english, pair: {
      target: prompt.target, sourceUrl: prompt.sourceUrl, targetUrl: prompt.targetUrl, attribution: prompt.attribution,
    } } },
    transcription: 'Hola original', confirmedReference: 'Hola corregido', azure: assessment,
  });
  assert.equal(JSON.stringify(reviewerInput).includes(audio.uri), false);
  assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === prose));
  assert.doesNotMatch(h.text(), /Example:/);
  const followup = h.nodes().find(node => node.type === 'FollowupPanel');
  assert.deepEqual(followup.props.attempt, reviewerInput);
  assert.equal(followup.props.summary, prose);
  // The answered state must use the same retry/reset path as initial results.
  followup.props.onViewChange('results-with-follow-up-history'); h.render();
  assert.ok(h.nodes().some(node => node.type === 'FollowupPanel'));
  await followup.props.onRetry(reviewerInput.context); h.render();
  assert.equal(h.inputValue('Confirmed transcript'), undefined);
  assert.ok(!h.nodes().some(node => node.type === 'FollowupPanel'));
  assert.ok(!h.nodes().some(node => node.type === 'Text' && node.props.children === prose));
  assert.equal(h.nodes().find(node => node.props?.title === 'Sentence').props.accessibilityState.checked, true);
  assert.ok(h.nodes().some(node => node.props?.title === 'Target language: Spanish'));
  assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === prompt.english));
  assert.equal(h.inputValue('English sentence to translate'), undefined);
  assert.ok(h.nodes().some(node => node.props?.title === 'Start recording'));
  assert.deepEqual(calls, ['transcribe', 'assess', 'review']);
  h.unmount();
});

for (const stage of ['recording', 'transcript', 'results', 'follow-up-composition', 'results-with-follow-up-history']) {
  test(`New Session clears ${stage} and keeps language, sentence mode, and prompt`, async () => {
    let cancellations = 0;
    let transcriptions = 0;
    const h = mount({
      transcribe: async () => ({ text: `Transcript ${++transcriptions}` }),
      assess: async () => ({ words: [], locale: 'it-IT' }),
      review: async () => ({ prose: 'Previous feedback', misunderstanding: false }),
    }, { cancel: async () => { cancellations++; } });
    await h.press('Target language: Spanish'); await h.press('Italian');
    await h.press('Sentence'); await h.press('Edit English sentence');
    await h.input('English sentence to translate', 'Keep this custom sentence.');
    await h.press('Done editing'); await h.press('Start recording');
    if (stage !== 'recording') await h.press('Stop and transcribe');
    if (!['recording', 'transcript'].includes(stage)) {
      await h.press('Get Feedback');
      const panel = h.nodes().find(node => node.type === 'FollowupPanel');
      assert.ok(panel);
      if (stage.startsWith('follow-up') || stage.endsWith('history')) { panel.props.onViewChange(stage); h.render(); }
    }
    const reset = h.press('New Session'); h.render();
    assert.ok(!h.nodes().some(node => node.type === 'FollowupPanel'));
    assert.equal(h.inputValue('Confirmed transcript'), undefined);
    assert.doesNotMatch(h.text(), /Previous feedback|Transcript 1|Recording\.\.\./);
    assert.equal(h.nodes().find(node => node.props?.title === 'New Session').props.disabled, true);
    await reset;
    assert.equal(cancellations, 1);
    assert.ok(h.nodes().some(node => node.props?.title === 'Target language: Italian'));
    assert.equal(h.nodes().find(node => node.props?.title === 'Sentence').props.accessibilityState.checked, true);
    assert.ok(h.nodes().some(node => node.type === 'Text' && node.props.children === 'Keep this custom sentence.'));
    assert.equal(h.nodes().find(node => node.props?.title === 'Start recording').props.disabled, false);
    await h.press('Start recording'); await h.press('Stop and transcribe');
    assert.equal(h.inputValue('Confirmed transcript'), `Transcript ${transcriptions}`);
    assert.ok(!h.nodes().some(node => node.type === 'FollowupPanel'));
    h.unmount();
  });
}

test('New Session retains freestyle and ignores transcription completing after reset', async () => {
  let finish;
  const h = mount({ transcribe: () => new Promise(resolve => { finish = resolve; }) });
  await h.press('Start recording');
  const pending = h.press('Stop and transcribe');
  await Promise.resolve(); h.render();
  assert.equal(typeof finish, 'function');
  await h.press('New Session');
  assert.match(h.text(), /Start speaking…/);
  assert.equal(h.nodes().find(node => node.props?.title === 'Freestyle').props.accessibilityState.checked, true);
  finish({ text: 'Stale transcription' }); await pending;
  assert.equal(h.inputValue('Confirmed transcript'), undefined);
  assert.doesNotMatch(h.text(), /Stale transcription/);
  assert.ok(h.nodes().some(node => node.props?.title === 'Start recording'));
  h.unmount();
});

for (const pendingStage of ['start', 'stop', 'transcription', 'assessment', 'review']) {
  test(`back invalidates pending ${pendingStage} before capture cleanup finishes`, async () => {
    let resolveWork; let resolveCleanup;
    const work = new Promise(resolve => { resolveWork = resolve; });
    const cleanup = new Promise(resolve => { resolveCleanup = resolve; });
    let cancelled = false;
    const assessment = { provider: 'azure-speech', locale: 'es-MX', scores: {}, words: [] };
    const h = mount({
      transcribe: async () => pendingStage === 'transcription' ? work : { text: 'Hola' },
      assess: async () => pendingStage === 'assessment' ? work : assessment,
      review: async () => pendingStage === 'review' ? work : { prose: 'Good job!', misunderstanding: false },
    }, {
      start: async () => { if (pendingStage === 'start') await work; },
      stop: async () => pendingStage === 'stop' ? work : { uri: 'attempt.wav' },
      cancel: async () => { cancelled = true; await cleanup; },
    });
    const pressWithoutWaiting = title => {
      const button = h.nodes().find(node => node.props?.title === title);
      assert.ok(button, title);
      const pending = button.props.onPress(); h.render(); return pending;
    };
    let pending = pressWithoutWaiting('Start recording');
    if (pendingStage !== 'start') {
      await pending; h.render();
      pending = pressWithoutWaiting('Stop and transcribe');
      if (pendingStage === 'assessment' || pendingStage === 'review') {
        await pending; h.render();
        pending = pressWithoutWaiting('Get Feedback');
        await Promise.resolve();
      }
    }
    const leaving = pressWithoutWaiting('Back to lessons');
    assert.equal(cancelled, true);
    resolveWork(pendingStage === 'stop' ? { uri: 'attempt.wav' }
      : pendingStage === 'transcription' ? { text: 'Late transcript' }
      : pendingStage === 'assessment' ? assessment : { prose: 'Late feedback', misunderstanding: false });
    await pending; h.render();
    assert.equal(h.inputValue('Confirmed transcript'), undefined);
    assert.doesNotMatch(h.text(), /Late transcript|Late feedback|Good job!/);
    assert.ok(!h.nodes().some(node => node.props?.title === 'Start recording'));
    resolveCleanup(); await leaving;
    h.unmount();
  });
}
