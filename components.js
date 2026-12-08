// components.js - reusable UI: Field, Button, Logo, ScreenHeader, InputRow, Orb, TabBar

import { Ionicons } from "@expo/vector-icons";
import React, { useState, useEffect, useRef, useContext, createContext } from "react";
import { View, Text, TextInput, Pressable, Image, Keyboard, Animated, Easing, Platform, StyleSheet, KeyboardAvoidingView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "./theme";

// Lifts its content above the on-screen keyboard (iOS AND Android) so you can always see what you type.
// Wrap a whole screen with it.
export function KeyboardView({ children, style }) {
  return (
    <KeyboardAvoidingView style={[{ flex: 1 }, style]} behavior="padding">
      {children}
    </KeyboardAvoidingView>
  );
}

// Current user's name + photo, so every screen header can show the profile on the right
export const UserContext = createContext({ name: "Student", photo: "", openProfile: () => {} });

// Round profile picture; falls back to the first letter of the name
export function Avatar({ photo, name = "S", size = 44 }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      {photo ? (
        <Image source={{ uri: photo }} style={{ width: size, height: size }} />
      ) : (
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: size * 0.42 }}>{(name[0] || "S").toUpperCase()}</Text>
      )}
    </View>
  );
}

export function Field({ label, error, hint, secure, ...props }) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secure);

  return (
    <View style={{ marginTop: spacing.md }}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, focused && styles.focused, !!error && styles.errorBorder]}>
        <TextInput
          style={styles.input}
          placeholderTextColor="#A98A78"
          secureTextEntry={hidden}
          {...props}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {secure && (
          <Pressable onPress={() => setHidden(!hidden)} hitSlop={10}>
            <Text style={styles.toggle}>{hidden ? "Show" : "Hide"}</Text>
          </Pressable>
        )}
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
      {!error && !!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

// Your logo picture, cropped to a circle. To use a different picture, change the filename on this line.
const LOGO = require("./assets/logo.jpg");

export function LogoImage({ size = 80 }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", borderWidth: Math.max(2, size * 0.025), borderColor: colors.highlight, backgroundColor: colors.highlight }}>
      <Image source={LOGO} resizeMode="cover" style={{ width: "100%", height: "100%" }} />
    </View>
  );
}

export function Logo() {
  return (
    <View style={styles.logoWrap}>
      <LogoImage size={84} />
      <Text style={styles.logoName}>StudyBuddy</Text>
    </View>
  );
}

export function Button({ title, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

export function ScreenHeader({ title, onBack, hideProfile }) {
  const u = useContext(UserContext);
  return (
    <View style={hs.header}>
      <Pressable onPress={onBack} hitSlop={10} style={hs.back}>
        <Text style={hs.backText}>‹</Text>
      </Pressable>
      <Text style={[hs.title, { flex: 1 }]} numberOfLines={1}>{title}</Text>
      {!hideProfile && (
        <Pressable onPress={u.openProfile} hitSlop={8} accessibilityRole="button" accessibilityLabel="Open my account" style={hs.profile}>
          <Avatar photo={u.photo} name={u.name} size={38} />
        </Pressable>
      )}
    </View>
  );
}

export function InputRow({ value, onChangeText, onSubmit, placeholder, label = "Add" }) {
  return (
    <View style={hs.inputRow}>
      <TextInput
        style={hs.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#A98A78"
        onSubmitEditing={onSubmit}
        returnKeyType="send"
      />
      <Pressable onPress={onSubmit} style={hs.send}>
        <Text style={hs.sendText}>{label}</Text>
      </Pressable>
    </View>
  );
}

// Soft glowing circle used as a decorative background (stacked translucent discs)
export function Orb({ color, size, style }) {
  return (
    <View pointerEvents="none" style={[{ position: "absolute", width: size, height: size, alignItems: "center", justifyContent: "center" }, style]}>
      {[1, 0.75, 0.5].map((k) => (
        <View key={k} style={{ position: "absolute", width: size * k, height: size * k, borderRadius: size, backgroundColor: color, opacity: 0.12 }} />
      ))}
    </View>
  );
}

const TABS = [
  ["Dashboard", "home", "home-outline", "Home"],
  ["ask", "chatbubble", "chatbubble-outline", "Ask"],
  ["notes", "document-text", "document-text-outline", "Notes"],
  ["quiz", "bulb", "bulb-outline", "Quiz"],
  ["schedule", "calendar", "calendar-outline", "Plan"],
  ["account", "person", "person-outline", "Me"],
];

// Floating bottom navigation (hidden while the keyboard is open)
export function TabBar({ screen, onNavigate }) {
  const insets = useSafeAreaInsets();
  const [kb, setKb] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setKb(true));
    const b = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKb(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  if (kb) return null;
  return (
    <View style={[hs.tabbar, { marginBottom: Math.max(insets.bottom, spacing.sm) }]}>
      {TABS.map(([key, iconOn, iconOff, label]) => {
  const on = screen === key;
  return (
    <Pressable key={key} onPress={() => onNavigate(key)} accessibilityRole="button" accessibilityLabel={label} style={[hs.tab, on && hs.tabOn]}>
      <Ionicons name={on ? iconOn : iconOff} size={22} color={on ? "#fff" : colors.subtext} />
      <Text style={[hs.tabLabel, on && { color: "#fff" }]}>{label}</Text>
    </Pressable>
  );
})} 
    </View>
  );
}

const styles = StyleSheet.create({
  logoWrap: { alignItems: "center" },
  logoName: { marginTop: spacing.md, fontSize: 28, fontWeight: "800", color: colors.text },
  label: { fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 6 },
  inputWrap: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: spacing.md },
  focused: { borderColor: colors.primary, backgroundColor: "rgba(255,255,255,0.14)" },
  errorBorder: { borderColor: colors.error },
  input: { flex: 1, minWidth: 0, paddingVertical: 13, fontSize: 15, color: colors.text, outlineWidth: 0 },
  toggle: { color: colors.text, fontWeight: "700", fontSize: 13 },
  error: { color: colors.error, fontSize: 12, marginTop: 4 },
  hint: { color: colors.subtext, fontSize: 12, marginTop: 4 },
  button: { backgroundColor: colors.primary, borderRadius: radius.sm, paddingVertical: 15, alignItems: "center", marginTop: spacing.lg },
  buttonPressed: { backgroundColor: colors.primaryDark, transform: [{ scale: 0.98 }] },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});

const hs = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", padding: spacing.lg, paddingBottom: spacing.md },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  backText: { fontSize: 28, color: colors.text, marginTop: -4 },
  title: { marginLeft: spacing.md, fontSize: 24, fontWeight: "800", color: colors.text },
  profile: { borderWidth: 2, borderColor: colors.highlight, borderRadius: 22, padding: 1, marginLeft: spacing.md },
  inputRow: { flexDirection: "row", alignItems: "stretch", marginHorizontal: spacing.lg, marginBottom: spacing.md },
  input: { flex: 1, minWidth: 0, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: spacing.md, fontSize: 15, color: colors.text, outlineWidth: 0 },
  send: { marginLeft: spacing.sm, backgroundColor: colors.primary, borderRadius: radius.sm, paddingHorizontal: spacing.md, justifyContent: "center" },
  sendText: { color: "#fff", fontWeight: "700" },
  tabbar: { flexDirection: "row", marginHorizontal: spacing.md, marginBottom: spacing.sm, marginTop: spacing.xs, padding: 6, borderRadius: 26, backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderColor: colors.border },
  tab: { flex: 1, alignItems: "center", paddingVertical: 7, borderRadius: 20 },
  tabOn: { backgroundColor: colors.primary },
  tabIcon: { fontSize: 18 },
  tabLabel: { fontSize: 10, fontWeight: "700", color: colors.subtext, marginTop: 1 },
});

