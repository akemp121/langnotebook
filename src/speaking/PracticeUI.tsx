import type { ReactNode } from 'react';
import { Text as NativeText, View, Pressable, type TextProps, type ButtonProps, StyleSheet } from 'react-native';
import { DarkButton } from '../components/DarkButton';
import { fonts, palette, radii, spacing } from '../styles/theme';

/** Preserve native accessibility/live-region props while applying notebook typography. */
export function PracticeText({ style, ...props }: TextProps) {
  return <NativeText {...props} style={[practiceStyles.body, props.accessibilityRole === 'header' && practiceStyles.title, style]} />;
}
export function PracticeButton({ title, ...props }: Pick<ButtonProps, 'title' | 'onPress' | 'disabled' | 'accessibilityLabel'>) {
  return <DarkButton {...props} label={title} style={practiceStyles.button} />;
}
type Language = 'Spanish' | 'Italian';

export function PracticeHeader({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  return <View style={practiceStyles.header}>
    <PracticeButton title="‹ Back to lessons" accessibilityLabel="Back to lessons" onPress={onBack} />
    <PracticeText accessibilityRole="header">Speaking Practice</PracticeText>
    <View style={practiceStyles.controls}>{children}</View>
  </View>;
}

export function PracticeLanguageSelector({ language, expanded, disabled, onToggle, onSelect }: {
  language: Language; expanded: boolean; disabled: boolean; onToggle: () => void; onSelect: (language: Language) => void;
}) {
  return <View style={practiceStyles.controlGroup}>
    <PracticeText style={practiceStyles.note}>Target Language:</PracticeText>
    <PracticeButton title={`${language} ▾`} accessibilityLabel={`Target language: ${language}`} disabled={disabled} onPress={onToggle} />
    {expanded && !disabled && <View style={practiceStyles.controlGroup}>{(['Spanish', 'Italian'] as const).map(value =>
      <PracticeButton key={value} title={value} onPress={() => onSelect(value)} />)}</View>}
  </View>;
}

export function PracticeModeSelector({ sentence, disabled, onChange }: {
  sentence: boolean; disabled: boolean; onChange: (sentence: boolean) => void;
}) {
  return <View style={practiceStyles.controlGroup}>
    <PracticeText style={practiceStyles.note}>Mode:</PracticeText>
    <View accessibilityRole="radiogroup" accessibilityLabel="Practice mode" style={practiceStyles.segments}>
      {([{ label: 'Freestyle', value: false }, { label: 'Sentence', value: true }] as const).map(mode =>
        <Pressable key={mode.label} accessibilityRole="radio" accessibilityState={{ selected: sentence === mode.value, disabled }}
          disabled={disabled} onPress={() => onChange(mode.value)}
          style={({ pressed }) => [practiceStyles.segment, sentence === mode.value && practiceStyles.selectedSegment, pressed && practiceStyles.controlPressed]}>
          <PracticeText style={sentence === mode.value ? practiceStyles.selectedLabel : undefined}>{mode.label}</PracticeText>
        </Pressable>)}
    </View>
  </View>;
}

export function PracticeNewSessionButton({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
  return <View style={practiceStyles.sessionControl}><PracticeButton title="New Session" disabled={disabled} onPress={onPress} /></View>;
}

export function PracticePanel({ children }: { children: ReactNode }) {
  return <View style={practiceStyles.card}>{children}</View>;
}

export function PracticeMicrophone({ recording, disabled, onPress }: { recording: boolean; disabled: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={recording ? 'Stop and transcribe' : 'Start recording'}
    disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}
    style={({ pressed }) => [practiceStyles.microphone, disabled && practiceStyles.controlDisabled, pressed && practiceStyles.controlPressed]}>
    {recording ? <View style={practiceStyles.stopGlyph} /> : <View style={practiceStyles.micGlyph}><View style={practiceStyles.micCapsule} /><View style={practiceStyles.micCradle} /><View style={practiceStyles.micStem} /></View>}
  </Pressable>;
}

export const practiceStyles = StyleSheet.create({
  header: { gap: spacing.lg },
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: spacing.md },
  controlGroup: { gap: spacing.sm },
  segments: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#efefef', borderRadius: radii.md },
  segment: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radii.md },
  selectedSegment: { backgroundColor: palette.button },
  selectedLabel: { color: '#fff' },
  sessionControl: { marginLeft: 'auto' },
  controlPressed: { opacity: 0.75 },
  controlDisabled: { opacity: 0.5 },
  microphone: { width: 64, height: 64, borderRadius: 32, backgroundColor: palette.button, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  stopGlyph: { width: 18, height: 18, borderRadius: 3, backgroundColor: '#fff' },
  micGlyph: { width: 24, height: 30, alignItems: 'center' },
  micCapsule: { width: 10, height: 18, borderWidth: 2, borderColor: '#fff', borderRadius: 5 },
  micCradle: { position: 'absolute', top: 10, width: 18, height: 13, borderWidth: 2, borderTopWidth: 0, borderColor: '#fff', borderBottomLeftRadius: 9, borderBottomRightRadius: 9 },
  micStem: { width: 2, height: 6, marginTop: 4, backgroundColor: '#fff' },
  content: { gap: spacing.lg, paddingVertical: spacing.md },
  body: { fontFamily: fonts.body, color: palette.text, fontSize: 16, lineHeight: 25, flexShrink: 1 },
  title: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 40 },
  sectionTitle: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 28 },
  eyebrow: { fontFamily: fonts.body, color: palette.mutedText, fontSize: 13, lineHeight: 20, letterSpacing: 1 },
  card: { backgroundColor: palette.card, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: palette.border },
  inset: { backgroundColor: palette.background, borderRadius: radii.md, padding: spacing.md, gap: spacing.sm },
  input: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, color: palette.text, backgroundColor: palette.background, borderColor: palette.border, borderWidth: 1, borderRadius: radii.md, padding: spacing.md, minHeight: 104, textAlignVertical: 'top' },
  button: { alignSelf: 'stretch' },
  note: { fontFamily: fonts.body, color: palette.mutedText, fontSize: 14, lineHeight: 22 },
  status: { backgroundColor: palette.card, borderRadius: radii.md, padding: spacing.md, borderWidth: 1, borderColor: palette.border },
  error: { borderLeftWidth: 3, borderLeftColor: palette.text, backgroundColor: palette.card, padding: spacing.md, borderRadius: radii.sm },
  words: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  link: { fontFamily: fonts.body, color: palette.text, textDecorationLine: 'underline', lineHeight: 24, paddingVertical: spacing.xs },
});
