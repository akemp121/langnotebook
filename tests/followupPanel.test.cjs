const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
function load(file, imports) {
  const m = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  new Function('require', 'exports', code)(id => imports[id] ?? require(id), m.exports);
  return m.exports;
}
const session = load('src/speaking/followupSession.ts', {});
function mount(adapter, renderPanel, onViewChange, attempt = { context: { targetLanguage: 'Italian' } }) {
  const states = []; const cleanups = []; let index = 0; let tree;
  const react = {
    useState(initial) { const i = index++; if (!(i in states)) states[i] = typeof initial === 'function' ? initial() : initial; return [states[i], v => { states[i] = v; }]; },
    useReducer(fn, initial) { const i = index++; if (!(i in states)) states[i] = initial; return [states[i], () => { states[i] = fn(states[i]); }]; },
    useEffect(effect, deps) {
      const i = index++;
      if (!(i in states) || deps.some((dep, j) => dep !== states[i].deps[j])) {
        states[i]?.cleanup?.();
        const cleanup = effect(); states[i] = { deps, cleanup }; cleanups.push(cleanup);
      }
    },
  };
  const { FollowupPanel } = load('src/speaking/FollowupPanel.tsx', { react, 'react-native': { TextInput: 'Input', View: 'View' }, './PracticeUI': { PracticeFollowupHistory: 'History', PracticeButton: 'Button', PracticeText: 'Text', PracticeStatus: props => ({ type: 'Text', props: { ...props, accessibilityLiveRegion: props.error ? 'assertive' : 'polite', accessibilityRole: props.error ? 'alert' : 'text' } }), practiceStyles: {} }, './followupSession': session });
  let retried;
  const props = { attempt, summary: 'Good job!', adapter, renderPanel, onViewChange, onRetry: context => { retried = context; } };
  function nodes(n) { if (n && typeof n.type === 'function') return nodes(n.type(n.props)); return !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(nodes) : [n, ...nodes(n.props?.children)]; }
  const h = {
    render() { index = 0; const inner = FollowupPanel(props); tree = inner.type(inner.props); return h; },
    nodes(root = tree) { return nodes(root); },
    texts() { return h.nodes().filter(n => n.type === 'Text').map(n => n.props.children); },
    question(value) {
      if (!h.nodes().some(n => n.type === 'Input')) {
        h.nodes().find(n => n.type === 'Button' && n.props.title === 'Ask Question').props.onPress(); h.render();
      }
      h.nodes().find(n => n.type === 'Input').props.onChangeText(value); h.render();
    },
    async press(title) { const b = h.nodes().find(n => n.type === 'Button' && n.props.title === title); assert.ok(b); assert.ok(!b.props.disabled); const pending = b.props.onPress(); h.render(); await pending; h.render(); },
    unmount() { cleanups.forEach(fn => fn?.()); },
    retried: () => retried,
  };
  return h.render();
}
test('normal results show light Ask Question and dark Retry actions below the panel', async () => {
  const h = mount(async () => ({ prose: 'Answer', misunderstanding: false }), content => ({ type: 'Panel', props: { children: content } }));
  const nodes = h.nodes();
  const panel = nodes.find(node => node.type === 'Panel');
  assert.equal(panel.props.children, null);
  const ask = nodes.find(node => node.props?.title === 'Ask Question');
  const retry = nodes.find(node => node.props?.title === 'Retry');
  assert.equal(ask.props.variant, 'secondary');
  assert.equal(retry.props.variant, undefined);
  const row = nodes.find(node => node.type === 'View' && node.props.children?.props?.children?.includes(ask));
  assert.ok(row);
  const wrapper = nodes.find(node => node.type === 'View' && node.props.children?.[0] === panel);
  assert.equal(wrapper.props.children[1], row);
  assert.ok(!h.nodes().some(node => node.type === 'Input'));
  assert.ok(!h.texts().includes('Keep the conversation going'));
  await h.press('Ask Question');
  const composingPanel = h.nodes().find(node => node.type === 'Panel');
  assert.ok(composingPanel.props.children, 'composer is rendered in the panel slot');
  const input = h.nodes().find(node => node.type === 'Input');
  assert.ok(input);
  assert.equal(input.props.autoFocus, true);
  assert.equal(input.props.multiline, true);
  assert.equal(input.props.maxLength, 2000);
  assert.ok(h.texts().includes('Follow-Up'));
  assert.equal(h.nodes().find(node => node.props?.title === 'Send').props.disabled, true);
  h.question('   ');
  assert.equal(h.nodes().find(node => node.props?.title === 'Send').props.disabled, true);
  h.question('Explain this');
  assert.equal(h.nodes().find(node => node.props?.title === 'Send').props.disabled, false);
  assert.equal(h.nodes().find(node => node.props?.title === 'Cancel').props.variant, 'secondary');
  h.unmount();
});