// Fades and slides its children up when they first appear. Use `index` to stagger a list.
export function Reveal({ index = 0, enabled = true, from = 28, style, children }) {
  const v = useRef(new Animated.Value(enabled ? 0 : 1)).current;
  useEffect(() => {
    if (!enabled) return;
    Animated.timing(v, { toValue: 1, duration: 480, delay: 120 + index * 90, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== "web" }).start();
  }, []);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

// After login: 1) a circle grows from the button, 2) welcome splash with a checkmark pop,
// 3) the splash fades out while the Dashboard (mounted by onSwap) animates in.
export function LoginTransition({ name, onSwap, onDone }) {
  const circle = useRef(new Animated.Value(0)).current;
  const badge = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const text = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const started = useRef(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const nd = Platform.OS !== "web";

  useEffect(() => {
    if (!size.w || started.current) return;
    started.current = true;
    Animated.sequence([
      Animated.timing(circle, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: nd }),
      Animated.parallel([
        Animated.spring(badge, { toValue: 1, friction: 5, tension: 90, useNativeDriver: nd }),
        Animated.timing(ring, { toValue: 1, duration: 800, useNativeDriver: nd }),
        Animated.timing(text, { toValue: 1, duration: 450, delay: 200, useNativeDriver: nd }),
      ]),
      Animated.delay(600),
    ]).start(() => {
      onSwap();
      Animated.timing(fade, { toValue: 0, duration: 500, useNativeDriver: nd }).start(() => onDone());
    });
  }, [size.w]);

  // The circle starts near the Log in button and must reach the farthest corner
  const ox = size.w / 2;
  const oy = size.h * 0.7;
  const D = Math.sqrt(ox * ox + oy * oy) * 2;

  return (
    <Animated.View
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={[StyleSheet.absoluteFill, { opacity: fade, overflow: "hidden" }]}
    >
      {size.w > 0 && (
        <Animated.View
          style={{
            position: "absolute", width: D, height: D, borderRadius: D / 2, left: ox - D / 2, top: oy - D / 2,
            backgroundColor: colors.primary,
            transform: [{ scale: circle.interpolate({ inputRange: [0, 1], outputRange: [0.02, 1] }) }],
          }}
        />
      )}
      <View style={ts.center}>
        <View style={ts.badgeBox}>
          <Animated.View
            style={[ts.ring, {
              opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
              transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
            }]}
          />
          <Animated.View style={[ts.badge, { opacity: badge, transform: [{ scale: badge }] }]}>
            <Text style={ts.check}>✓</Text>
          </Animated.View>
        </View>
        <Animated.View style={{ opacity: text, transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
          <Text style={ts.welcome} numberOfLines={1}>{name ? `Welcome, ${name}!` : "Welcome!"}</Text>
          <Text style={ts.sub}>Getting your study space ready…</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const ts = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg },
  badgeBox: { width: 110, height: 110, alignItems: "center", justifyContent: "center", marginBottom: spacing.lg },
  ring: { position: "absolute", width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: colors.highlight },
  badge: { width: 110, height: 110, borderRadius: 55, backgroundColor: colors.highlight, alignItems: "center", justifyContent: "center" },
  check: { fontSize: 54, fontWeight: "800", color: "#3A0F12" },
  welcome: { fontSize: 28, fontWeight: "800", color: "#fff", textAlign: "center" },
  sub: { color: "#FFE9DA", textAlign: "center", marginTop: 6 },
});
