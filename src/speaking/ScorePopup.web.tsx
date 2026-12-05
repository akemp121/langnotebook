import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { fonts, palette, radii, spacing } from '../styles/theme';
import { scorePopupPosition, type WordAnchor } from './scorePopupPosition';
export function ScorePopup({ anchor, label, dismiss }: { anchor: WordAnchor; label: string; dismiss: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 240, height: 96 });
  useLayoutEffect(() => { const node = ref.current; if (!node) return; const observer = new ResizeObserver(() => setSize({ width: node.offsetWidth, height: node.offsetHeight })); observer.observe(node); return () => observer.disconnect(); }, []);
  useEffect(() => {
    window.dispatchEvent(new Event('word-estimate-open'));
    window.addEventListener('word-estimate-open', dismiss);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); dismiss(); } };
    const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) dismiss(); };
    const scroll = (e: Event) => { if (!ref.current?.contains(e.target as Node)) dismiss(); };
    window.addEventListener('keydown', key); window.addEventListener('pointerdown', outside); window.addEventListener('resize', dismiss); window.addEventListener('scroll', scroll, true);
    return () => { window.removeEventListener('word-estimate-open', dismiss); window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', outside); window.removeEventListener('resize', dismiss); window.removeEventListener('scroll', scroll, true); };
  }, [dismiss]);
  if (typeof document === 'undefined') return null;
  const position = scorePopupPosition(anchor, { width: window.innerWidth, height: window.innerHeight }, size);
  return createPortal(<div ref={ref} role="status" aria-live="polite" style={{ position: 'fixed', zIndex: 10000, boxSizing: 'border-box', ...position, overflowY: 'auto', background: palette.button, color: palette.buttonText, fontFamily: fonts.body, fontSize: 14, lineHeight: 1.5, padding: spacing.md, borderRadius: radii.sm, boxShadow: '0 4px 20px #0003' }}>
    {label}<button type="button" onClick={dismiss} aria-label="Close word estimate" style={{ display: 'block', minHeight: 44, background: 'transparent', color: 'inherit', border: 0, textDecoration: 'underline', font: 'inherit' }}>Close</button>
  </div>, document.body);
}
