// DatePicker.js - tap-to-open calendar for choosing a date (used for the birthday).
// Stored as text in the app's "MM/DD/YYYY" format.
//
// How it works:
//  - Empty field: a short guided flow  Year -> Month -> Day  (each choice moves on by itself)
//  - Field already has a date: opens straight on the days; tap the Month or Year button to change just that
// The box is always the same small size, so it fits on phones and never jumps around.
import React, { useState, useRef } from "react";
import { View, Text, Pressable, Modal, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius } from "./theme";

const WEEK = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DARK = "#59171B"; // text on peach
const YEAR_SPAN = 100; // how many years back you can go
const CELL_H = 34; // height of one day row
const BODY_H = CELL_H * 6 + 22; // fixed height of the middle part (6 weeks + weekday letters)
const YEAR_ROW = 42; // height of one row in the year list

const pad = (n) => String(n).padStart(2, "0");
const fmt = (d) => `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`;
// "MM/DD/YYYY" -> Date (or null if it isn't a real date)
export const parseDate = (s) => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((s || "").trim());
  if (!m) return null;
  const d = new Date(+m[3], +m[1] - 1, +m[2]);
  return d.getFullYear() === +m[3] && d.getMonth() === +m[1] - 1 && d.getDate() === +m[2] ? d : null;
};
const buildGrid = (y, m) => {
  const start = new Date(y, m, 1 - new Date(y, m, 1).getDay());
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
};

