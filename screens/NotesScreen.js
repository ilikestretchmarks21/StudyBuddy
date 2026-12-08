// NotesScreen.js - notepad-style notes: searchable list + full-screen editor
// Props (same as before): onNavigate, notes, setNotes
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View, Text, TextInput, Pressable, FlatList, StyleSheet, Modal,
  KeyboardAvoidingView, Alert, BackHandler, Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius } from "../theme";

const CATEGORIES = ["Uncategorized", "Lectures", "Homework", "Exams", "Ideas"];
const BG = "transparent"; // lets the app's maroon gradient show through
const TEXT = "#FFFFFF";
const SUB = "#FFFFFF";
const HINT = "rgba(255,255,255,0.5)"; // faded white for empty boxes
const ACCENT = colors.highlight;
const ON_ACCENT = "#3A0F12"; // dark text on the accent color (same as the Dashboard badge)
const LINE = "rgba(255,255,255,0.14)";
const SOFT = "rgba(255,255,255,0.12)";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n) => String(n).padStart(2, "0");

// Old notes look like { id, text }. Convert on read so nothing is lost.
const norm = (n) => {
  const idNum = Number(n.id);
  return {
    ...n,
    title: n.title || "",
    body: n.body ?? n.text ?? n.content ?? "",
    category: n.category || "Uncategorized",
    updatedAt: n.updatedAt || (idNum > 1e12 ? idNum : 0),
  };
};

// Title/preview for the list: no title -> use the first line of the body
const labels = (n) => {
  if (n.title) return { title: n.title, preview: n.body };
  const lines = n.body.split("\n").filter((l) => l.trim());
  return { title: lines[0] || "Untitled", preview: lines.slice(1).join(" ") };
};