test('Cancel closes composition, discards the draft and restores normal results without a request', async () => {
  const requests = []; const views = [];
  const h = mount(async request => { requests.push(request); return { prose: 'Answer', misunderstanding: false }; },
    content => ({ type: 'Panel', props: { children: content } }), view => views.push(view));
  for (const draft of ['', '   ', 'Discard this unsent question']) {
    await h.press('Ask Question');
    h.question(draft);
    assert.equal(views.at(-1), 'follow-up-composition');
    await h.press('Cancel');
    assert.equal(views.at(-1), 'results');
    assert.ok(!h.nodes().some(node => node.type === 'Input'));
    assert.ok(!h.nodes().some(node => node.props?.title === 'Send'));
    assert.equal(h.nodes().find(node => node.type === 'Panel').props.children, null);
    assert.ok(h.nodes().some(node => node.props?.title === 'Ask Question'));
    assert.ok(h.nodes().some(node => node.props?.title === 'Retry'));
    assert.deepEqual(requests, []);
  }
  await h.press('Ask Question');
  assert.equal(h.nodes().find(node => node.type === 'Input').props.value, '');
  h.question('The only submitted question'); await h.press('Send');
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0].messages, []);
  assert.equal(requests[0].question, 'The only submitted question');
  h.unmount();
});

test('Cancel after a failed send clears the error/draft but retains earlier answered turns', async () => {
  const requests = []; let fail = false; const views = [];
  const h = mount(async request => {
    requests.push(request);
    if (fail) throw Error('failed');
    return { prose: 'Earlier answer', misunderstanding: false };
  }, undefined, view => views.push(view));
  h.question('Earlier question'); await h.press('Send');
  h.question('Discarded draft'); await h.press('Cancel');
  assert.equal(views.at(-1), 'results-with-follow-up-history');
  assert.ok(h.texts().includes('Earlier question')); assert.ok(h.texts().includes('Earlier answer'));
  assert.equal(requests.length, 1);
  fail = true; h.question('Failed question'); await h.press('Send');
  assert.ok(h.nodes().some(node => node.props?.accessibilityRole === 'alert'));
  await h.press('Cancel');
  assert.ok(!h.nodes().some(node => node.props?.accessibilityRole === 'alert'));
  assert.equal(views.at(-1), 'results-with-follow-up-history');
  assert.ok(h.texts().includes('Earlier answer'));
  await h.press('Ask Question');
  assert.equal(h.nodes().find(node => node.type === 'Input').props.value, '');
  fail = false; h.question('Fresh question'); await h.press('Send');
  assert.deepEqual(requests.at(-1).messages, [{ question: 'Earlier question', answer: 'Earlier answer' }]);
  assert.equal(requests.at(-1).question, 'Fresh question');
  h.unmount();
});

test('Send uses the current attempt session and renders the question and verbatim answer inside results', async () => {
  const requests = []; const views = []; let finish;
  const answer = '  “Creo que” means “I believe that”.\n\nKeep this answer exactly.  ';
  const h = mount(request => { requests.push(request); return new Promise(resolve => { finish = resolve; }); },
    content => ({ type: 'Panel', props: { children: content } }), view => views.push(view));
  await h.press('Ask Question'); h.question('  How is creo different?  ');
  const send = h.nodes().find(node => node.props?.title === 'Send');
  const pending = h.press('Send');
  await send.props.onPress(); h.render();
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0], {
    attempt: { context: { targetLanguage: 'Italian' } }, summary: 'Good job!', messages: [], question: 'How is creo different?',
  });
  assert.equal(views.at(-1), 'follow-up-composition');
  finish({ prose: answer, misunderstanding: false }); await pending;
  const panel = h.nodes().find(node => node.type === 'Panel');
  const inside = h.nodes(panel);
  const texts = inside.filter(node => node.type === 'Text').map(node => node.props.children);
  assert.ok(texts.includes('Follow-Up')); assert.ok(texts.includes('You:')); assert.ok(texts.includes('Agent:'));
  assert.equal(texts.filter(text => text === 'How is creo different?').length, 1);
  assert.equal(texts.filter(text => text === answer).length, 1);
  assert.ok(texts.indexOf('How is creo different?') < texts.indexOf(answer));
  assert.equal(views.at(-1), 'results-with-follow-up-history');
  assert.ok(!h.nodes().some(node => node.type === 'Input'));
  assert.ok(h.nodes().some(node => node.props?.title === 'Ask Question'));
  assert.ok(h.nodes().some(node => node.props?.title === 'Retry'));
  h.unmount();
});

