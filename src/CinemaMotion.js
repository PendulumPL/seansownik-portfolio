import React, { useEffect, useRef, useState } from "react";
import { Animated, BackHandler, Easing, Image, StyleSheet, View } from "react-native";
import TitleDiscovery from "./TitleDiscovery";
import { CinemaSafeArea, cinemaStyles, useCinema } from "./cinemaStyle";
import { MotionView } from "./uiMotion";

function measure(ref) {
  return new Promise((resolve) => {
    const view = ref?.current;
    if (!view) { resolve(null); return; }
    const timer = setTimeout(() => resolve(null), 140);
    view.measureInWindow((x, y, width, height) => {
      clearTimeout(timer);
      resolve(width > 0 && height > 0 ? { x, y, width, height } : null);
    });
  });
}

function overlaps(rect, area) {
  return rect && area && rect.x < area.x + area.width && rect.y < area.y + area.height &&
    rect.x + rect.width > area.x && rect.y + rect.height > area.y;
}

function FlyingPoster({ uri, flight, progress }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const { from, to, area } = flight;
  const x = to.x + to.width / 2 - from.x - from.width / 2;
  const y = to.y + to.height / 2 - from.y - from.height / 2;
  const between = (value) => progress.interpolate({ inputRange: [0, 1], outputRange: [0, value] });
  const scale = (value) => progress.interpolate({ inputRange: [0, 1], outputRange: [1, value] });
  return (
    <Animated.View pointerEvents="none" style={[styles.flyer, {
      left: from.x - area.x,
      top: from.y - area.y,
      width: from.width,
      height: from.height,
      transform: [{ translateX: between(x) }, { translateY: between(y) }, { scaleX: scale(to.width / from.width) }, { scaleY: scale(to.height / from.height) }],
      opacity: progress.interpolate({ inputRange: [0, 0.88, 1], outputRange: [1, 1, 0] })
    }]}>
      <Image source={{ uri }} fadeDuration={0} style={styles.flyerArt} />
    </Animated.View>
  );
}

export function DiscoveryOverlay({ screens, reduced, onBack, ...props }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const { item, source } = screens[0];
  const surface = useRef(null);
  const destination = useRef(null);
  const began = useRef(false);
  const closing = useRef(false);
  const mounted = useRef(true);
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const [flight, setFlight] = useState(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; opacity.stopAnimation(); progress.stopAnimation(); };
  }, [opacity, progress]);

  const fade = (toValue, duration, done) => Animated.timing(opacity, {
    toValue, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false
  }).start(({ finished }) => { if (finished && mounted.current) done?.(); });

  const cue = async (leaving) => {
    if (reduced) { if (leaving) onBack(); else opacity.setValue(1); return; }
    const [tile, poster, area] = item.poster && source
      ? await Promise.all([measure(source), measure(destination), measure(surface)]) : [];
    if (!mounted.current || (!leaving && closing.current)) return;
    if (overlaps(tile, area) && overlaps(poster, area)) {
      progress.setValue(0);
      setFlight({ from: leaving ? poster : tile, to: leaving ? tile : poster, area, leaving, onExit: onBack });
    } else fade(leaving ? 0 : 1, leaving ? 160 : 210, leaving ? onBack : undefined);
  };

  useEffect(() => {
    if (!flight) return;
    const animation = Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: 325, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false }),
      Animated.timing(opacity, { toValue: flight.leaving ? 0 : 1, duration: 230, useNativeDriver: true, isInteraction: false })
    ]);
    animation.start(({ finished }) => {
      if (!finished || !mounted.current) return;
      setFlight(null);
      if (flight.leaving) flight.onExit();
    });
    return () => animation.stop();
  }, [flight, opacity, progress]);

  const open = () => { if (!began.current) { began.current = true; cue(false); } };
  const back = () => {
    if (screens.length > 1) { onBack(); return; }
    if (closing.current) return;
    closing.current = true;
    setFlight(null);
    cue(true);
  };

  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => { back(); return true; });
    return () => listener.remove();
  });

  return (
    <CinemaSafeArea style={styles.overlay} accessibilityViewIsModal>
      <View ref={surface} collapsable={false} style={styles.surface} onLayout={open}>
        <Animated.View style={[styles.content, { opacity }]}>
          {screens.map(({ item: page }, index) => {
            const active = index === screens.length - 1;
            return (
              <MotionView key={page.id} enabled={index > 0 && active} style={active ? styles.content : styles.hidden} importantForAccessibility={active ? "auto" : "no-hide-descendants"} accessibilityElementsHidden={!active}>
                <TitleDiscovery {...props} item={page} posterRef={index === 0 ? destination : undefined} reduced={reduced} onBack={back} />
              </MotionView>
            );
          })}
        </Animated.View>
        {flight && <FlyingPoster uri={item.poster} flight={flight} progress={progress} />}
      </View>
    </CinemaSafeArea>
  );
}

export function SlidingTicket({ reduced, style, children }) {
  const progress = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) { progress.setValue(1); return; }
    const animation = Animated.timing(progress, { toValue: 1, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [progress, reduced]);
  return <Animated.View accessibilityViewIsModal style={[style, { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [170, 0] }) }] }]}>{children}</Animated.View>;
}

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 5 },
  surface: { flex: 1 },
  content: { flex: 1, backgroundColor: cinema.background },
  hidden: { display: "none" },
  flyer: { position: "absolute", zIndex: 6, borderRadius: 12, overflow: "hidden", backgroundColor: cinema.panel },
  flyerArt: { width: "100%", height: "100%" }
}));
