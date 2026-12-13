import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LOGO_BOX, LOGO_DOTS } from '../constants/logoDots';
import { colors } from '../constants/theme';

/*
 * The app's opening, matching the website: Greatness (white) and Grassroots (lime) sit either side of the logo symbol,
 * multiply and slide away, then the symbol breaks into smaller dots that fly out past the camera and reveal the app.
 *
 * One native-driven timeline (a single Animated.Value in milliseconds). Every dot and word gets its position, scale and opacity
 * sampled at fixed steps up front, so playback runs on the native thread and stays smooth on older phones.
 * Tap anywhere to skip. It plays once per app launch and not at all when the phone has reduce motion on.
 */

const TOTAL = 5000;
const STEP = 125;
const TIMES = Array.from({ length: TOTAL / STEP + 1 }, (_, i) => i * STEP);
const LIME = '#C6FF1A';
const SUBS = 1; // extra small dots made from every second dot when the symbol breaks

let played = false;

const cl = (u: number) => Math.max(0, Math.min(1, u));
const e3 = (u: number) => 1 - Math.pow(1 - u, 3);
const ei = (u: number) => u * u * u;
const eio = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

type Props = { ready: boolean; onDone: () => void };

export function OpeningAnimation({ ready, onDone }: Props) {
  const { width: w, height: h } = useWindowDimensions();
  const [reduce, setReduce] = useState<boolean | null>(null);
  const [go, setGo] = useState(false);
  const t = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true; played = true; onDone();
  }, [onDone]);

  useEffect(() => {
    if (played) { setReduce(true); return; }
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce, () => setReduce(false));
  }, []);
  useEffect(() => { if (reduce) finish(); }, [reduce, finish]);

  /* Start once the heading font is in, or after a short wait so a slow font never holds the app up. */
  useEffect(() => { if (ready) setGo(true); }, [ready]);
  useEffect(() => { const id = setTimeout(() => setGo(true), 1200); return () => clearTimeout(id); }, []);

  const vertical = h >= w;
  const fs = vertical ? Math.min(w * 0.12, 54) : Math.max(26, Math.min(w * 0.05, h * 0.09, 70));
  const lh = fs * 1.12;
  const side = vertical ? Math.min(w * 0.46, h * 0.28) : Math.max(120, Math.min(w * 0.28, h * 0.42, 320));
  const gap = fs * 0.4;
  const cx = w / 2, cy = h / 2;
  const reach = Math.max(w, h) * 0.6;

  const words = useMemo(() => {
    const rows = vertical ? 4 : 7, mid = vertical ? 0 : 3;
    const out: Array<{ key: string; text: string; color: string; left: number; top: number; width: number; align: 'left' | 'right' | 'center'; dist: number; dx: number; dy: number }> = [];
    for (const g of [0, 1]) {
      for (let r = 0; r < rows; r++) {
        const dist = Math.abs(r - mid);
        const text = g === 0 ? 'Greatness' : 'Grassroots', color = g === 0 ? '#FFFFFF' : LIME;
        if (vertical) {
          const dir = g === 0 ? -1 : 1;
          out.push({ key: `${g}-${r}`, text, color, left: 0, width: w, align: 'center', top: cy + dir * (side / 2 + gap + (r + 0.5) * lh) - lh / 2, dist, dx: 0, dy: dir });
        } else {
          const width = fs * 7;
          out.push({ key: `${g}-${r}`, text, color, width, align: g === 0 ? 'right' : 'left', left: g === 0 ? cx - side / 2 - gap - width : cx + side / 2 + gap, top: cy + (r - mid) * lh - lh / 2, dist, dx: g === 0 ? -1 : 1, dy: 0 });
        }
      }
    }
    return out.map((it) => {
      const o: number[] = [], x: number[] = [], y: number[] = [];
      for (const ms of TIMES) {
        const inn = it.dist === 0 ? e3(cl((ms - 200) / 800)) : e3(cl((ms - 1500 - it.dist * 170) / 650));
        const gone = ei(cl((ms - 2500 - it.dist * 70) / 900));
        const target = it.dist === 0 ? 1 : 1 - it.dist * (vertical ? 0.22 : 0.18);
        o.push(inn * target * (1 - gone));
        x.push(it.dx * gone * reach);
        y.push(it.dy * gone * reach + (1 - inn) * lh * 0.6);
      }
      return { it, o: t.interpolate({ inputRange: TIMES, outputRange: o }), x: t.interpolate({ inputRange: TIMES, outputRange: x }), y: t.interpolate({ inputRange: TIMES, outputRange: y }) };
    });
  }, [vertical, w, h, fs, lh, side, gap, cx, cy, reach, t]);

  const dots = useMemo(() => {
    const unit = side / LOGO_BOX.size;
    const c0x = LOGO_BOX.x + LOGO_BOX.size / 2, c0y = LOGO_BOX.y + LOGO_BOX.size / 2;
    const out: Array<{ key: string; dia: number; color: string; tx: any; ty: any; sc: any; op: any }> = [];
    LOGO_DOTS.forEach(([x, y, r, color], i) => {
      const dly = (i / LOGO_DOTS.length) * 0.7;
      const kk = ((i * 7919) % 100) / 100;
      const dia = Math.max(1, 2 * r * unit);
      const variants = i % 2 === 0 ? 1 + SUBS : 1;
      for (let v = 0; v < variants; v++) {
        const ang = ((i * 2654435761 + v * 40503) % 6283) / 1000;
        const tx: number[] = [], ty: number[] = [], sc: number[] = [], op: number[] = [];
        for (const ms of TIMES) {
          const inn = e3(cl((ms - 100 - dly * 1000) / 600));
          const brk = cl((ms - 2500) / 2300);
          const u = cl(brk * 1.3 - kk * 0.3);
          const split = e3(cl(u / 0.25)), zoom = eio(cl((u - 0.12) / 0.88));
          const k = 1 + zoom * 22, rs = 1 + zoom * 13;
          const px = (x - c0x) * k * unit, py = (y - c0y) * k * unit;
          if (v === 0) { tx.push(px); ty.push(py); sc.push(inn * (1 - split * 0.45) * rs); }
          else {
            const off = r * 2.1 * split * k * 1.05 * unit;
            tx.push(px + Math.cos(ang) * off); ty.push(py + Math.sin(ang) * off); sc.push(0.5 * split * rs);
          }
          op.push(inn * (1 - cl((u - 0.6) / 0.4)));
        }
        out.push({
          key: `${i}-${v}`, dia, color,
          tx: t.interpolate({ inputRange: TIMES, outputRange: tx }), ty: t.interpolate({ inputRange: TIMES, outputRange: ty }),
          sc: t.interpolate({ inputRange: TIMES, outputRange: sc }), op: t.interpolate({ inputRange: TIMES, outputRange: op }),
        });
      }
    });
    return out;
  }, [side, t]);

  const bg = useMemo(() => t.interpolate({ inputRange: [0, 3500, 4500, TOTAL], outputRange: [1, 1, 0, 0] }), [t]);

  useEffect(() => {
    if (reduce !== false || !go) return;
    t.setValue(0);
    Animated.timing(t, { toValue: TOTAL, duration: TOTAL, easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => { if (finished) finish(); });
  }, [reduce, go, t, finish]);

  const skip = () => {
    if (doneRef.current) return;
    t.stopAnimation();
    Animated.timing(fade, { toValue: 0, duration: 250, useNativeDriver: true }).start(finish);
  };

  if (reduce) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: fade }]} pointerEvents="auto">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: bg }]} />
      {go ? (
        <>
          {words.map(({ it, o, x, y }) => (
            <Animated.Text
              key={it.key}
              numberOfLines={1}
              style={{ position: 'absolute', left: it.left, top: it.top, width: it.width, height: lh, textAlign: it.align, color: it.color, fontFamily: 'BricolageGrotesque_800ExtraBold', fontWeight: '800', fontSize: fs, lineHeight: lh, letterSpacing: -fs * 0.02, opacity: o, transform: [{ translateX: x }, { translateY: y }] }}
            >
              {it.text}
            </Animated.Text>
          ))}
          {dots.map((d) => (
            <Animated.View
              key={d.key}
              style={{ position: 'absolute', left: cx - d.dia / 2, top: cy - d.dia / 2, width: d.dia, height: d.dia, borderRadius: d.dia / 2, backgroundColor: d.color, opacity: d.op, transform: [{ translateX: d.tx }, { translateY: d.ty }, { scale: d.sc }] }}
            />
          ))}
        </>
      ) : null}
      <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessibilityRole="button" accessibilityLabel="Skip intro" />
      <View pointerEvents="none" />
    </Animated.View>
  );
}

const styles = StyleSheet.create({ root: { zIndex: 9999, elevation: 9999 } });
