// DashboardScreen.js - greeting, profile avatar (opens Account), progress card, 4 study tools, tip
import React, { useEffect, useState } from "react";
import { ScrollView, View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow } from "../theme";
import { Avatar, Reveal } from "../components";
import { LinearGradient } from "expo-linear-gradient";
import { ymd, fmtTime } from "../dates";
import Calendar from "../Calendar";
import { supabase } from "../supabase";

const CARDS = [
  { key: "ask", icon: "chatbubble-ellipses-outline", title: "Ask AI", note: "Get help with any topic", tint: colors.tintBlue },
  { key: "notes", icon: "document-text-outline", title: "Notes", note: "Your saved study notes", tint: colors.tintYellow },
  { key: "quiz", icon: "bulb-outline", title: "Quiz Me", note: "Test what you know", tint: colors.tintMint },
  { key: "schedule", icon: "calendar-outline", title: "Schedule", note: "Plan your study time", tint: colors.tintPeach },
];
const TIPS = [
  "Study in short bursts: 25 minutes on, 5 minutes off.",
  "Test yourself instead of rereading. It sticks better.",
  "Sleep helps your brain save what you learned.",
];

export default function DashboardScreen({ onNavigate, user = "Student", notes = [], tasks = [], profile = {}, animate = false }) {
  // TEMPORARY: Supabase connection test (delete after it works)
  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      console.log("Supabase connected:", !!data, error?.message);
    });
  }, []);

  const h = new Date().getHours();
  const greeting = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const todays = tasks.filter((t) => t.date === ymd(new Date())); // today's schedule items

  const [picked, setPicked] = useState(() => ymd(new Date())); // day tapped on the calendar
  const plans = tasks.filter((t) => t.date === picked);

  // Exam countdown: the nearest unfinished plan whose title mentions an exam
  const exam = tasks
    .filter((t) => !t.done && t.date >= ymd(new Date()) && /\b(exams?|midterms?|finals|test)\b/i.test(t.title))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const daysLeft = exam ? Math.round((new Date(exam.date) - new Date(ymd(new Date()))) / 86400000) : 0;

  // Reminders: unfinished schedules from today up to 3 days ahead
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
  const soon = tasks
    .filter((t) => !t.done && t.date >= day(0) && t.date <= day(3))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
    .slice(0, 3);
  const when = (t) => {
    const label = t.date === day(0) ? "Today" : t.date === day(1) ? "Tomorrow" : t.date.slice(5).replace("-", "/");
    return t.start ? `${label}, ${fmtTime(t.start)}` : label;
  };
  const total = todays.length;
  const done = todays.filter((t) => t.done).length;
  const pct = total ? (done / total) * 100 : 0;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Reveal enabled={animate} index={0}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello} numberOfLines={1}>{greeting}, {user}</Text>
            <View style={styles.highlightWrap}>
              <View style={styles.highlightBar} />
              <Text style={styles.headline}>Ready to study?</Text>
            </View>
          </View>
          <Pressable
            onPress={() => onNavigate("account")}
            accessibilityRole="button"
            accessibilityLabel="Open my account"
            style={({ pressed }) => [styles.avatar, pressed && { opacity: 0.8 }]}
          >
            <Avatar photo={profile.photo} name={user} size={46} />
          </Pressable>
        </View>
      </Reveal>

      <Reveal enabled={animate} index={1}>
        <Pressable style={({ pressed }) => [styles.hero, pressed && { opacity: 0.95 }]} onPress={() => onNavigate("schedule")}>
          <LinearGradient colors={["#B8574F", "#3A0F12"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={styles.badge}><Text style={styles.badgeText}>{Math.round(pct)}%</Text></View>
          <Text style={styles.heroLabel}>TODAY'S PROGRESS</Text>
          <Text style={styles.heroTitle}>
            {total ? `${done} of ${total} tasks done` : "Nothing planned today"}
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${pct}%` }]} />
          </View>
          <Text style={styles.heroLink}>
            {!total ? "Plan your day ›" : done === total ? "All done! 🎉" : "Tap to continue ›"}
          </Text>
        </Pressable>
      </Reveal>

      {!profile.course && (
        <Reveal enabled={animate} index={2}>
          <Pressable style={styles.nudge} onPress={() => onNavigate("account")}>
            <Ionicons name="person-outline" size={17} color={colors.highlight} style={{ marginRight: spacing.sm }} />
            <Text style={styles.nudgeText}>Complete your student profile ›</Text>
          </Pressable>
        </Reveal>
      )}

      {exam && (
        <Pressable onPress={() => onNavigate("schedule")} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.primary, borderRadius: 16, padding: 16, marginVertical: 8 }}>
          <Ionicons name="school-outline" size={26} color={colors.text} />
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle} numberOfLines={2}>{exam.title}</Text>
            <Text style={{ color: colors.text }}>{daysLeft === 0 ? "Today. Good luck!" : daysLeft === 1 ? "Tomorrow" : `In ${daysLeft} days`}</Text>
          </View>
        </Pressable>
      )}

      <View style={{ marginVertical: 8 }}>
        <Calendar selected={picked} onSelect={setPicked} tasks={tasks} />
        {plans.length === 0 ? (
          <Text style={[styles.cardNote, { marginTop: 8 }]}>No plans on this day.</Text>
        ) : (
          plans.map((t) => (
            <Text key={t.id} style={[styles.cardNote, { marginTop: 8 }]}>{t.start ? fmtTime(t.start) : "All day"}  •  {t.title}</Text>
          ))
        )}
      </View>

      {soon.length > 0 && (
        <Pressable onPress={() => onNavigate("schedule")} accessibilityRole="button" style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginVertical: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="notifications-outline" size={20} color={colors.highlight} />
            <Text style={styles.cardTitle}>Coming up</Text>
          </View>
          {soon.map((t) => (
            <Text key={t.id} style={[styles.cardNote, { marginTop: 8 }]} numberOfLines={1}>{when(t)}  •  {t.title}</Text>
          ))}
        </Pressable>
      )}

      <Reveal enabled={animate} index={3}>
        <Text style={styles.section}>Study tools</Text>
      </Reveal>
      <View style={styles.grid}>
        {CARDS.map((c, i) => (
          <Reveal key={c.key} enabled={animate} index={4 + i} style={{ width: "48%" }}>
            <Pressable
              onPress={() => onNavigate(c.key)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.card, c.key === "ask" && styles.cardFeatured, pressed && styles.cardPressed]}
            >
              <View style={[styles.iconWrap, { backgroundColor: c.tint }]}>
                <Ionicons name={c.icon} size={24} color={c.key === "ask" ? "#fff" : colors.highlight} />
              </View>
              <Text style={styles.cardTitle}>{c.title}</Text>
              <Text style={[styles.cardNote, c.key === "ask" && { color: "#FFE9DA" }]}>
                {c.key === "notes" ? `${notes.length} saved` : c.key === "schedule" ? `${done}/${total} done` : c.note}
              </Text>
            </Pressable>
          </Reveal>
        ))}
      </View>

      <Reveal enabled={animate} index={8}>
        <Pressable onPress={() => onNavigate("focus")} accessibilityRole="button" style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
          <View style={[styles.iconWrap, { backgroundColor: colors.tintMint }]}>
            <Ionicons name="timer-outline" size={24} color={colors.highlight} />
          </View>
          <Text style={styles.cardTitle}>Focus Timer</Text>
          <Text style={styles.cardNote}>25 minutes study, 5 minutes break</Text>
        </Pressable>
        <View style={styles.tip}>
          <View style={styles.tipHeader}>
            <Ionicons name="sparkles-outline" size={16} color={colors.highlight} style={{ marginRight: 6 }} />
            <Text style={styles.tipTitle}>Study tip</Text>
          </View>
          <Text style={styles.tipText}>{TIPS[new Date().getDate() % TIPS.length]}</Text>
        </View>
      </Reveal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  header: { flexDirection: "row", alignItems: "center", marginBottom: spacing.lg },
  hello: { fontSize: 15, color: colors.subtext, fontWeight: "600" },
  highlightWrap: { marginTop: 4, alignSelf: "flex-start", justifyContent: "flex-end" },
  highlightBar: { position: "absolute", left: -4, right: -4, bottom: 3, height: 12, backgroundColor: "rgba(184,87,79,0.8)", borderRadius: 3 },
  headline: { fontSize: 28, fontWeight: "800", color: colors.text },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: colors.highlight, marginLeft: spacing.md },
  avatarText: { color: "#fff", fontSize: 22, fontWeight: "800" },
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.lg, overflow: "hidden", ...shadow },
  badge: { position: "absolute", top: spacing.lg, right: spacing.lg, backgroundColor: colors.highlight, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { color: "#3A0F12", fontWeight: "800", fontSize: 13 },
  heroLabel: { color: "#FFE9DA", fontSize: 12, fontWeight: "700", letterSpacing: 1 },
  heroTitle: { color: "#fff", fontSize: 22, fontWeight: "800", marginTop: 4, marginBottom: spacing.md },
  track: { height: 10, backgroundColor: "rgba(255,255,255,0.25)", borderRadius: 5, overflow: "hidden" },
  fill: { height: 10, backgroundColor: colors.highlight, borderRadius: 5 },
  heroLink: { color: "#fff", fontWeight: "700", marginTop: spacing.md },
  nudge: { flexDirection: "row", alignItems: "center", backgroundColor: colors.tintYellow, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.md },
  nudgeText: { fontWeight: "700", color: colors.text },
  section: { fontSize: 18, fontWeight: "800", color: colors.text, marginTop: spacing.lg, marginBottom: spacing.md },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  card: { width: "100%", backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md, ...shadow },
  cardFeatured: { backgroundColor: colors.primary, borderColor: colors.primary },
  cardPressed: { transform: [{ scale: 0.97 }] },
  iconWrap: { width: 48, height: 48, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  cardTitle: { marginTop: spacing.md, fontSize: 17, fontWeight: "700", color: colors.text },
  cardNote: { marginTop: 2, fontSize: 12, color: colors.subtext },
  tip: { backgroundColor: colors.tintYellow, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.xs },
  tipHeader: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  tipTitle: { fontWeight: "800", color: colors.text },
  tipText: { color: colors.text, fontSize: 14 },
});