function listDate(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    const h = d.getHours();
    return `${h % 12 || 12}:${pad(d.getMinutes())} ${h < 12 ? "AM" : "PM"}`;
  }
  const base = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  return d.getFullYear() === now.getFullYear() ? base : `${base}, ${d.getFullYear()}`;
}
const fullDate = (ts) => {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Bottom-sheet option picker (used for category + list filter)
function Picker({ visible, options, value, onPick, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View style={styles.sheet}>
          {options.map((o) => (
            <Pressable key={o} style={styles.sheetRow} onPress={() => { onPick(o); onClose(); }}>
              <Text style={[styles.sheetText, o === value && styles.sheetActive]}>{o}</Text>
              {o === value && <Text style={styles.sheetActive}>✓</Text>}
            </Pressable>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

function Editor({ note, onSave, onDelete, onQuiz }) {
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [category, setCategory] = useState(note.category);
  const [catOpen, setCatOpen] = useState(false);
  const undoStack = useRef([]);
  const redoStack = useRef([]);
  const lastPush = useRef(0);

  const save = () => onSave({ ...note, title, body, category });

  // Android back button: save and return to the list (instead of leaving the screen)
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      save();
      return true;
    });
    return () => sub.remove();
  }, [title, body, category]);

  // Group fast typing into one undo step (a new step starts after a 0.8s pause)
  const record = () => {
    const now = Date.now();
    if (now - lastPush.current > 800) {
      undoStack.current.push({ title, body });
      if (undoStack.current.length > 50) undoStack.current.shift();
    }
    lastPush.current = now;
    redoStack.current = [];
  };
  const onTitle = (t) => { record(); setTitle(t); };
  const onBody = (t) => { record(); setBody(t); };
  const undo = () => {
    const prev = undoStack.current.pop();
    if (!prev) return;
    redoStack.current.push({ title, body });
    setTitle(prev.title); setBody(prev.body); lastPush.current = 0;
  };
  const redo = () => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push({ title, body });
    setTitle(next.title); setBody(next.body); lastPush.current = 0;
  };
  const addCheck = () => { record(); setBody((b) => (b && !b.endsWith("\n") ? b + "\n" : b) + "☐ "); };
  const confirmDelete = () => {
    // Alert.alert does nothing in the browser, so the web uses its own confirm box
    if (Platform.OS === "web") {
      if (window.confirm("Delete this note? This can't be undone.")) onDelete(note.id);
      return;
    }
    Alert.alert("Delete this note?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => onDelete(note.id) },
    ]);
  };

  const quizMe = () => {
    if (body.trim().length < 50) {
      const msg = "Write a bit more first (at least 50 characters) so there is enough to quiz you on.";
      return Platform.OS === "web" ? window.alert(msg) : Alert.alert("Note is too short", msg);
    }
    save();
    onQuiz({ title: title.trim() || "My note", text: `${title}\n${body}` });
  };

  const canUndo = undoStack.current.length > 0;
  const canRedo = redoStack.current.length > 0;

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <View style={styles.editorBar}>
        <Pressable onPress={save} hitSlop={12} accessibilityLabel="Back"><Text style={styles.barIcon}>‹</Text></Pressable>
        <View style={styles.barRight}>
          <Pressable onPress={undo} disabled={!canUndo} hitSlop={10}><Text style={[styles.barIcon, !canUndo && styles.dim]}>↶</Text></Pressable>
          <Pressable onPress={redo} disabled={!canRedo} hitSlop={10}><Text style={[styles.barIcon, !canRedo && styles.dim]}>↷</Text></Pressable>
          <Pressable onPress={save} hitSlop={10} accessibilityLabel="Save note"><Text style={[styles.barIcon, { color: ACCENT }]}>✓</Text></Pressable>
        </View>
      </View>

      <TextInput
        style={styles.titleInput}
        placeholder="Title"
        placeholderTextColor={HINT}
        value={title}
        onChangeText={onTitle}
        multiline
      />
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{fullDate(note.updatedAt || Date.now())}  |  {body.length} characters  |  </Text>
        <Pressable onPress={() => setCatOpen(true)} hitSlop={8}>
          <Text style={[styles.meta, styles.metaCat]}>{category} ⌄</Text>
        </Pressable>
      </View>

      <TextInput
        style={styles.bodyInput}
        placeholder="Start typing..."
        placeholderTextColor={HINT}
        value={body}
        onChangeText={onBody}
        multiline
        textAlignVertical="top"
        autoFocus={!note.title && !note.body}
      />

      <View style={styles.toolbar}>
        <Pressable onPress={addCheck} style={styles.toolBtn}>
          <Ionicons name="checkbox-outline" size={18} color={SUB} />
          <Text style={styles.toolText} numberOfLines={1}>Checklist</Text>
        </Pressable>
        <Pressable onPress={quizMe} style={styles.toolBtn}>
          <Ionicons name="bulb-outline" size={18} color={SUB} />
          <Text style={styles.toolText} numberOfLines={1}>Quiz me</Text>
        </Pressable>
        <Pressable onPress={confirmDelete} style={styles.toolBtn}>
          <Ionicons name="trash-outline" size={18} color={SUB} />
          <Text style={styles.toolText} numberOfLines={1}>Delete</Text>
        </Pressable>
      </View>

      <Picker visible={catOpen} options={CATEGORIES} value={category} onPick={setCategory} onClose={() => setCatOpen(false)} />
    </KeyboardAvoidingView>
  );
}

