// NamePrompt.js - asks "What should we call you?" once, right after the first login
import React, { useState } from "react";
import { View, Text, Pressable, KeyboardAvoidingView, Platform, StyleSheet } from "react-native";
import { Field, Button } from "./components";
import { colors, spacing, radius } from "./theme";

export default function NamePrompt({ initial = "", onSave, onSkip }) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState("");

  const submit = () => {
    const n = name.trim();
    if (!n) return setError("Please enter a name");
    onSave(n);
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={[StyleSheet.absoluteFill, styles.overlay]}>
      <View style={styles.card}>
        <Text style={styles.emoji}>👋</Text>
        <Text style={styles.title}>What should we call you?</Text>
        <Text style={styles.sub}>We'll use this name to greet you. You can change it anytime in My Account.</Text>
        <Field
          label="Your name"
          placeholder="e.g. Dave"
          value={name}
          onChangeText={(v) => { setName(v); setError(""); }}
          error={error}
          autoFocus
          maxLength={30}
          returnKeyType="done"
          onSubmitEditing={submit}
        />
        <Button title="Continue" onPress={submit} />
        <Pressable onPress={onSkip} hitSlop={8} style={styles.skip} accessibilityRole="button">
          <Text style={styles.skipText}>Skip for now</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: "rgba(25,5,8,0.82)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  card: { width: "100%", maxWidth: 360, backgroundColor: "#2A0A0D", borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.lg },
  emoji: { fontSize: 34, textAlign: "center" },
  title: { fontSize: 20, fontWeight: "800", color: colors.text, textAlign: "center", marginTop: spacing.sm },
  sub: { color: colors.subtext, textAlign: "center", marginTop: 6 },
  skip: { alignSelf: "center", marginTop: spacing.md },
  skipText: { color: colors.subtext, fontWeight: "700", textDecorationLine: "underline" },
});
