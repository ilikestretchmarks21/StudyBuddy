// ScheduleScreen.js - month calendar + timeline for the selected day.
// Add with the "+" button, tap a card to edit or delete it, tick the box to mark it done.
import React, { useState, useMemo } from "react";
import { View, Text, Pressable, ScrollView, Modal, KeyboardAvoidingView, Platform, StyleSheet, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Field } from "../components";
import { colors, spacing, radius, shadow } from "../theme";
import { pad, ymd, fromYmd, fmtTime } from "../dates";

const WEEK = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DARK = "#3A0F12"; // text on peach

const longDate = (s) => {
  const d = fromYmd(s);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};
const buildGrid = (y, m) => {
  const start = new Date(y, m, 1 - new Date(y, m, 1).getDay());
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
};
const byStart = (a, b) => (a.start || "99:99").localeCompare(b.start || "99:99");
const addHour = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h >= 23 ? "23:59" : `${pad(h + 1)}:${pad(m)}`;
};
const blank = (date) => ({ id: null, title: "", date, start: "09:00", end: "10:00", place: "", notes: "", done: false });

export default function ScheduleScreen({ onNavigate, tasks, setTasks }) {
  const today = ymd(new Date());
  const [selected, setSelected] = useState(today);
  const [view, setView] = useState(() => ({ y: new Date().getFullYear(), m: new Date().getMonth() }));
  const [editor, setEditor] = useState(null); // null = closed, otherwise the item being added/edited

  const grid = useMemo(() => buildGrid(view.y, view.m), [view]);
  const counts = useMemo(() => {
    const c = {};
    tasks.forEach((t) => { c[t.date] = (c[t.date] || 0) + 1; });
    return c;
  }, [tasks]);
  const items = tasks.filter((t) => t.date === selected).sort(byStart);

  const shift = (n) => {
    const d = new Date(view.y, view.m + n, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };
  const pickDay = (d) => {
    setSelected(ymd(d));
    if (d.getMonth() !== view.m) setView({ y: d.getFullYear(), m: d.getMonth() });
  };

  const save = (d) => {
    const item = { ...d, title: d.title.trim(), place: d.place.trim(), notes: d.notes.trim() };
    setTasks(item.id ? tasks.map((t) => (t.id === item.id ? item : t)) : [...tasks, { ...item, id: String(Date.now()) }]);
    setSelected(item.date);
    setEditor(null);
  };
  const remove = (id) => { setTasks(tasks.filter((t) => t.id !== id)); setEditor(null); };
  const toggle = (id) => setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
        {/* Schedule | Note switch */}
        <View style={st.seg}>
          <View style={[st.segBtn, st.segOn]}><Text style={st.segOnText}>Schedule</Text></View>
          <Pressable style={st.segBtn} onPress={() => onNavigate("notes")}><Text style={st.segText}>Note</Text></Pressable>
        </View>

        {/* Calendar */}
        <View style={st.cal}>
          <View style={st.calHead}>
            <Pressable onPress={() => shift(-1)} hitSlop={8} accessibilityLabel="Previous month" style={st.arrow}><Text style={st.arrowText}>‹</Text></Pressable>
            <Text style={st.month}>{MONTHS[view.m].toUpperCase()} {view.y}</Text>
            <Pressable onPress={() => shift(1)} hitSlop={8} accessibilityLabel="Next month" style={st.arrow}><Text style={st.arrowText}>›</Text></Pressable>
          </View>
          <View style={st.weekRow}>
            {WEEK.map((w, i) => (
              <Text key={w} style={[st.week, i === 0 && { color: colors.highlight }]}>{w}</Text>
            ))}
          </View>
          <View style={st.gridWrap}>
            {grid.map((d) => {
              const key = ymd(d);
              const inMonth = d.getMonth() === view.m;
              const on = key === selected;
              return (
                <Pressable key={key} onPress={() => pickDay(d)} style={st.cell} accessibilityRole="button" accessibilityLabel={longDate(key)}>
                  <View style={[st.day, key === today && !on && st.dayToday, on && st.dayOn]}>
                    <Text style={[st.dayText, d.getDay() === 0 && { color: colors.highlight }, !inMonth && st.dim, on && { color: DARK, fontWeight: "800" }]}>{d.getDate()}</Text>
                    {!!counts[key] && <View style={[st.dot, on && { backgroundColor: DARK }]} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Selected day */}
        <View style={st.listHead}>
          <Text style={st.listTitle} numberOfLines={1}>{longDate(selected)}'s Schedule</Text>
          <Text style={st.count}>{items.length} {items.length === 1 ? "item" : "items"}</Text>
        </View>

        {items.length === 0 ? (
          <Text style={st.empty}>Nothing scheduled for this day. Tap + to add something.</Text>
        ) : (
          <View>
            <View style={st.line} />
            {items.map((t) => (
              <View key={t.id} style={st.row}>
                <View style={st.bubble}><Text style={st.bubbleText}>{fromYmd(t.date).getDate()}</Text></View>
                <Pressable onPress={() => setEditor({ ...t })} style={[st.card, t.done && { opacity: 0.6 }]} accessibilityRole="button" accessibilityLabel={`Edit ${t.title}`}>
                  <View style={st.cardTop}>
                    <Text style={[st.cardTitle, t.done && st.struck]} numberOfLines={2}>{t.title}</Text>
                    <Pressable
                      onPress={() => toggle(t.id)}
                      hitSlop={10}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: t.done }}
                      accessibilityLabel={`Mark ${t.title} as done`}
                      style={[st.box, t.done && st.boxOn]}
                    >
                      {t.done && <Text style={st.check}>✓</Text>}
                    </Pressable>
                  </View>
                  <Info label="Time" value={t.start ? (t.end ? `${fmtTime(t.start)} - ${fmtTime(t.end)}` : fmtTime(t.start)) : "All day"} />
                  {!!t.place && <Info label="Place" value={t.place} />}
                  {!!t.notes && <Info label="Notes" value={t.notes} />}
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Pressable onPress={() => setEditor(blank(selected))} accessibilityRole="button" accessibilityLabel="Add schedule" style={({ pressed }) => [st.fab, pressed && { transform: [{ scale: 0.95 }] }]}>
        <Text style={st.fabText}>+</Text>
      </Pressable>

      {editor && <EditorSheet key={editor.id || "new"} draft={editor} onCancel={() => setEditor(null)} onSave={save} onDelete={remove} />}
    </View>
  );
}

function Info({ label, value }) {
  return (
    <View style={st.info}>
      <Text style={st.infoLabel}>{label}</Text>
      <Text style={st.infoValue}>{value}</Text>
    </View>
  );
}

// Bottom sheet used for both "New Schedule" and "Edit Schedule"
function EditorSheet({ draft, onCancel, onSave, onDelete }) {
  const [d, setD] = useState(draft);
  const [picking, setPicking] = useState(null); // "start" | "end" | null
  const [err, setErr] = useState({});
  const isEdit = !!draft.id;
  const set = (k) => (v) => setD((p) => ({ ...p, [k]: v }));
  const setTime = (k, v) =>
    setD((p) => {
      const n = { ...p, [k]: v };
      if (k === "start" && n.end && n.end <= v) n.end = addHour(v); // keep end after start
      return n;
    });

  const confirmDelete = () => {
    const msg = `"${draft.title}" will be removed. This can't be undone.`;
    // Alert.alert does nothing in the browser, so the web uses its own confirm box
    if (Platform.OS === "web") {
      if (window.confirm(`Delete this schedule?\n${msg}`)) onDelete(draft.id);
      return;
    }
    Alert.alert("Delete this schedule?", msg, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => onDelete(draft.id) },
    ]);
  };

  const submit = () => {
    const e = {};
    if (!d.title.trim()) e.title = "Enter a title";
    if (d.start && d.end && d.end <= d.start) e.time = "End time must be after the start time";
    setErr(e);
    if (!Object.keys(e).length) onSave(d);
  };

  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={onCancel}>
      <KeyboardAvoidingView style={st.overlay} behavior="padding">
        <Pressable style={{ flex: 1 }} onPress={onCancel} />
        <View style={st.sheet}>
          <View style={st.handle} />
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={st.sheetTitle}>{isEdit ? "Edit Schedule" : "New Schedule"}</Text>
            <Text style={st.sheetSub}>For {longDate(d.date)}</Text>

            <Field label="Title" placeholder="e.g. Study group meeting" value={d.title} onChangeText={set("title")} error={err.title} />

            <View style={st.timeRow}>
              <TimeField label="Start time" value={d.start} active={picking === "start"} onPress={() => setPicking(picking === "start" ? null : "start")} />
              <View style={{ width: spacing.md }} />
              <TimeField label="End time" value={d.end} active={picking === "end"} onPress={() => setPicking(picking === "end" ? null : "end")} />
            </View>
            {picking && <TimePicker value={d[picking]} onChange={(v) => setTime(picking, v)} />}
            {!!err.time && <Text style={st.err}>{err.time}</Text>}

            <Field label="Place" placeholder="e.g. Library, Room 204" value={d.place} onChangeText={set("place")} />
            <Field
              label="Notes"
              placeholder="Write any extra details..."
              value={d.notes}
              onChangeText={set("notes")}
              multiline
              style={{ flex: 1, minHeight: 70, paddingVertical: 13, fontSize: 15, color: colors.text, textAlignVertical: "top", outlineWidth: 0 }}
            />

            {isEdit && (
              <Pressable onPress={confirmDelete} style={st.delete} accessibilityRole="button">
                <Text style={st.deleteText}>Delete schedule</Text>
              </Pressable>
            )}

            <View style={st.btnRow}>
              <Pressable onPress={onCancel} style={[st.btn, { backgroundColor: colors.border }]}><Text style={st.btnText}>Cancel</Text></Pressable>
              <View style={{ width: spacing.md }} />
              <Pressable onPress={submit} style={[st.btn, { backgroundColor: colors.primary }]}><Text style={st.btnText}>Save</Text></Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function TimeField({ label, value, active, onPress }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={st.label}>{label}</Text>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}: ${value ? fmtTime(value) : "not set"}`} style={[st.timeBox, active && st.timeBoxOn]}>
        <Text style={value ? st.timeText : st.timePlaceholder}>{value ? fmtTime(value) : "Set time"}</Text>
        <Ionicons name="time-outline" size={18} color={colors.subtext} />
      </Pressable>
    </View>
  );
}

// Inline hour / minute / AM-PM chooser (no extra package needed)
function TimePicker({ value, onChange }) {
  const [h24, m] = (value || "09:00").split(":").map(Number);
  const pm = h24 >= 12;
  const h12 = h24 % 12 || 12;
  const emit = (hh, mm, isPm) => onChange(`${pad((hh % 12) + (isPm ? 12 : 0))}:${pad(mm)}`);
  const Chip = ({ text, on, onPress }) => (
    <Pressable onPress={onPress} style={[st.chip, on && st.chipOn]}>
      <Text style={[st.chipText, on && { color: DARK }]}>{text}</Text>
    </Pressable>
  );
  return (
    <View style={st.picker}>
      <Text style={st.pickLabel}>Hour</Text>
      <View style={st.chips}>
        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => <Chip key={h} text={String(h)} on={h === h12} onPress={() => emit(h, m, pm)} />)}
      </View>
      <Text style={st.pickLabel}>Minute</Text>
      <View style={st.chips}>
        {Array.from({ length: 12 }, (_, i) => i * 5).map((x) => <Chip key={x} text={pad(x)} on={x === m} onPress={() => emit(h12, x, pm)} />)}
      </View>
      <View style={[st.chips, { marginTop: spacing.sm }]}>
        <Chip text="AM" on={!pm} onPress={() => emit(h12, m, false)} />
        <Chip text="PM" on={pm} onPress={() => emit(h12, m, true)} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  body: { padding: spacing.lg, paddingBottom: 110 },
  // segmented switch
  seg: { flexDirection: "row", alignSelf: "center", width: "70%", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 4, marginBottom: spacing.lg },
  segBtn: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: radius.sm },
  segOn: { backgroundColor: colors.highlight },
  segOnText: { color: DARK, fontWeight: "800" },
  segText: { color: colors.subtext, fontWeight: "700" },
  // calendar
  cal: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, ...shadow },
  calHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.sm },
  arrow: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  arrowText: { color: colors.text, fontSize: 22, marginTop: -3 },
  month: { color: colors.highlight, fontWeight: "800", fontSize: 16, letterSpacing: 1 },
  weekRow: { flexDirection: "row", marginBottom: 4 },
  week: { width: "14.2857%", textAlign: "center", color: colors.subtext, fontSize: 11, fontWeight: "700" },
  gridWrap: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "14.2857%", height: 42, alignItems: "center", justifyContent: "center" },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  dayToday: { borderWidth: 1.5, borderColor: colors.highlight },
  dayOn: { backgroundColor: colors.highlight },
  dayText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  dim: { opacity: 0.35 },
  dot: { position: "absolute", bottom: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.highlight },
  // day list
  listHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.lg, marginBottom: spacing.md },
  listTitle: { flex: 1, color: colors.text, fontWeight: "800", fontSize: 16 },
  count: { color: colors.subtext, fontSize: 12, marginLeft: spacing.sm },
  empty: { color: colors.subtext, fontStyle: "italic", textAlign: "center", marginTop: spacing.md },
  line: { position: "absolute", left: 13, top: 14, bottom: 14, width: 2, backgroundColor: colors.highlight, opacity: 0.55 },
  row: { flexDirection: "row", alignItems: "flex-start", marginBottom: spacing.md },
  bubble: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.background, borderWidth: 2, borderColor: colors.highlight, alignItems: "center", justifyContent: "center", marginTop: 12 },
  bubbleText: { color: colors.highlight, fontSize: 10, fontWeight: "800" },
  card: { flex: 1, marginLeft: spacing.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md },
  cardTop: { flexDirection: "row", alignItems: "flex-start", marginBottom: 6 },
  cardTitle: { flex: 1, color: colors.text, fontSize: 16, fontWeight: "800" },
  struck: { textDecorationLine: "line-through", color: colors.subtext },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: colors.subtext, alignItems: "center", justifyContent: "center", marginLeft: spacing.md },
  boxOn: { backgroundColor: colors.highlight, borderColor: colors.highlight },
  check: { color: DARK, fontWeight: "800", fontSize: 13 },
  info: { flexDirection: "row", marginTop: 3 },
  infoLabel: { width: 46, color: colors.subtext, fontSize: 12 },
  infoValue: { flex: 1, color: colors.text, fontSize: 12 },
  fab: { position: "absolute", right: spacing.lg, bottom: spacing.md, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.highlight, alignItems: "center", justifyContent: "center", ...shadow, borderWidth: 0 },
  fabText: { color: DARK, fontSize: 32, fontWeight: "700", marginTop: -3 },
  // bottom sheet
  overlay: { flex: 1, backgroundColor: "rgba(25,5,8,0.65)" },
  sheet: { width: "100%", maxWidth: 520, maxHeight: "90%", alignSelf: "center", backgroundColor: "#2A0A0D", borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
  sheetTitle: { color: colors.highlight, fontSize: 20, fontWeight: "800" },
  sheetSub: { color: colors.subtext, fontSize: 13, marginTop: 2 },
  label: { fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 6 },
  timeRow: { flexDirection: "row", marginTop: spacing.md },
  timeBox: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: 13 },
  timeBoxOn: { borderColor: colors.primary, backgroundColor: "rgba(255,255,255,0.14)" },
  timeText: { color: colors.text, fontSize: 15 },
  timePlaceholder: { color: "#A98A78", fontSize: 15 },
  picker: { backgroundColor: "rgba(255,255,255,0.05)", borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginTop: spacing.sm },
  pickLabel: { color: colors.subtext, fontSize: 12, fontWeight: "700", marginBottom: 6, marginTop: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap" },
  chip: { minWidth: 36, paddingVertical: 7, paddingHorizontal: 8, alignItems: "center", borderRadius: 10, borderWidth: 1, borderColor: colors.border, marginRight: 6, marginBottom: 6 },
  chipOn: { backgroundColor: colors.highlight, borderColor: colors.highlight },
  chipText: { color: colors.text, fontWeight: "700", fontSize: 13 },
  err: { color: colors.error, fontSize: 12, marginTop: 6 },
  delete: { marginTop: spacing.lg, backgroundColor: colors.dangerSoft, borderRadius: radius.sm, paddingVertical: 13, alignItems: "center" },
  deleteText: { color: colors.danger, fontWeight: "700" },
  btnRow: { flexDirection: "row", marginTop: spacing.lg },
  btn: { flex: 1, borderRadius: radius.sm, paddingVertical: 14, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});