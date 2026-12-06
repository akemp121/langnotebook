const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const theme = { fonts: { body: 'Roboto-Regular', heading: 'Michroma-Regular' }, palette: { text: '#303030' }, radii: {}, spacing: { xs: 6, sm: 10, md: 16, lg: 24 } };
let viewport = { width: 1024, fontScale: 1 };
let focused = false;
let platform = 'web';
let actionSheet;
const announcements = [];
const m = { exports: {} };
const code = ts.transpileModule(fs.readFileSync('src/speaking/PracticeUI.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
new Function('require', 'exports', code)(id => id === '@react-native-picker/picker' ? { Picker: Object.assign(() => null, { Item: 'PickerItem' }) } : id === 'react' ? { useState: () => [focused, value => { focused = value; }], useEffect: effect => effect() } : id === 'react-native' ? { ActionSheetIOS: { showActionSheetWithOptions: (options, select) => { actionSheet = { options, select }; } }, Platform: { get OS() { return platform; } }, AccessibilityInfo: { announceForAccessibility: text => announcements.push(text) }, useWindowDimensions: () => ({ height: 800, ...viewport }), ScrollView: 'ScrollView', Pressable: 'Pressable', View: 'View', Text: 'Text', StyleSheet: { create: value => value } } : id === '../styles/theme' ? theme : require(id), m.exports);
const { practiceStyles: styles, PracticeButton, PracticeModeSelector, PracticeHeader, PracticeLanguageSelector, PracticeNewSessionButton, PracticePanel, PracticeControl, PracticeStatus, PracticeFollowupHistory } = m.exports;
const flatten = values => Object.assign({}, ...values.flat(Infinity).filter(Boolean));

test('ScreenShell retains safe-area containment and a vertically scrollable full-height page', () => {
  const shell = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync('src/components/ScreenShell.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  new Function('require', 'exports', source)(id => ({
    'react-native': { ScrollView: 'ScrollView', View: 'View', StyleSheet: { create: value => value } },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    '@/hooks/useResponsiveWidth': { useResponsiveWidth: () => 320 },
    '@/styles/theme': theme,
  })[id] ?? require(id), shell.exports);
  const tree = shell.exports.ScreenShell({ children: 'Practice' });
  assert.equal(tree.type, 'SafeAreaView');
  assert.equal(tree.props.style.flex, 1);
  const scroll = tree.props.children;
  assert.equal(scroll.type, 'ScrollView');
  assert.equal(flatten(scroll.props.contentContainerStyle).flexGrow, 1);
  assert.equal(scroll.props.horizontal, undefined);
  assert.equal(scroll.props.children.props.children, 'Practice');
});

test('follow-up history is independently scrollable and bounded across viewport sizes', () => {
  try {
    const children = Array.from({ length: 20 }, (_, i) => `Exchange ${i}`);
    for (const [height, expectedMax] of [[320, 160], [640, 256], [800, 320], [1200, 360]]) {
      viewport = { width: 320, height, fontScale: 1 };
      const history = PracticeFollowupHistory({ children });
      assert.equal(history.type, 'ScrollView');
      assert.equal(flatten(history.props.style).maxHeight, expectedMax);
      assert.equal(flatten(history.props.style).height, undefined, 'short histories do not reserve fixed height');
      assert.equal(history.props.nestedScrollEnabled, true);
      assert.equal(history.props.focusable, true);
      assert.equal(history.props.accessibilityLabel, 'Follow-up history');
      assert.equal(history.props.keyboardShouldPersistTaps, 'handled');
      assert.equal(history.props.showsVerticalScrollIndicator, true);
      assert.equal(history.props.horizontal, undefined);
      assert.equal(history.props.children, children, 'all exchanges remain reachable');
    }
  } finally { viewport = { width: 1024, fontScale: 1 }; }
});

test('iOS presents one native language sheet; selecting or cancelling does not add inline buttons', () => {
  const selected = [];
  try {
    platform = 'ios';
    const selector = PracticeLanguageSelector({ language: 'Spanish', disabled: false, onSelect: value => selected.push(value) });
    const trigger = selector.props.children[1];
    trigger.props.onPress();
    assert.deepEqual(actionSheet.options.options, ['Spanish', 'Italian', 'Cancel']);
    assert.equal(actionSheet.options.cancelButtonIndex, 2);
    actionSheet.select(2); assert.deepEqual(selected, []);
    trigger.props.onPress(); actionSheet.select(1); assert.deepEqual(selected, ['Italian']);
    assert.equal(selector.props.children.length, 2);
  } finally { platform = 'web'; }
});

test('controls expose focus feedback, selected language state, and checked modes', () => {
  const props = { accessibilityRole: 'button', style: styles.button };
  const control = PracticeControl(props);
  control.props.onFocus({});
  assert.equal(flatten(PracticeControl(props).props.style({ pressed: false })).outlineWidth, 3);
  control.props.onBlur({});
  assert.equal(flatten(PracticeControl(props).props.style({ pressed: false })).outlineWidth, undefined);
  const language = PracticeLanguageSelector({ language: 'Italian', expanded: true, disabled: false, onToggle() {}, onSelect() {} });
  assert.equal(language.props.children[1].props.selectedValue, 'Italian');
  assert.deepEqual(language.props.children[1].props.children.map(item => item.props.value), ['Spanish', 'Italian']);
  const modes = PracticeModeSelector({ sentence: true, disabled: false, onChange() {} });
  assert.equal(modes.props.children[1].props.children[1].props.accessibilityState.checked, true);
});

