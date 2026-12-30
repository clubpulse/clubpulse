'use client';
import { useEffect, useState, type RefObject } from 'react';

/**
 * Keeps SVG labels readable when a chart is drawn small. Returns fs(base): the label size in viewBox units that renders
 * at no less than `min` CSS pixels. At full size it returns `base` unchanged, so wide layouts are not altered.
 */
export function useLabelSize(ref: RefObject<SVGSVGElement | null>, viewBoxWidth: number, min = 12) {
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => { const w = el.getBoundingClientRect().width; setScale(w > 0 ? w / viewBoxWidth : 0); };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, viewBoxWidth]);
  return (base: number) => (scale > 0 ? Math.round(Math.max(base, min / scale) * 2) / 2 : base);
}
