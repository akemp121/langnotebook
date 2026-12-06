import { useEffect, useState, type ReactNode } from 'react';
import { Text as NativeText, TextInput, View, ScrollView, Pressable, type TextProps, type ButtonProps, type PressableProps, AccessibilityInfo, ActionSheetIOS, Platform, StyleSheet, useWindowDimensions } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { fonts, palette, radii, spacing } from '../styles/theme';

/** Preserve native accessibility/live-region props while applying notebook typography. */
export function PracticeText({ style, ...props }: TextProps) {
  return <NativeText {...props} style={[practiceStyles.body, props.accessibilityRole === 'header' && practiceStyles.title, style]} />;
}
/** Focus ring does not change layout or replace the platform's keyboard behavior. */
export function PracticeControl({ style, onFocus, onBlur, ...props }: PressableProps) {
  const [focused, setFocused] = useState(false);
  return <Pressable {...props}
    onFocus={event => { setFocused(true); onFocus?.(event); }}
    onBlur={event => { setFocused(false); onBlur?.(event); }}
    style={state => [typeof style === 'function' ? style(state) : style, focused && !props.disabled && practiceStyles.focusedControl]} />;
}

/** Android/web use live regions; iOS needs an explicit announcement. */
export function PracticeStatus({ children, error = false, style }: { children: string; error?: boolean; style?: TextProps['style'] }) {
  useEffect(() => {
    if (Platform.OS === 'ios' && children) AccessibilityInfo.announceForAccessibility(children);
  }, [children]);
  return <PracticeText accessibilityRole={error ? 'alert' : 'text'} accessibilityLiveRegion={error ? 'assertive' : 'polite'}
    style={[error ? practiceStyles.error : practiceStyles.status, style, !children && practiceStyles.emptyStatus]}>{children}</PracticeText>;
}

export const SETUP_CONTROL_HEIGHT = 48;

export function PracticeButton({ title, variant = 'primary', setup = false, accessibilityLabel, disabled, ...props }: Pick<ButtonProps, 'title' | 'onPress' | 'disabled' | 'accessibilityLabel'> & Pick<PressableProps, 'accessibilityState' | 'accessibilityHint'> & { variant?: 'primary' | 'secondary' | 'back'; setup?: boolean }) {
  const light = variant !== 'primary';
  return <PracticeControl {...props} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title}
    disabled={disabled} accessibilityState={{ ...props.accessibilityState, disabled: !!disabled }}
    style={({ pressed }) => [practiceStyles.button, light && practiceStyles.lightButton, variant === 'back' && practiceStyles.backButton, setup && practiceStyles.setupControl,
      disabled && practiceStyles.controlDisabled, pressed && !disabled && practiceStyles.controlPressed]}>
    <PracticeText style={[practiceStyles.buttonLabel, light ? practiceStyles.lightLabel : practiceStyles.selectedLabel, variant === 'back' && practiceStyles.backLabel]}>{variant === 'back' ? '‹' : title}</PracticeText>
  </PracticeControl>;
}
type Language = 'Spanish' | 'Italian';