test('repeated follow-ups show each answer once below the input, associated with its question', async () => {
  let count = 0;
  const h = mount(async () => ({ prose: `Answer ${++count}`, misunderstanding: false }));
  for (let i = 1; i <= 3; i++) {
    h.question(`Question ${i}`); await h.press('Send');
    const nodes = h.nodes(); const input = nodes.findIndex(n => n.type === 'Input');
    for (let j = 1; j <= i; j++) {
      assert.equal(h.texts().filter(t => t === `Answer ${j}`).length, 1);
      assert.equal(h.texts().filter(t => t === `Question ${j}`).length, 1);
      const card = nodes.find(n => n.type === 'View' && Array.isArray(n.props.children) && n.props.children.some(child => child?.props?.children === `Answer ${j}`));
      assert.ok(card); assert.ok(nodes.indexOf(card) > input);
      assert.equal(nodes.find(n => n.type === 'Text' && n.props.children === `Answer ${j}`).props.accessibilityLiveRegion, 'polite');
    }
    assert.ok(!h.texts().some(t => typeof t === 'string' && /GPT:?/.test(t)));
  }
  await h.press('Retry'); assert.deepEqual(h.retried(), { targetLanguage: 'Italian' });
  assert.ok(!h.texts().some(t => typeof t === 'string' && /^Answer /.test(t)));
  h.unmount();
});
for (const context of [
  { targetLanguage: 'Spanish' },
  { targetLanguage: 'Italian', translation: { english: 'Hello!', pair: { target: 'Ciao!', sourceUrl: 'source', targetUrl: 'target', attribution: 'credit' } } },
]) {
  test(`Retry beneath answered results clears long history and returns the original ${context.translation ? 'sentence' : 'freestyle'} setup`, async () => {
    let count = 0; const views = [];
    const h = mount(async () => ({ prose: `Answer ${++count}`, misunderstanding: false }),
      content => ({ type: 'Panel', props: { children: content } }), view => views.push(view),
      { context, transcription: 'Original words', confirmedReference: 'Edited words', azure: { words: [] } });
    for (let i = 1; i <= 15; i++) { h.question(`Question ${i}`); await h.press('Send'); }
    assert.equal(views.at(-1), 'results-with-follow-up-history');
    const nodes = h.nodes();
    const panel = nodes.find(node => node.type === 'Panel');
    const retry = nodes.find(node => node.props?.title === 'Retry');
    assert.ok(retry); assert.ok(!retry.props.disabled);
    assert.ok(nodes.some(node => node.props?.title === 'Ask Question'));
    assert.ok(!h.nodes(panel).includes(retry), 'Retry remains outside the scrollable results panel');
    assert.ok(nodes.indexOf(panel) < nodes.indexOf(retry));
    await h.press('Retry');
    assert.deepEqual(h.retried(), context);
    assert.notEqual(h.retried(), context, 'retry returns an independent setup snapshot');
    assert.equal(views.at(-1), 'results');
    assert.equal(h.nodes().find(node => node.type === 'Panel').props.children, null);
    assert.ok(!h.nodes().some(node => node.type === 'History' || node.type === 'Input'));
    assert.ok(!h.texts().some(text => typeof text === 'string' && /^(Question|Answer) \d+$/.test(text)));
    assert.equal(count, 15, 'retry itself makes no follow-up request');
    h.unmount();
  });
}

