// Splash.js - intro animation shown every time the app starts:
// logo pops in with a glow ring, the app name slides up, then everything fades out.
import React, { useEffect, useRef } from "react";
import { View, Text, Animated, Easing, Platform, StyleSheet } from "react-native";
import { colors, spacing } from "./theme";
import { LogoImage } from "./components";

// onSwap: called when the fade-out starts (the login screen mounts underneath)
// onDone: called when the splash has fully faded away
export default function Splash({ onSwap, onDone }) {
  const nd = Platform.OS !== "web";
  const logo = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const title = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logo, { toValue: 1, friction: 6, tension: 70, useNativeDriver: nd }),
        Animated.timing(ring, { toValue: 1, duration: 1300, easing: Easing.out(Easing.quad), useNativeDriver: nd }),
        Animated.timing(title, { toValue: 1, duration: 550, delay: 450, easing: Easing.out(Easing.cubic), useNativeDriver: nd }),
      ]),
      Animated.delay(700),
    ]).start(() => {
      onSwap();
      Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: nd }).start(() => onDone());
    });
  }, []);

  const clamp = { extrapolate: "clamp" };
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, { opacity: fade }]}>
      <View style={styles.logoBox}>
        <Animated.View
          style={[styles.ring, {
            opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0], ...clamp }),
            transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9], ...clamp }) }],
          }]}
        />
        <Animated.View
          style={[styles.logo, {
            opacity: logo.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], ...clamp }),
            transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }],
          }]}
        >
          <LogoImage size={150} />
        </Animated.View>
      </View>
      <Animated.View style={{ opacity: title, transform: [{ translateY: title.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>
        <Text style={styles.name}>StudyBuddy</Text>
        <Text style={styles.tag}>Study smarter, together</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  logoBox: { width: 150, height: 150, alignItems: "center", justifyContent: "center", marginBottom: spacing.lg },
  ring: { position: "absolute", width: 150, height: 150, borderRadius: 75, borderWidth: 3, borderColor: colors.highlight },
  logo: { width: 150, height: 150 },
  name: { fontSize: 32, fontWeight: "800", color: colors.text, textAlign: "center" },
  tag: { color: colors.subtext, textAlign: "center", marginTop: 6 },
}); 