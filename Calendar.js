// Calendar.js - month calendar used on Home (shows your plans) and in the Plan form (picks a date)
import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { ymd, fromYmd } from "./dates";
import { colors, spacing, radius } from "./theme";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEK = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export default function Calendar({ selected, onSelect, tasks = [] }) {
  const [view, setView] = useState(() => fromYmd(selected));
  const y = view.getFullYear(), m = view.getMonth();
  const first = new Date(y, m, 1).getDay();
  const days = Array.from({ length: 42 }, (_, i) => new Date(y, m, 1 - first + i));
  const planned = new Set(tasks.map((t) => t.date));
  const arrow = (n, sign, label) => (
    <Pressable onPress={() => setView(new Date(y, m + n, 1))} hitSlop={8} accessibilityLabel={label} style={st.arrow}>
      <Text style={st.arrowText}>{sign}</Text>
    </Pressable>
  );

  return (
    <View style={st.box}>
      <View style={st.head}>
        {arrow(-1, "‹", "Previous month")}
        <Text style={st.month}>{MONTHS[m].toUpperCase()} {y}</Text>
        {arrow(1, "›", "Next month")}
      </View>
      <View style={st.grid}>
        {WEEK.map((w) => <Text key={w} style={st.week}>{w}</Text>)}
        {days.map((d) => {
          const key = ymd(d);
          const on = key === selected;
          return (
            <Pressable key={key} onPress={() => { onSelect(key); setView(d); }} style={st.cell} accessibilityRole="button" accessibilityLabel={d.toDateString()}>
              <View style={[st.day, key === ymd(new Date()) && st.today, on && st.on]}>
                <Text style={[st.text, d.getMonth() !== m && { opacity: 0.35 }, on && st.onText]}>{d.getDate()}</Text>
                {planned.has(key) && <View style={[st.dot, on && { backgroundColor: "#2A0A0D" }]} />}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  box: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.sm },
  arrow: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  arrowText: { color: colors.text, fontSize: 22, marginTop: -3 },
  month: { color: colors.highlight, fontWeight: "800", fontSize: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  week: { width: "14.2857%", textAlign: "center", color: colors.subtext, fontSize: 11, fontWeight: "700" },
  cell: { width: "14.2857%", alignItems: "center", paddingVertical: 2 },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  today: { borderWidth: 1, borderColor: colors.highlight },
  on: { backgroundColor: colors.highlight },
  text: { color: colors.text, fontWeight: "600" },
  onText: { color: "#2A0A0D", fontWeight: "800" },
  dot: { position: "absolute", bottom: 3, width: 5, height: 5, borderRadius: 3, backgroundColor: colors.highlight },
});
