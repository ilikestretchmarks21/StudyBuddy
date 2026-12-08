// FocusScreen.js - study timer: 25 minutes of focus, then a 5-minute break
import React, { useState, useEffect } from "react";
import { View, Text, Pressable, ScrollView, Vibration, StyleSheet } from "react-native";
import { ScreenHeader, Button } from "../components";
import { colors, spacing, radius } from "../theme";

const LENGTH = { focus: 25 * 60, break: 5 * 60 };
const pad = (n) => String(n).padStart(2, "0");

// Kept outside the screen so the timer continues when you switch tabs
let saved = { mode: "focus", endsAt: null, left: LENGTH.focus, done: 0 };

export default function FocusScreen({ onNavigate }) {
  const [t, setT] = useState(saved);
  const [now, setNow] = useState(Date.now());
  const update = (next) => { saved = next; setT(next); setNow(Date.now()); };

  const running = !!t.endsAt;
  const left = running ? Math.max(0, Math.ceil((t.endsAt - now) / 1000)) : t.left;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [running]);

  // Time is up: switch between focus and break, and wait for Start
  useEffect(() => {
    if (!running || left > 0) return;
    Vibration.vibrate(800);
    const mode = t.mode === "focus" ? "break" : "focus";
    update({ mode, endsAt: null, left: LENGTH[mode], done: t.done + (t.mode === "focus" ? 1 : 0) });
  }, [running, left]);

  const toggle = () =>
    update(running ? { ...t, endsAt: null, left } : { ...t, endsAt: Date.now() + t.left * 1000 });
  const choose = (mode) => update({ ...t, mode, endsAt: null, left: LENGTH[mode] });

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Focus Timer" onBack={() => onNavigate("Dashboard")} />
      <ScrollView contentContainerStyle={st.body}>
        <View style={st.card}>
          <View style={st.tabs}>
            {["focus", "break"].map((m) => (
              <Pressable key={m} onPress={() => choose(m)} style={[st.tab, t.mode === m && st.tabOn]} accessibilityRole="button">
                <Text style={st.text}>{m === "focus" ? "Focus 25" : "Break 5"}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={st.time}>{pad(Math.floor(left / 60))}:{pad(left % 60)}</Text>
          <Text style={st.hint}>{t.mode === "focus" ? "Put your phone down and study." : "Rest your eyes and stretch."}</Text>
          <Button title={running ? "Pause" : "Start"} onPress={toggle} />
          <Pressable onPress={() => choose(t.mode)} style={st.reset} accessibilityRole="button">
            <Text style={st.text}>Reset</Text>
          </Pressable>
          <Text style={st.hint}>Focus sessions finished: {t.done}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  body: { padding: spacing.lg },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg },
  tabs: { flexDirection: "row", gap: spacing.sm },
  tab: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  tabOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  text: { color: colors.text, fontWeight: "700" },
  time: { color: colors.text, fontSize: 72, fontWeight: "800", textAlign: "center", marginTop: spacing.lg },
  hint: { color: colors.subtext, textAlign: "center", marginVertical: spacing.md },
  reset: { alignSelf: "center", padding: spacing.md },
});