test('Retry is available before any question and clears an open draft', async () => {
  const h = mount(async () => ({ prose: 'Unused', misunderstanding: false }));
  assert.ok(h.nodes().some(node => node.type === 'Button' && node.props.title === 'Retry'));
  h.question('Discard this draft');
  await h.press('Cancel');
  await h.press('Retry');
  assert.deepEqual(h.retried(), { targetLanguage: 'Italian' });
  assert.ok(!h.nodes().some(node => node.type === 'Input'));
  await h.press('Ask Question');
  assert.equal(h.nodes().find(node => node.type === 'Input').props.value, '');
  h.unmount();
});

test('pending send disables the composer and actions until answered, then Retry clears history', async () => {
  let finish;
  const h = mount(() => new Promise(resolve => { finish = resolve; }));
  h.question('Pending question');
  const pending = h.press('Send');
  assert.equal(h.nodes().find(node => node.type === 'Input').props.editable, false);
  assert.equal(h.nodes().find(node => node.props?.title === 'Sending…').props.disabled, true);
  assert.equal(h.nodes().find(node => node.props?.title === 'Cancel').props.disabled, true);
  assert.ok(!h.nodes().some(node => node.props?.title === 'Retry'));
  finish({ prose: 'Answer', misunderstanding: false }); await pending;
  await h.press('Retry');
  assert.deepEqual(h.retried(), { targetLanguage: 'Italian' });
  assert.ok(!h.texts().includes('Answer'));
  assert.ok(!h.nodes().some(node => node.type === 'Input'));
  h.unmount();
});

test('unmounting for a new session discards answered history, composer draft and late answers', async () => {
  let finish;
  let count = 0;
  const adapter = async () => ++count === 1 ? { prose: 'Old answer', misunderstanding: false } : new Promise(resolve => { finish = resolve; });
  const old = mount(adapter);
  old.question('Old question'); await old.press('Send');
  old.question('Pending question');
  const pending = old.press('Send');
  old.unmount();
  const fresh = mount(adapter);
  finish({ prose: 'Late answer', misunderstanding: false }); await pending;
  assert.ok(!fresh.texts().some(text => ['Old answer', 'Old question', 'Pending question', 'Late answer'].includes(text)));
  assert.ok(!fresh.nodes().some(node => node.type === 'Input'));
  await fresh.press('Ask Question');
  assert.equal(fresh.nodes().find(node => node.type === 'Input').props.value, '');
  fresh.question('Unsent draft'); fresh.unmount();
  const next = mount(adapter);
  await next.press('Ask Question');
  assert.equal(next.nodes().find(node => node.type === 'Input').props.value, '');
  next.unmount();
});

test('follow-up answers are displayed verbatim without implementation caveats', async () => {
  const answer = '  Keep this exact answer.\n\nAzure is part of the generated answer, not UI copy.\n  ';
  const h = mount(async () => ({ prose: answer, misunderstanding: false }));
  h.question('Explain this feedback'); await h.press('Send');
  assert.ok(h.texts().includes(answer));
  assert.ok(!h.texts().some(text => typeof text === 'string' && /This conversation is temporary/.test(text)));
  h.unmount();
});

