const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const theme = { fonts: { body: 'Roboto-Regular', heading: 'Michroma-Regular' }, palette: { text: '#303030' }, radii: {}, spacing: { xs: 6, sm: 10, md: 16, lg: 24 } };
const m = { exports: {} };
const code = ts.transpileModule(fs.readFileSync('src/speaking/PracticeUI.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
new Function('require', 'exports', code)(id => id === 'react-native' ? { Pressable: 'Pressable', View: 'View', Text: 'Text', StyleSheet: { create: value => value } } : id === '../styles/theme' ? theme : require(id), m.exports);
const { practiceStyles: styles, PracticeButton, PracticeModeSelector, PracticeHeader, PracticeLanguageSelector, PracticeNewSessionButton, PracticePanel } = m.exports;
const flatten = values => Object.assign({}, ...values.filter(Boolean));

test('practice visual system uses a white narrow column, geometric headings and borderless gray panel', () => {
  assert.equal(styles.content.backgroundColor, '#fff');
  assert.equal(styles.content.maxWidth, 640);
  assert.equal(styles.content.width, '100%');
  assert.equal(styles.content.alignSelf, 'center');
  assert.equal(styles.title.fontFamily, 'Michroma-Regular');
  assert.equal(styles.card.backgroundColor, '#efefef');
  assert.equal(styles.card.borderRadius, 12);
  assert.equal(styles.card.borderWidth, undefined);
  assert.equal(styles.inset.backgroundColor, undefined);
});

test('desktop header and panel share the compact column with controls below the title and session at the right', () => {
  const language = PracticeLanguageSelector({ language: 'Spanish', expanded: false, disabled: false, onToggle() {}, onSelect() {} });
  const mode = PracticeModeSelector({ sentence: false, disabled: false, onChange() {} });
  const session = PracticeNewSessionButton({ disabled: false, onPress() {} });
  const controls = [language, mode, session];
  const header = PracticeHeader({ onBack() {}, children: controls });
  const [back, title, row] = header.props.children;
  assert.equal(back.props.accessibilityLabel, 'Back to lessons');
  assert.equal(title.props.children, 'Speaking Practice');
  assert.equal(row.props.children, controls);
  assert.equal(row.props.style, styles.controls);
  assert.equal(styles.header.width, '100%');
  assert.equal(styles.controls.width, '100%');
  assert.equal(styles.controls.flexDirection, 'row');
  assert.equal(styles.controls.alignItems, 'flex-end');
  assert.equal(styles.controls.columnGap, 24);
  assert.equal(session.props.style.marginLeft, 'auto');
  assert.equal(session.props.style.flexShrink, 0);
  assert.equal(session.props.style.alignSelf, 'flex-end');
  assert.equal(styles.controlGroup.alignItems, 'flex-start');
  assert.equal(styles.lightButton.alignSelf, 'flex-start');
  const panel = PracticePanel({ children: 'Attempt' });
  assert.equal(panel.props.style.width, '100%');
  assert.equal(styles.content.maxWidth, 640);
  assert.equal(styles.content.alignSelf, 'center');
});

test('primary, inactive and back controls have distinct treatments and touch-sized targets', () => {
  const primary = PracticeButton({ title: 'Get Feedback' });
  const secondary = PracticeButton({ title: 'Spanish', variant: 'secondary' });
  const back = PracticeButton({ title: 'Back', variant: 'back' });
  assert.equal(flatten(primary.props.style({ pressed: false })).backgroundColor, '#646464');
  assert.equal(flatten(secondary.props.style({ pressed: false })).backgroundColor, '#efefef');
  assert.equal(flatten(back.props.style({ pressed: false })).borderRadius, 22);
  assert.ok(styles.button.minHeight >= 44);
  assert.ok(styles.segment.minHeight >= 44);
  assert.equal(styles.microphone.width, styles.microphone.height);
  assert.equal(styles.microphone.borderRadius * 2, styles.microphone.width);
  const modes = PracticeModeSelector({ sentence: true, disabled: false, onChange() {} });
  const options = modes.props.children[1].props.children;
  assert.equal(options[0].props.accessibilityState.selected, false);
  assert.equal(options[1].props.accessibilityState.selected, true);
  assert.ok(options[1].props.style({ pressed: false }).includes(styles.selectedSegment));
});
