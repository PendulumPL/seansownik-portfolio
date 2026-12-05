import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable } from "react-native";

const MotionPreference = createContext(true);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function MotionProvider({ children }) {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    let receivedChange = false;
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
      receivedChange = true;
      setReduced(enabled);
    });
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active && !receivedChange) setReduced(enabled);
    }).catch(() => {});
    return () => { active = false; listener.remove(); };
  }, []);
  return <MotionPreference.Provider value={reduced}>{children}</MotionPreference.Provider>;
}

export function useReducedMotion() {
  return useContext(MotionPreference);
}

export function MotionPressable({ disabled, onPressIn, onPressOut, style, ...props }) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));
  const animate = !reduced && !disabled;

  useEffect(() => {
    if (!animate) opacity.setValue(1);
    return () => opacity.stopAnimation();
  }, [animate, opacity]);

  const animatePress = (toValue, duration) => {
    if (!animate) return;
    Animated.timing(opacity, { toValue, duration, useNativeDriver: true, isInteraction: false }).start();
  };

  if (typeof style === "function") {
    return <Pressable {...props} disabled={disabled} style={style} onPressIn={onPressIn} onPressOut={onPressOut} />;
  }
  return <AnimatedPressable
    {...props}
    disabled={disabled}
    style={[style, animate && { opacity }]}
    onPressIn={(event) => { animatePress(0.76, 85); onPressIn?.(event); }}
    onPressOut={(event) => { animatePress(1, 135); onPressOut?.(event); }}
  />;
}

export function MotionView({ motionKey, distance = 8, enabled = true, style, ...props }) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(1));
  const motionStyle = useMemo(() => ({
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }]
  }), [distance, progress]);

  useLayoutEffect(() => {
    if (reduced || !enabled) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false
    });
    animation.start();
    return () => animation.stop();
  }, [enabled, motionKey, progress, reduced]);

  return <Animated.View {...props} style={[style, !reduced && enabled && motionStyle]} />;
}