test('ongoing exchanges retain every ordered pair through repeated later failures and retries', async () => {
  const requests = []; const answered = []; let failure;
  const h = mount(async request => {
    requests.push(request);
    if (failure === 'network') throw Error('private provider failure');
    if (failure === 'blank') return { prose: '   ', misunderstanding: false };
    return { prose: `Answer ${answered.length + 1}`, misunderstanding: false };
  }, content => ({ type: 'Panel', props: { children: content } }));
  const history = () => h.nodes(h.nodes().find(node => node.type === 'Panel'))
    .filter(node => node.type === 'Text' && typeof node.props.children === 'string' && /^(Question|Answer) \d+$/.test(node.props.children))
    .map(node => node.props.children);
  for (let i = 1; i <= 16; i++) {
    assert.ok(h.nodes().some(node => node.props?.title === 'Ask Question'));
    await h.press('Ask Question');
    assert.equal(h.nodes().find(node => node.type === 'Input').props.value, '');
    h.question(`Question ${i}`);
    const previous = answered.flatMap(turn => [turn.question, turn.answer]);
    if (i === 3 || i === 15) {
      for (failure of ['network', 'blank']) {
        await h.press('Send');
        assert.deepEqual(history(), previous);
        assert.deepEqual(requests.at(-1).messages, answered);
        assert.equal(h.nodes().find(node => node.type === 'Input').props.value, `Question ${i}`);
        assert.ok(h.nodes().some(node => node.props?.accessibilityRole === 'alert'));
        assert.equal(h.nodes().find(node => node.props?.title === 'Send').props.disabled, false);
        assert.ok(!h.texts().includes('private provider failure'));
      }
    }
    failure = undefined;
    await h.press('Send');
    assert.deepEqual(requests.at(-1).messages, answered);
    assert.equal(requests.at(-1).question, `Question ${i}`);
    answered.push({ question: `Question ${i}`, answer: `Answer ${i}` });
    assert.deepEqual(history(), answered.flatMap(turn => [turn.question, turn.answer]));
    assert.ok(!h.nodes().some(node => node.type === 'Input'));
    assert.ok(!h.nodes().some(node => node.props?.accessibilityRole === 'alert'));
    assert.ok(h.nodes().some(node => node.props?.title === 'Ask Question'));
    assert.ok(h.nodes().some(node => node.props?.title === 'Retry'));
  }
  assert.equal(requests.length, 20);
  const historyArea = h.nodes().find(node => node.type === 'History');
  assert.ok(historyArea);
  assert.equal(h.nodes(historyArea).filter(node => node.type === 'Text' && /^Answer \d+$/.test(node.props.children)).length, 16);
  await h.press('Ask Question');
  assert.ok(!h.nodes(h.nodes().find(node => node.type === 'History')).some(node => node.type === 'Input'));
  assert.ok(h.nodes().some(node => node.type === 'Input'));
  assert.ok(!h.texts().some(text => typeof text === 'string' && /limit reached/i.test(text)));
  h.unmount();
});

test('rapid Send and stale Cancel cannot close a pending composer or lose an earlier answer', async () => {
  const requests = []; let finish; const views = [];
  const h = mount(async request => {
    requests.push(request);
    return requests.length === 1 ? { prose: 'First answer', misunderstanding: false }
      : new Promise(resolve => { finish = resolve; });
  }, content => ({ type: 'Panel', props: { children: content } }), view => views.push(view));
  h.question('First question'); await h.press('Send');
  await h.press('Ask Question'); h.question('Second question');
  const send = h.nodes().find(node => node.props?.title === 'Send');
  const cancel = h.nodes().find(node => node.props?.title === 'Cancel');
  const pending = h.press('Send');
  await send.props.onPress();
  cancel.props.onPress(); h.render();
  assert.equal(requests.length, 2);
  assert.equal(views.at(-1), 'follow-up-composition');
  assert.equal(h.nodes().find(node => node.type === 'Input').props.value, 'Second question');
  assert.equal(h.nodes().find(node => node.type === 'Input').props.editable, false);
  assert.ok(h.texts().includes('First answer'));
  assert.deepEqual(requests[1].messages, [{ question: 'First question', answer: 'First answer' }]);
  finish({ prose: 'Second answer', misunderstanding: false }); await pending;
  assert.equal(views.at(-1), 'results-with-follow-up-history');
  for (const text of ['First question', 'First answer', 'Second question', 'Second answer']) {
    assert.equal(h.texts().filter(value => value === text).length, 1);
  }
  await h.press('Ask Question');
  assert.equal(h.nodes().find(node => node.type === 'Input').props.value, '');
  await h.press('Cancel');
  assert.equal(requests.length, 2);
  assert.equal(views.at(-1), 'results-with-follow-up-history');
  h.unmount();
});

test('pending and error preserve prior answers without duplicates and allow question retry', async () => {
  let next; let fail = false;
  const h = mount(async () => { if (fail) throw Error(); return new Promise(resolve => { next = resolve; }); });
  h.question('First'); const first = h.press('Send');
  assert.ok(h.texts().includes('Getting a follow-up answer.'));
  next({ prose: 'First answer', misunderstanding: false }); await first;
  fail = true; h.question('Second'); await h.press('Send');
  assert.equal(h.texts().filter(t => t === 'First answer').length, 1);
  assert.ok(h.nodes().some(n => n.props.accessibilityRole === 'alert'));
  assert.equal(h.nodes().find(n => n.type === 'Input').props.value, 'Second');
  fail = false; const retry = h.press('Send'); next({ prose: 'Second answer', misunderstanding: false }); await retry;
  assert.equal(h.texts().filter(t => t === 'Second answer').length, 1);
  assert.equal(h.texts().filter(t => t === 'First answer').length, 1);
  h.unmount();
});
