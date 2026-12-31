import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { LOGO_BOX } from '../constants/logoDots';
import { LOGO_DOTS_LIGHT } from '../constants/logoDotsLight';
import { colors } from '../constants/theme';

/*
 * The app's opening: the SHIFTUP symbol pops in dot by dot, then breaks apart. Every dot splits into smaller ones and the lot
 * splashes outward past the camera, revealing the app underneath.
 *
 * One native-driven timeline (a single Animated.Value in milliseconds). Every dot gets its position, scale and opacity sampled
 * at fixed steps up front, so playback runs on the native thread and stays smooth on older phones.
 * Tap anywhere to skip. It plays once per app launch and not at all when the phone has reduce motion on.
 */

const TOTAL = 3800;
const STEP = 100;
const TIMES = Array.from({ length: TOTAL / STEP + 1 }, (_, i) => i * STEP);

let played = false;

const cl = (u: number) => Math.max(0, Math.min(1, u));
const e3 = (u: number) => 1 - Math.pow(1 - u, 3);
const eio = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
/* Stable pseudo-random in [0, 1) so a dot behaves the same on every render. */
const rnd = (i: number, salt: number) => { const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); };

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

  /* Start once the app's font is in, or after a short wait, so nothing ever holds the app up. */
  useEffect(() => { if (ready) setGo(true); }, [ready]);
  useEffect(() => { const id = setTimeout(() => setGo(true), 800); return () => clearTimeout(id); }, []);

  const side = w >= h ? Math.min(w * 0.4, h * 0.6) : Math.min(w * 0.62, h * 0.4);
  const cx = w / 2, cy = h / 2;

  const dots = useMemo(() => {
    const unit = side / LOGO_BOX.size;
    const c0x = LOGO_BOX.x + LOGO_BOX.size / 2, c0y = LOGO_BOX.y + LOGO_BOX.size / 2;
    const reach = Math.max(w, h);
    const out: Array<{ key: string; dia: number; color: string; tx: any; ty: any; sc: any; op: any }> = [];
    LOGO_DOTS_LIGHT.forEach(([x, y, r, color], i) => {
      const dly = (i / LOGO_DOTS_LIGHT.length) * 0.6;
      const lag = rnd(i, 1) * 0.3;
      const dia = Math.max(1, 2 * r * unit);
      const sa = rnd(i, 2) * Math.PI * 2, sd = rnd(i, 3);
      const zmax = 12 + rnd(i, 4) * 18;
      for (let v = 0; v < 2; v++) {
        const ang = rnd(i * 2 + v, 5) * Math.PI * 2, far = 0.7 + rnd(i * 2 + v, 6) * 0.9;
        const tx: number[] = [], ty: number[] = [], sc: number[] = [], op: number[] = [];
        for (const ms of TIMES) {
          const inn = e3(cl((ms - 80 - dly * 800) / 500));
          const brk = cl((ms - 1400) / 2000);
          const u = cl(brk * 1.3 - lag);
          const split = e3(cl(u / 0.2)), zoom = eio(cl((u - 0.08) / 0.92));
          const k = 1 + zoom * zmax, rs = 1 + zoom * 12;
          const px = (x - c0x) * k * unit + Math.cos(sa) * sd * zoom * reach * 0.35;
          const py = (y - c0y) * k * unit + Math.sin(sa) * sd * zoom * reach * 0.35;
          if (v === 0) { tx.push(px); ty.push(py); sc.push(inn * (1 - split * 0.5) * rs); }
          else {
            const off = r * 2.4 * split * k * far * unit;
            tx.push(px + Math.cos(ang) * off); ty.push(py + Math.sin(ang) * off); sc.push(0.55 * split * rs);
          }
          op.push(inn * (1 - cl((u - 0.55) / 0.45)));
        }
        out.push({
          key: `${i}-${v}`, dia, color,
          tx: t.interpolate({ inputRange: TIMES, outputRange: tx }), ty: t.interpolate({ inputRange: TIMES, outputRange: ty }),
          sc: t.interpolate({ inputRange: TIMES, outputRange: sc }), op: t.interpolate({ inputRange: TIMES, outputRange: op }),
        });
      }
    });
    return out;
  }, [side, w, h, t]);

  const bg = useMemo(() => t.interpolate({ inputRange: [0, 2400, 3300, TOTAL], outputRange: [1, 1, 0, 0] }), [t]);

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
      {go
        ? dots.map((d) => (
            <Animated.View
              key={d.key}
              style={{ position: 'absolute', left: cx - d.dia / 2, top: cy - d.dia / 2, width: d.dia, height: d.dia, borderRadius: d.dia / 2, backgroundColor: d.color, opacity: d.op, transform: [{ translateX: d.tx }, { translateY: d.ty }, { scale: d.sc }] }}
            />
          ))
        : null}
      <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessibilityRole="button" accessibilityLabel="Skip intro" />
    </Animated.View>
  );
}

const styles = StyleSheet.create({ root: { zIndex: 9999, elevation: 9999 } });
