// 1.4.0: confetti when the app is opened on a day someone has a birthday (or anniversary).
// Pure JS (react-native-reanimated, already in the app), no native module. Touches pass
// through (pointerEvents="none"), and it is skipped when the phone asks for reduced motion.
import React from 'react';
import { AccessibilityInfo, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

const COLORS = ['#22c55e', '#facc15', '#f472b6', '#60a5fa', '#f97316', '#a78bfa', '#2dd4bf', '#ef4444'];
const PIECES = 70;
const DURATION = 3200;

type Piece = { x: number; drift: number; delay: number; size: number; color: string; spin: number; round: boolean; fall: number };

function makePieces(width: number): Piece[] {
  return Array.from({ length: PIECES }, (_, i) => ({
    x: Math.random() * width,
    drift: (Math.random() - 0.5) * 160,
    delay: Math.random() * 900,
    size: 7 + Math.random() * 7,
    color: COLORS[i % COLORS.length],
    spin: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 720),
    round: Math.random() < 0.3,
    fall: DURATION - 600 + Math.random() * 900,
  }));
}

function ConfettiPiece({ p, height }: { p: Piece; height: number }) {
  const progress = useSharedValue(0);
  React.useEffect(() => {
    progress.value = withDelay(p.delay, withTiming(1, { duration: p.fall, easing: Easing.in(Easing.quad) }));
  }, [p, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value > 0.85 ? (1 - progress.value) / 0.15 : 1,
    transform: [
      { translateX: p.x + p.drift * progress.value },
      { translateY: -40 + (height + 80) * progress.value },
      { rotate: `${p.spin * progress.value}deg` },
      { rotateX: `${p.spin * 0.6 * progress.value}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', top: 0, left: 0, width: p.size, height: p.round ? p.size : p.size * 0.45, borderRadius: p.round ? p.size / 2 : 1.5, backgroundColor: p.color },
        style,
      ]}
    />
  );
}

// Render with a new `burst` number to start a new shower; 0 = nothing.
export function Confetti({ burst }: { burst: number }) {
  const { width, height } = useWindowDimensions();
  const [visible, setVisible] = React.useState(0);
  const pieces = React.useMemo(() => (visible ? makePieces(width) : []), [visible, width]);

  React.useEffect(() => {
    if (!burst) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled || reduce) return;
        setVisible(burst);
        timer = setTimeout(() => setVisible(0), DURATION + 1200);
      });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [burst]);

  if (!visible) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {pieces.map((p, i) => (
        <ConfettiPiece key={`${visible}-${i}`} p={p} height={height} />
      ))}
    </View>
  );
}