export function DateField({ label, value, onChange, placeholder = "Select a date" }) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const minYear = today.getFullYear() - YEAR_SPAN;
  const selected = parseDate(value);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("days"); // "year" | "month" | "days"
  const [guided, setGuided] = useState(false); // true = Year -> Month -> Day steps
  const [view, setView] = useState({ y: today.getFullYear() - 18, m: 0 });
  const yearsRef = useRef(null);

  const years = Array.from({ length: YEAR_SPAN + 1 }, (_, i) => today.getFullYear() - i);
  const atMax = view.y > today.getFullYear() || (view.y === today.getFullYear() && view.m >= today.getMonth());
  const atMin = view.y <= minYear && view.m === 0;

  const scrollToYear = (y) => {
    const row = Math.floor(years.indexOf(y) / 4);
    setTimeout(() => yearsRef.current?.scrollTo({ y: Math.max(0, (row - 1) * YEAR_ROW), animated: false }), 60);
  };

  const openPicker = () => {
    const base = selected || new Date(today.getFullYear() - 18, 0, 1); // new birthday: start around 18 years ago
    setView({ y: base.getFullYear(), m: base.getMonth() });
    setGuided(!selected);
    setMode(selected ? "days" : "year");
    if (!selected) scrollToYear(base.getFullYear());
    setOpen(true);
  };
  const shift = (n) => {
    const d = new Date(view.y, view.m + n, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };
  const chooseYear = (y) => {
    const maxM = y === today.getFullYear() ? today.getMonth() : 11;
    setView({ y, m: Math.min(view.m, maxM) });
    setMode(guided ? "month" : "days");
  };
  const chooseMonth = (i) => {
    setView({ ...view, m: i });
    setMode("days");
    setGuided(false);
  };
  const chooseDay = (d) => {
    if (d > today) return;
    onChange(fmt(d));
    setOpen(false);
  };
  const togglePill = (which) => {
    setGuided(false);
    if (mode === which) return setMode("days");
    setMode(which);
    if (which === "year") scrollToYear(view.y);
  };

  const hint = guided ? { year: "Step 1 of 3 · Choose the year", month: "Step 2 of 3 · Choose the month", days: "Step 3 of 3 · Choose the day" }[mode] : "";

  return (
    <View style={{ marginTop: spacing.md }}>
      <Text style={st.label}>{label}</Text>
      <Pressable onPress={openPicker} accessibilityRole="button" accessibilityLabel={`${label}: ${value || "not set"}. Tap to choose a date`} style={st.box}>
        <Text style={value ? st.value : st.placeholder}>{value || placeholder}</Text>
        <Ionicons name="calendar-outline" size={20} color={colors.subtext} />
      </Pressable>

      <Modal visible={open} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.overlay} onPress={() => setOpen(false)}>
          <Pressable style={st.dialog} onPress={() => {}}>
            {/* Month / Year buttons with arrows */}
            <View style={st.head}>
              <Pressable onPress={() => shift(-1)} disabled={atMin || mode !== "days"} hitSlop={8} accessibilityLabel="Previous month" style={[st.arrow, (atMin || mode !== "days") && { opacity: 0.25 }]}>
                <Text style={st.arrowText}>‹</Text>
              </Pressable>
              <View style={st.pills}>
                <Pressable onPress={() => togglePill("month")} accessibilityRole="button" accessibilityLabel="Choose month" style={[st.pill, mode === "month" && st.pillOn]}>
                  <Text style={[st.pillText, mode === "month" && { color: DARK }]} numberOfLines={1}>{MONTHS[view.m]} ▾</Text>
                </Pressable>
                <Pressable onPress={() => togglePill("year")} accessibilityRole="button" accessibilityLabel="Choose year" style={[st.pill, mode === "year" && st.pillOn]}>
                  <Text style={[st.pillText, mode === "year" && { color: DARK }]}>{view.y} ▾</Text>
                </Pressable>
              </View>
              <Pressable onPress={() => shift(1)} disabled={atMax || mode !== "days"} hitSlop={8} accessibilityLabel="Next month" style={[st.arrow, (atMax || mode !== "days") && { opacity: 0.25 }]}>
                <Text style={st.arrowText}>›</Text>
              </Pressable>
            </View>
            <Text style={st.hint}>{hint || " "}</Text>

            {/* Middle part: always the same height */}
            <View style={{ height: BODY_H }}>
              {mode === "days" && (
                <>
                  <View style={st.weekRow}>
                    {WEEK.map((w, i) => <Text key={i} style={[st.week, i === 0 && { color: colors.highlight }]}>{w}</Text>)}
                  </View>
                  <View style={st.grid}>
                    {buildGrid(view.y, view.m).map((d) => {
                      const inMonth = d.getMonth() === view.m;
                      const future = d > today;
                      const on = !!selected && d.getTime() === selected.getTime();
                      return (
                        <Pressable key={d.getTime()} onPress={() => chooseDay(d)} disabled={future || !inMonth} style={st.cell} accessibilityRole="button" accessibilityLabel={`${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`}>
                          {inMonth && (
                            <View style={[st.day, on && st.dayOn, d.getTime() === today.getTime() && !on && st.dayToday]}>
                              <Text style={[st.dayText, d.getDay() === 0 && { color: colors.highlight }, future && { opacity: 0.3 }, on && { color: DARK, fontWeight: "800" }]}>{d.getDate()}</Text>
                            </View>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              )}

              {mode === "month" && (
                <View style={st.chips}>
                  {MONTHS.map((mn, i) => {
                    const blocked = view.y === today.getFullYear() && i > today.getMonth();
                    return (
                      <Pressable key={mn} disabled={blocked} onPress={() => chooseMonth(i)} accessibilityRole="button" style={[st.chip, st.monthChip, view.m === i && st.chipOn, blocked && { opacity: 0.3 }]}>
                        <Text style={[st.chipText, view.m === i && { color: DARK }]}>{mn.slice(0, 3)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {mode === "year" && (
                <ScrollView ref={yearsRef} nestedScrollEnabled showsVerticalScrollIndicator={false}>
                  <View style={st.chips}>
                    {years.map((y) => (
                      <Pressable key={y} onPress={() => chooseYear(y)} accessibilityRole="button" style={[st.chip, st.yearChip, view.y === y && st.chipOn]}>
                        <Text style={[st.chipText, view.y === y && { color: DARK }]}>{y}</Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              )}
            </View>

            <View style={st.footer}>
              {!!value && (
                <Pressable onPress={() => { onChange(""); setOpen(false); }} hitSlop={8}><Text style={[st.link, { color: colors.danger }]}>Clear</Text></Pressable>
              )}
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => setOpen(false)} hitSlop={8}><Text style={st.link}>Cancel</Text></Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  label: { fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 6 },
  box: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: 13 },
  value: { color: colors.text, fontSize: 15 },
  placeholder: { color: "#A98A78", fontSize: 15 },
  overlay: { flex: 1, backgroundColor: "rgba(25,5,8,0.7)", alignItems: "center", justifyContent: "center", padding: spacing.md },
  dialog: { width: "100%", maxWidth: 320, backgroundColor: "#4A1519", borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  arrowText: { color: colors.text, fontSize: 20, marginTop: -3 },
  pills: { flex: 1, flexDirection: "row", justifyContent: "center", alignItems: "center", paddingHorizontal: 4 },
  pill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: colors.border, marginHorizontal: 3, backgroundColor: colors.card },
  pillOn: { backgroundColor: colors.highlight, borderColor: colors.highlight },
  pillText: { color: colors.text, fontWeight: "800", fontSize: 13 },
  hint: { color: colors.subtext, fontSize: 12, textAlign: "center", height: 20, lineHeight: 20, marginVertical: 2 },
  weekRow: { flexDirection: "row", height: 22, alignItems: "center" },
  week: { width: "14.2857%", textAlign: "center", color: colors.subtext, fontSize: 11, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "14.2857%", height: CELL_H, alignItems: "center", justifyContent: "center" },
  day: { width: 31, height: 31, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: colors.highlight },
  dayToday: { borderWidth: 1.5, borderColor: colors.highlight },
  dayText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start" },
  chip: { marginHorizontal: "1.2%", marginBottom: 6, alignItems: "center", justifyContent: "center", borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  monthChip: { width: "29.5%", height: 46, marginBottom: 8 },
  yearChip: { width: "21.5%", height: 36 },
  chipOn: { backgroundColor: colors.highlight, borderColor: colors.highlight },
  chipText: { color: colors.text, fontWeight: "700", fontSize: 14 },
  footer: { flexDirection: "row", alignItems: "center", paddingTop: spacing.sm, paddingBottom: 2 },
  link: { color: colors.highlight, fontWeight: "700", fontSize: 14 },
});