export function PracticeHeader({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 600 || fontScale > 1.3;
  return <View style={practiceStyles.header}>
    <PracticeButton variant="back" title="‹ Back to lessons" accessibilityLabel="Back to lessons" onPress={onBack} />
    <PracticeText accessibilityRole="header" style={compact && practiceStyles.compactTitle}>Speaking Practice</PracticeText>
    <View style={[practiceStyles.controls, compact && practiceStyles.compactControls]}>{children}</View>
  </View>;
}

export function PracticeLanguageSelector({ language, disabled, onSelect }: {
  language: Language; disabled: boolean; onSelect: (language: Language) => void;
}) {
  return <View style={practiceStyles.controlGroup}>
    <PracticeText style={practiceStyles.note}>Target Language:</PracticeText>
    {Platform.OS === 'ios' ? <PracticeButton setup variant="secondary" title={`${language} ▾`}
      accessibilityLabel={`Target language: ${language}`} disabled={disabled}
      onPress={() => ActionSheetIOS.showActionSheetWithOptions({ options: ['Spanish', 'Italian', 'Cancel'], cancelButtonIndex: 2, title: 'Target Language' }, index => {
        if (index === 0 || index === 1) onSelect(index === 0 ? 'Spanish' : 'Italian');
      })} /> : <Picker accessibilityLabel={`Target language: ${language}`} selectedValue={language}
      enabled={!disabled} mode="dropdown" onValueChange={value => {
        if (value === 'Spanish' || value === 'Italian') onSelect(value);
      }} style={practiceStyles.languagePicker}>
      <Picker.Item label="Spanish" value="Spanish" />
      <Picker.Item label="Italian" value="Italian" />
    </Picker>}
  </View>;
}

export function PracticeModeSelector({ sentence, disabled, onChange }: {
  sentence: boolean; disabled: boolean; onChange: (sentence: boolean) => void;
}) {
  return <View style={practiceStyles.controlGroup}>
    <PracticeText style={practiceStyles.note}>Mode:</PracticeText>
    <View accessibilityRole="radiogroup" accessibilityLabel="Practice mode" style={practiceStyles.segments}>
      {([{ label: 'Freestyle', value: false }, { label: 'Sentence', value: true }] as const).map(mode =>
        <PracticeControl key={mode.label} accessibilityLabel={mode.label} accessibilityRole="radio" accessibilityState={{ checked: sentence === mode.value, selected: sentence === mode.value, disabled }}
          disabled={disabled} onPress={() => onChange(mode.value)}
          style={({ pressed }) => [practiceStyles.segment, sentence === mode.value && practiceStyles.selectedSegment, pressed && practiceStyles.controlPressed]}>
          <PracticeText style={[practiceStyles.buttonLabel, sentence === mode.value ? practiceStyles.selectedLabel : practiceStyles.lightLabel]}>{mode.label}</PracticeText>
        </PracticeControl>)}
    </View>
  </View>;
}

export function PracticeNewSessionButton({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
  return <View style={practiceStyles.sessionControl}><PracticeButton setup title="New Session" disabled={disabled} onPress={onPress} /></View>;
}

export function PracticeSentencePrompt({ value, editing, onChange, onEdit, onDone, onRefresh }: {
  value: string; editing: boolean; onChange: (value: string) => void; onEdit: () => void; onDone: () => void; onRefresh: () => void;
}) {
  return <View style={practiceStyles.promptGroup}>
    <PracticeText accessibilityRole="header" style={practiceStyles.promptHeading}>Prompt</PracticeText>
    <View style={practiceStyles.promptRow}>
      {editing ? <View style={practiceStyles.promptEditor}>
        <TextInput accessibilityLabel="English sentence to translate" value={value} onChangeText={onChange}
          autoFocus multiline maxLength={1000} style={[practiceStyles.input, practiceStyles.promptInput]} />
        <PracticeButton title="Done editing" onPress={onDone} />
      </View> : <PracticeControl accessibilityRole="button" accessibilityLabel="Edit English sentence"
        accessibilityHint="Edit the sentence in place" onPress={onEdit} style={practiceStyles.promptEditControl}>
        <PracticeText style={practiceStyles.promptText}>{value || 'Enter an English sentence'}</PracticeText>
        <PracticeText style={practiceStyles.editHint}>✎ Edit</PracticeText>
      </PracticeControl>}
      <PracticeControl accessibilityRole="button" accessibilityLabel="Use a random Tatoeba sentence"
        accessibilityHint="Replace the English prompt with a random sentence" onPress={onRefresh}
        style={({ pressed }) => [practiceStyles.promptRefresh, pressed && practiceStyles.controlPressed]}>
        <PracticeText accessible={false} style={practiceStyles.refreshGlyph}>↻</PracticeText>
      </PracticeControl>
    </View>
  </View>;
}

export function PracticeTranscriptReview({ value, busy, onChange, onConfirm, onRerecord }: {
  value: string; busy: boolean; onChange: (value: string) => void; onConfirm: () => void; onRerecord: () => void;
}) {
  return <View style={practiceStyles.transcriptReview}>
    <PracticeText accessibilityRole="header" style={practiceStyles.sectionTitle}>Transcription</PracticeText>
    <TextInput accessibilityLabel="Confirmed transcript" accessibilityHint="Edit the transcription before requesting feedback"
      value={value} onChangeText={onChange} editable={!busy} multiline maxLength={1000}
      style={[practiceStyles.input, practiceStyles.transcriptInput]} />
    <PracticeText style={practiceStyles.editHint}>Tap or click to edit</PracticeText>
    <View style={practiceStyles.transcriptActions}>
      <PracticeButton title="Get Feedback" disabled={busy || !value.trim()} onPress={onConfirm} />
      <PracticeButton title="Re-Record" disabled={busy} onPress={onRerecord} />
    </View>
  </View>;
}

export function PracticeFollowupHistory({ children }: { children: ReactNode }) {
  const { height } = useWindowDimensions();
  // Bound only history, not the surrounding panel, composer, or page.
  const maxHeight = Math.min(360, Math.max(160, height * 0.4));
  return <ScrollView accessibilityLabel="Follow-up history" focusable nestedScrollEnabled
    keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator
    style={[practiceStyles.followupHistory, { maxHeight }]} contentContainerStyle={practiceStyles.followupHistoryContent}>
    {children}
  </ScrollView>;
}

export function PracticeResults({ words, prose, children }: { words: ReactNode; prose: string; children?: ReactNode }) {
  return <View style={practiceStyles.results}>
    <PracticeText accessibilityRole="header" style={practiceStyles.sectionTitle}>Results</PracticeText>
    <View style={practiceStyles.words}>{words}</View>
    <PracticeText style={practiceStyles.feedbackProse}>{prose}</PracticeText>
    {children}
  </View>;
}

export function PracticePanel({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  return <View style={[practiceStyles.card, width < 600 && practiceStyles.compactCard]}>{children}</View>;
}

export function PracticeMicrophone({ recording, disabled, onPress }: { recording: boolean; disabled: boolean; onPress: () => void }) {
  return <PracticeControl accessibilityRole="button" accessibilityLabel={recording ? 'Stop and transcribe' : 'Start recording'}
    disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}
    style={({ pressed }) => [practiceStyles.microphone, disabled && practiceStyles.controlDisabled, pressed && practiceStyles.controlPressed]}>
    {recording ? <View style={practiceStyles.stopGlyph} /> : <View style={practiceStyles.micGlyph}><View style={practiceStyles.micCapsule} /><View style={practiceStyles.micCradle} /><View style={practiceStyles.micStem} /></View>}
  </PracticeControl>;
}

export const practiceStyles = StyleSheet.create({
  header: { width: '100%', gap: spacing.lg },
  controls: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', columnGap: spacing.lg, rowGap: spacing.md },
  compactControls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', columnGap: spacing.md, rowGap: spacing.md },
  compactTitle: { fontSize: 22, lineHeight: 34 },
  compactCard: { paddingHorizontal: spacing.md, paddingVertical: spacing.lg },
  controlGroup: { gap: spacing.sm, alignItems: 'flex-start', minWidth: 0, maxWidth: '100%' },
  languagePicker: { height: SETUP_CONTROL_HEIGHT, width: 110, maxWidth: '100%', backgroundColor: '#efefef', color: '#111', borderWidth: 0, borderRadius: 12, fontFamily: fonts.body, fontSize: 14 },
  setupControl: { height: SETUP_CONTROL_HEIGHT, minHeight: SETUP_CONTROL_HEIGHT, paddingVertical: 0 },
  segments: { height: SETUP_CONTROL_HEIGHT, maxWidth: '100%', flexDirection: 'row', flexWrap: 'nowrap', backgroundColor: '#efefef', borderRadius: radii.md },
  segment: { height: SETUP_CONTROL_HEIGHT, maxWidth: '100%', minWidth: 44, minHeight: SETUP_CONTROL_HEIGHT, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radii.md },
  selectedSegment: { backgroundColor: '#646464' },
  selectedLabel: { color: '#fff' },
  sessionControl: { maxWidth: '100%', marginLeft: 'auto', flexShrink: 0, alignSelf: 'flex-end' },
  focusedControl: { outlineWidth: 3, outlineColor: '#111', outlineOffset: 3, outlineStyle: 'solid' },
  controlPressed: { opacity: 0.75 },
  controlDisabled: { opacity: 0.5 },
  microphone: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#646464', alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  stopGlyph: { width: 18, height: 18, borderRadius: 3, backgroundColor: '#fff' },
  micGlyph: { width: 24, height: 30, alignItems: 'center' },
  micCapsule: { width: 10, height: 18, borderWidth: 2, borderColor: '#fff', borderRadius: 5 },
  micCradle: { position: 'absolute', top: 10, width: 18, height: 13, borderWidth: 2, borderTopWidth: 0, borderColor: '#fff', borderBottomLeftRadius: 9, borderBottomRightRadius: 9 },
  micStem: { width: 2, height: 6, marginTop: 4, backgroundColor: '#fff' },
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: spacing.md, paddingVertical: spacing.md, backgroundColor: '#fff' },
  body: { minWidth: 0, maxWidth: '100%', fontFamily: fonts.body, color: palette.text, fontSize: 16, lineHeight: 25, flexShrink: 1 },
  title: { fontFamily: fonts.heading, color: '#0a0a0a', fontSize: 28, lineHeight: 40 },
  sectionTitle: { fontFamily: fonts.heading, color: '#0a0a0a', fontSize: 18, lineHeight: 28, textAlign: 'center', marginBottom: spacing.md },
  eyebrow: { fontFamily: fonts.body, color: palette.mutedText, fontSize: 13, lineHeight: 20, letterSpacing: 1 },
  card: { width: '100%', backgroundColor: '#efefef', borderRadius: 12, paddingHorizontal: spacing.lg, paddingVertical: 40, gap: spacing.md },
  inset: { paddingVertical: spacing.md, gap: spacing.sm },
  input: { width: '100%', minWidth: 0, maxWidth: '100%', fontFamily: fonts.body, fontSize: 16, lineHeight: 25, color: palette.text, backgroundColor: palette.background, borderColor: palette.border, borderWidth: 1, borderRadius: radii.md, padding: spacing.md, minHeight: 104, textAlignVertical: 'top' },
  button: { maxWidth: '100%', minWidth: 44, alignSelf: 'center', minHeight: 44, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: '#646464', alignItems: 'center', justifyContent: 'center' },
  buttonLabel: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  lightButton: { backgroundColor: '#efefef', alignSelf: 'flex-start' },
  lightLabel: { color: '#111' },
  backButton: { alignSelf: 'flex-start', width: 44, height: 44, borderRadius: 22, paddingHorizontal: 0, paddingVertical: 0, marginBottom: spacing.sm },
  backLabel: { fontSize: 30, lineHeight: 36 },
  note: { fontFamily: fonts.body, color: palette.mutedText, fontSize: 14, lineHeight: 22 },
  followupHistory: { width: '100%', flexGrow: 0, flexShrink: 1 },
  followupHistoryContent: { gap: spacing.lg, padding: spacing.xs },
  followupExchange: { width: '100%', gap: spacing.md },
  followupResponseRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start', gap: spacing.xs, maxWidth: '100%' },
  followupSpeaker: { fontWeight: '600', color: palette.mutedText },
  followupResponse: { flexShrink: 1, minWidth: 0, color: palette.mutedText, textAlign: 'center', paddingVertical: 0 },
  followupContent: { gap: spacing.md, width: '100%' },
  followupComposer: { gap: spacing.sm, width: '100%', marginTop: spacing.sm },
  followupQuestionRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs, width: '100%' },
  followupYou: { fontWeight: '600', color: palette.mutedText, paddingTop: spacing.sm },
  followupInput: { flex: 1, width: 'auto', minWidth: 0, minHeight: 64, paddingHorizontal: 0, paddingVertical: spacing.sm, backgroundColor: 'transparent', borderWidth: 0, borderRadius: 0 },
  resultsWithActions: { width: '100%', gap: spacing.md },
  resultsActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: spacing.sm, width: '100%' },
  results: { width: '100%', gap: spacing.md },
  feedbackProse: { color: palette.mutedText, textAlign: 'center', fontSize: 16, lineHeight: 24 },
  transcriptReview: { width: '100%', alignItems: 'center', gap: spacing.sm },
  transcriptInput: { minHeight: 48, paddingVertical: spacing.sm, paddingHorizontal: 0, backgroundColor: 'transparent', borderWidth: 0, borderRadius: 0, textAlign: 'center', fontWeight: '600' },
  transcriptActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm, maxWidth: '100%' },
  promptGroup: { width: '100%', gap: spacing.sm },
  promptHeading: { fontFamily: fonts.heading, color: '#0a0a0a', fontSize: 18, lineHeight: 28 },
  promptRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: '#efefef', borderRadius: 12, padding: spacing.md },
  promptRefresh: { flexShrink: 0, alignSelf: 'flex-start', width: 44, height: 44, borderRadius: 12, backgroundColor: '#646464', alignItems: 'center', justifyContent: 'center' },
  refreshGlyph: { color: '#fff', fontSize: 26, lineHeight: 32 },
  promptEditControl: { flex: 1, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, minHeight: 44, maxWidth: '100%' },
  promptText: { color: palette.mutedText, flexShrink: 1 },
  editHint: { color: palette.mutedText, fontSize: 12, lineHeight: 20 },
  promptEditor: { flex: 1, minWidth: 0, gap: spacing.sm },
  promptInput: { minHeight: 80 },
  readyPanel: { alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  readyPrompt: { fontFamily: fonts.heading, color: '#0a0a0a', fontSize: 18, lineHeight: 28, textAlign: 'center' },
  emptyStatus: { position: 'absolute', width: 0, height: 0, paddingVertical: 0, overflow: 'hidden' },
  status: { color: palette.mutedText, textAlign: 'center', paddingVertical: spacing.sm },
  error: { borderLeftWidth: 3, borderLeftColor: palette.text, backgroundColor: palette.card, padding: spacing.md, borderRadius: radii.sm },
  words: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.xs },
  link: { fontFamily: fonts.body, color: palette.text, textDecorationLine: 'underline', lineHeight: 24, paddingVertical: spacing.xs },
});
