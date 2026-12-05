import { Text as NativeText, type TextProps, type ButtonProps, StyleSheet } from 'react-native';
import { DarkButton } from '../components/DarkButton';
import { fonts, palette, radii, spacing } from '../styles/theme';

/** Preserve native accessibility/live-region props while applying notebook typography. */
export function PracticeText({ style, ...props }: TextProps) {
  return <NativeText {...props} style={[practiceStyles.body, props.accessibilityRole === 'header' && practiceStyles.title, style]} />;
}
export function PracticeButton({ title, ...props }: Pick<ButtonProps, 'title' | 'onPress' | 'disabled' | 'accessibilityLabel'>) {
  return <DarkButton {...props} label={title} style={practiceStyles.button} />;
}
export const practiceStyles = StyleSheet.create({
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