test('status changes use live regions on web/Android and explicit announcements on iOS', () => {
  for (const os of ['web', 'android', 'ios']) {
    platform = os; announcements.length = 0;
    const status = PracticeStatus({ children: 'Recording...' });
    assert.equal(status.props.accessibilityLiveRegion, 'polite');
    assert.deepEqual(announcements, os === 'ios' ? ['Recording...'] : []);
    const error = PracticeStatus({ children: 'Capture failed', error: true });
    assert.equal(error.props.accessibilityRole, 'alert');
    assert.equal(error.props.accessibilityLiveRegion, 'assertive');
  }
  platform = 'web';
});

test('ready prompt and microphone are centered without a fixed panel height or empty status spacing', () => {
  assert.equal(styles.readyPanel.alignItems, 'center');
  assert.equal(styles.readyPanel.gap, 16);
  assert.equal(styles.readyPanel.height, undefined);
  assert.equal(styles.readyPrompt.fontFamily, 'Michroma-Regular');
  assert.equal(styles.readyPrompt.textAlign, 'center');
  assert.equal(styles.microphone.alignSelf, 'center');
  const empty = PracticeStatus({ children: '' });
  const emptyStyle = flatten(empty.props.style);
  assert.equal(emptyStyle.position, 'absolute');
  assert.equal(emptyStyle.height, 0);
  assert.equal(emptyStyle.paddingVertical, 0);
});

test('results styling centers wrapping words and readable feedback without fixed heights', () => {
  assert.equal(styles.followupComposer.width, '100%');
  assert.equal(styles.followupQuestionRow.flexDirection, 'row');
  assert.equal(styles.followupInput.flex, 1);
  assert.equal(styles.followupInput.minWidth, 0);
  assert.equal(styles.followupInput.backgroundColor, 'transparent');
  assert.equal(styles.resultsWithActions.width, '100%');
  assert.equal(styles.resultsActions.justifyContent, 'flex-end');
  assert.equal(styles.resultsActions.flexDirection, 'row');
  assert.equal(styles.resultsActions.flexWrap, 'wrap');
  assert.equal(styles.results.width, '100%');
  assert.equal(styles.results.height, undefined);
  assert.equal(styles.words.flexWrap, 'wrap');
  assert.equal(styles.words.justifyContent, 'center');
  assert.equal(styles.feedbackProse.textAlign, 'center');
  assert.equal(styles.feedbackProse.fontSize, 16);
  assert.equal(styles.feedbackProse.lineHeight, 24);
  assert.equal(styles.feedbackProse.numberOfLines, undefined);
});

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
  assert.equal(flatten(row.props.style).flexDirection, 'row');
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
  assert.equal(flatten(panel.props.style).width, '100%');
  assert.equal(styles.content.maxWidth, 640);
  assert.equal(styles.content.alignSelf, 'center');
});

test('phone widths and enlarged text allow control-row wrapping without changing touch targets', () => {
  try {
    for (const width of [320, 375, 390, 599]) {
      viewport = { width, fontScale: 1 };
      const header = PracticeHeader({ onBack() {}, children: [] });
      const title = header.props.children[1];
      const controls = flatten(header.props.children[2].props.style);
      assert.equal(controls.flexDirection, 'row');
      assert.equal(controls.flexWrap, 'wrap');
      assert.equal(controls.alignItems, 'flex-end');
      assert.equal(controls.width, '100%');
      assert.equal(title.props.style, styles.compactTitle);
      const panel = flatten(PracticePanel({ children: 'Long readable content' }).props.style);
      assert.equal(panel.width, '100%');
      assert.equal(panel.paddingHorizontal, 16);
      assert.equal(panel.height, undefined);
    }
    viewport = { width: 1024, fontScale: 1.5 };
    assert.equal(flatten(PracticeHeader({ onBack() {}, children: [] }).props.children[2].props.style).flexDirection, 'row');
    assert.equal(styles.button.maxWidth, '100%');
    assert.equal(styles.segment.maxWidth, '100%');
    assert.equal(styles.segments.flexWrap, 'nowrap');
    assert.equal(styles.input.width, '100%');
    assert.equal(styles.input.minWidth, 0);
    assert.ok(styles.button.minHeight >= 44);
    assert.ok(styles.segment.minHeight >= 44);
  } finally { viewport = { width: 1024, fontScale: 1 }; }
});

test('setup controls share an explicit common height on desktop and wrapped phone rows', () => {
  const language = PracticeLanguageSelector({ language: 'Spanish', expanded: false, disabled: false, onToggle() {}, onSelect() {} });
  const session = PracticeNewSessionButton({ disabled: false, onPress() {} });
  const trigger = language.props.children[1];
  for (const width of [320, 390, 1024]) {
    viewport = { width, fontScale: 1 };
    const selectStyle = trigger.props.style;
    const sessionStyle = flatten(PracticeButton(session.props.children.props).props.style({ pressed: false }));
    assert.equal(selectStyle.height, 48);
    assert.equal(sessionStyle.height, selectStyle.height);
    assert.equal(styles.segment.height, selectStyle.height);
    assert.equal(styles.segments.height, selectStyle.height);
    assert.equal(styles.controls.alignItems, 'flex-end');
    assert.equal(styles.compactControls.flexWrap, 'wrap');
  }
  viewport = { width: 1024, fontScale: 1 };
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
