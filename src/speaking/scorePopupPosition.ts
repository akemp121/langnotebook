export type WordAnchor = { x: number; y: number; width: number; height: number };
/** Window coordinates, clamped on every edge; prefer below, then above. */
export function scorePopupPosition(anchor: WordAnchor, viewport: { width: number; height: number }, size: { width: number; height: number }) {
  const margin = 8;
  const width = Math.min(size.width, Math.max(0, viewport.width - margin * 2));
  const maxHeight = Math.max(0, viewport.height - margin * 2);
  const height = Math.min(size.height, maxHeight);
  return { width, maxHeight, left: Math.max(margin, Math.min(anchor.x, viewport.width - width - margin)),
    top: Math.max(margin, Math.min(anchor.y + anchor.height + margin + height <= viewport.height - margin ? anchor.y + anchor.height + margin : anchor.y - height - margin, viewport.height - height - margin)) };
}
