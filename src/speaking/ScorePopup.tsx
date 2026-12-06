import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { fonts, palette, radii, spacing } from '../styles/theme';
import { scorePopupPosition, type WordAnchor } from './scorePopupPosition';
export function ScorePopup({ anchor, label, dismiss }: { anchor: WordAnchor; label: string; dismiss: () => void; onHoverIn?: () => void; onHoverOut?: () => void }) {
  const viewport = useWindowDimensions();
  const [height, setHeight] = useState(120);
  const position = scorePopupPosition(anchor, viewport, { width: 240, height });
  return <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={dismiss}>
    <View style={{ flex: 1 }}>
      <Pressable accessibilityLabel="Close word estimate" accessibilityRole="button" onPress={dismiss} style={{ position: 'absolute', inset: 0 }} />
      <ScrollView accessibilityViewIsModal style={{ position: 'absolute', ...position, backgroundColor: palette.button, borderRadius: radii.sm }} contentContainerStyle={{ padding: spacing.md }} onContentSizeChange={(_, h) => setHeight(h)}>
        <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.body, color: palette.buttonText, fontSize: 14, lineHeight: 22 }}>{label}</Text>
      </ScrollView>
    </View>
  </Modal>;
}
