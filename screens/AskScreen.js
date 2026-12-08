// AskScreen.js - chat with StudyBuddy, powered by the Gemini API
import React, { useState, useRef } from "react";
import { View, Text, Pressable, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from "react-native";
import { ScreenHeader, InputRow } from "../components";
import { colors, spacing, radius } from "../theme";
import { askGemini } from "../gemini";

const SUGGESTIONS = ["How do I focus?", "Exam tips", "Help me remember"];

export default function AskScreen({ onNavigate }) {
  const [msgs, setMsgs] = useState([{ id: 0, from: "bot", text: "Hi! I'm your study buddy. Ask me anything about studying." }]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const ref = useRef(null);

  const send = async (t) => {
    const q = (typeof t === "string" ? t : text).trim();
    if (!q || typing) return;
    const next = [...msgs, { id: Date.now(), from: "me", text: q }];
    setMsgs(next);
    setText("");
    setTyping(true);
    try {
      const answer = await askGemini(next);
      setMsgs((m) => [...m, { id: Date.now() + 1, from: "bot", text: answer }]);
    } catch (e) {
      setMsgs((m) => [...m, { id: Date.now() + 1, from: "bot", error: true, text: e.message }]);
    } finally {
      setTyping(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScreenHeader title="Ask AI" onBack={() => onNavigate("Dashboard")} />
      <ScrollView ref={ref} onContentSizeChange={() => ref.current?.scrollToEnd({ animated: true })} contentContainerStyle={styles.chat}>
        {msgs.map((m) => (
          <View key={m.id} style={[styles.bubble, m.from === "me" ? styles.me : styles.bot]}>
            <Text style={m.from === "me" ? styles.meText : [styles.botText, m.error && { color: colors.error }]}>{m.text}</Text>
          </View>
        ))}
        {typing && (
          <View style={[styles.bubble, styles.bot]}>
            <Text style={styles.botText}>Typing…</Text>
          </View>
        )}
      </ScrollView>
      <View style={styles.chips}>
        {SUGGESTIONS.map((s) => (
          <Pressable key={s} style={styles.chip} onPress={() => send(s)}>
            <Text style={styles.chipText}>{s}</Text>
          </Pressable>
        ))}
      </View>
      <InputRow value={text} onChangeText={setText} onSubmit={send} placeholder="Ask a question…" label="Send" />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  chat: { padding: spacing.lg, paddingTop: spacing.sm },
  bubble: { maxWidth: "82%", padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.sm },
  bot: { alignSelf: "flex-start", backgroundColor: colors.card },
  me: { alignSelf: "flex-end", backgroundColor: colors.primary },
  botText: { color: colors.text, fontSize: 15 },
  meText: { color: "#fff", fontSize: 15 },
  chips: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  chip: { backgroundColor: colors.tintYellow, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8, marginBottom: 6 },
  chipText: { color: colors.text, fontSize: 13, fontWeight: "600" },
});
