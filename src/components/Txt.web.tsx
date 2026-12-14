import React, { useLayoutEffect, useRef, useState } from 'react';
import { Text as RNText, TextProps, StyleSheet, useWindowDimensions } from 'react-native';
import { fitScale } from '../lib/fitText';
// Web version (iPhone) of Txt.tsx. Same as the phone version, plus: one-line text marked adjustsFontSizeToFit is shrunk to fit,
// because the browser would otherwise cut it with "...".
export function Text(props: TextProps) {
  const { width } = useWindowDimensions();
  const k = width < 380 ? Math.max(0.86, width / 380) : 1;
  const fit = !!props.adjustsFontSizeToFit && props.numberOfLines === 1;
  const ref = useRef<any>(null);
  const [s, setS] = useState(1);
  const c: any = props.children;
  const key = (typeof c === 'string' || typeof c === 'number' ? String(c) : Array.isArray(c) ? c.map((x: any) => (typeof x === 'string' || typeof x === 'number' ? x : '\u0001')).join('') : '') + '|' + width;
  useLayoutEffect(() => { if (fit) setS(1); }, [key, fit]);
  useLayoutEffect(() => {
    if (!fit || s !== 1) return;
    const el = ref.current as any;
    if (!el || typeof el.scrollWidth !== 'number') return;
    const next = fitScale(el.clientWidth, el.scrollWidth, props.minimumFontScale);
    if (next < 1) setS(next);
  }, [key, fit, s]);
  const total = k * (fit ? s : 1);
  let style = props.style;
  if (total < 1 && style) {
    const f: any = StyleSheet.flatten(style);
    if (f && typeof f.fontSize === 'number') style = [style, { fontSize: Math.round(f.fontSize * total * 10) / 10, ...(typeof f.lineHeight === 'number' ? { lineHeight: Math.round(f.lineHeight * total * 10) / 10 } : {}) }];
  }
  return <RNText ref={ref} maxFontSizeMultiplier={1.12} {...props} style={style} />;
}