export default function NotesScreen({ onNavigate, notes = [], setNotes, onQuiz }) {
  const [editing, setEditing] = useState(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [filterOpen, setFilterOpen] = useState(false);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .map(norm)
      .filter((n) => filter === "All" || n.category === filter)
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, query, filter]);

  const create = () =>
    setEditing({
      id: String(Date.now()), title: "", body: "",
      category: filter === "All" ? "Uncategorized" : filter, updatedAt: 0,
    });

  const save = (note) => {
    const { text, content, ...clean } = note; // drop old field names
    const empty = !clean.title.trim() && !clean.body.trim();
    setNotes((prev) => {
      const rest = prev.filter((n) => n.id !== clean.id);
      return empty ? rest : [{ ...clean, updatedAt: Date.now() }, ...rest];
    });
    setEditing(null);
  };
  const remove = (id) => { setNotes((prev) => prev.filter((n) => n.id !== id)); setEditing(null); };

  if (editing) return <Editor note={editing} onSave={save} onDelete={remove} onQuiz={onQuiz} />;

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        {searching ? (
          <View style={styles.searchBox}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search notes"
              placeholderTextColor={HINT}
              value={query}
              onChangeText={setQuery}
              autoFocus
            />
            <Pressable onPress={() => { setQuery(""); setSearching(false); }} hitSlop={10}>
              <Text style={styles.barIcon}>✕</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Pressable onPress={() => setFilterOpen(true)} style={{ flex: 1 }}>
              <Text style={styles.listTitle}>{filter} ▸</Text>
              <Text style={styles.count}>{list.length} {list.length === 1 ? "note" : "notes"}</Text>
            </Pressable>
            <Pressable onPress={() => setSearching(true)} hitSlop={12} accessibilityLabel="Search notes">
              <Ionicons name="search-outline" size={22} color={TEXT} style={{ paddingHorizontal: 6 }} />
            </Pressable>
          </>
        )}
      </View>

      <FlatList
        data={list}
        keyExtractor={(n) => String(n.id)}
        contentContainerStyle={{ paddingBottom: 110 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={styles.empty}>{query ? "No notes match your search." : "No notes yet. Tap + to write your first one."}</Text>
        }
        renderItem={({ item }) => {
          const { title, preview } = labels(item);
          const date = listDate(item.updatedAt);
          return (
            <Pressable style={({ pressed }) => [styles.row, pressed && { backgroundColor: SOFT }]} onPress={() => setEditing(item)}>
              <Text style={styles.rowTitle} numberOfLines={1}>{title}</Text>
              {!!preview && <Text style={styles.rowBody} numberOfLines={1}>{preview.replace(/\s+/g, " ")}</Text>}
              {!!date && <View style={styles.chip}><Text style={styles.chipText}>{date}</Text></View>}
            </Pressable>
          );
        }}
      />

      <Pressable onPress={create} style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]} accessibilityLabel="New note">
        <Text style={styles.fabPlus}>+</Text>
      </Pressable>

      <Picker visible={filterOpen} options={["All", ...CATEGORIES]} value={filter} onPick={setFilter} onClose={() => setFilterOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  listTitle: { fontSize: 28, fontWeight: "800", color: TEXT },
  count: { fontSize: 15, color: SUB, marginTop: 2 },
  barIcon: { fontSize: 26, color: TEXT, paddingHorizontal: 6 },
  dim: { opacity: 0.3 },
  searchBox: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", backgroundColor: SOFT, borderRadius: 24, paddingHorizontal: spacing.md },
  searchInput: { flex: 1, minWidth: 0, fontSize: 16, paddingVertical: 10, color: TEXT },
  row: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: LINE },
  rowTitle: { fontSize: 20, fontWeight: "700", color: TEXT },
  rowBody: { fontSize: 15, color: SUB, marginTop: 4 },
  chip: { alignSelf: "flex-start", backgroundColor: SOFT, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginTop: 8 },
  chipText: { fontSize: 13, color: SUB },
  empty: { textAlign: "center", color: SUB, marginTop: 60, paddingHorizontal: spacing.lg, fontSize: 15 },
  fab: { position: "absolute", right: 24, bottom: 28, width: 68, height: 68, borderRadius: 34, backgroundColor: ACCENT, alignItems: "center", justifyContent: "center", elevation: 6, shadowColor: ACCENT, shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  fabPlus: { fontSize: 38, color: ON_ACCENT, marginTop: -3 },
  editorBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  barRight: { flexDirection: "row", alignItems: "center", gap: 14 },
  titleInput: { fontSize: 32, fontWeight: "800", color: TEXT, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  metaRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", paddingHorizontal: spacing.lg, marginTop: 4 },
  meta: { fontSize: 15, color: SUB },
  metaCat: { color: TEXT, fontWeight: "600" },
  bodyInput: { flex: 1, fontSize: 18, lineHeight: 26, color: TEXT, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  toolbar: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: LINE, backgroundColor: BG },
  toolBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 14, paddingHorizontal: 4 },
  toolText: { flexShrink: 1, fontSize: 14, color: SUB, fontWeight: "600" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#2A0A0D", borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingVertical: spacing.sm },
  sheetRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingVertical: 16 },
  sheetText: { fontSize: 17, color: TEXT },
  sheetActive: { color: ACCENT, fontWeight: "800", fontSize: 17 },
});