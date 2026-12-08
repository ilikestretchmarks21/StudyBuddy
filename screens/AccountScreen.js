// AccountScreen.js - a short account menu; Student background and Edit name open as their own views
import React, { useState } from "react";
import { ScrollView, View, Text, Pressable, Modal, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { ScreenHeader, Field, Button, Avatar, KeyboardView } from "../components";
import { colors, spacing, radius, shadow } from "../theme";
import { DateField } from "../DatePicker";
import { formatStudentId, isStudentId, formatPhone, isPhone } from "../formats";

// Web only: shrink the picked image to a small square so it fits in browser storage
const shrink = (uri) =>
  new Promise((resolve) => {
    if (typeof document === "undefined") return resolve(uri);
    const img = new window.Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => resolve(uri);
    img.src = uri;
  });

const FIELDS = ["school", "course", "year", "section", "studentId", "phone", "birthday", "address"];
const MORE = ["section", "studentId", "phone", "birthday", "address"]; // optional details
const YEARS = ["1st", "2nd", "3rd", "4th", "5th+"];

// One tappable row in the menu
function Row({ icon, label, sub, onPress, danger, last, children }) {
  const tint = danger ? colors.danger : colors.highlight;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, !last && styles.rowLine, pressed && { opacity: 0.7 }]}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color={tint} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, danger && { color: colors.danger }]}>{label}</Text>
        {!!sub && <Text style={styles.rowSub} numberOfLines={1}>{sub}</Text>}
        {children}
      </View>
      {!danger && <Ionicons name="chevron-forward" size={20} color={colors.subtext} />}
    </Pressable>
  );
}

export default function AccountScreen({ onNavigate, user, setUser, email, notes, tasks, profile, setProfile, onLogout }) {
  const [view, setView] = useState("menu"); // "menu" | "background" | "name"
  const [name, setName] = useState(user);
  const [confirm, setConfirm] = useState(false);
  const [bg, setBg] = useState(profile);
  const [more, setMore] = useState(MORE.some((k) => (profile[k] || "").trim()));
  const [flash, setFlash] = useState(false); // "✓ Saved" on the menu after saving
  const [errors, setErrors] = useState({});
  const done = tasks.filter((t) => t.done).length;
  const upd = (k) => (v) => {
    setBg({ ...bg, [k]: v });
    setErrors({ ...errors, [k]: "" });
  };
  const pctFilled = Math.round((FIELDS.filter((k) => (profile[k] || "").trim()).length / FIELDS.length) * 100);

  const back = () => (view === "menu" ? onNavigate("Dashboard") : setView("menu"));
  const showSaved = () => {
    setFlash(true);
    setTimeout(() => setFlash(false), 1800);
  };

  const openBackground = () => {
    setBg(profile);
    setErrors({});
    setMore(MORE.some((k) => (profile[k] || "").trim()));
    setView("background");
  };
  const openName = () => {
    setName(user);
    setView("name");
  };

  const saveName = () => {
    const n = name.trim();
    if (!n) return;
    setUser(n);
    setView("menu");
    showSaved();
  };
  const saveBg = () => {
    // Both are optional, but if filled in they must be complete
    const e = {};
    const id = (bg.studentId || "").trim();
    const phone = (bg.phone || "").trim();
    if (id && !isStudentId(id)) e.studentId = "Use this format: 24-A-123045";
    if (phone && !isPhone(phone)) e.phone = "Contact number must be 11 digits";
    setErrors(e);
    if (Object.keys(e).length) return setMore(true);
    setProfile({ ...profile, ...Object.fromEntries(Object.entries(bg).filter(([k]) => k !== "photo").map(([k, v]) => [k, (v || "").trim()])) });
    setView("menu");
    showSaved();
  };

  const pickPhoto = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.4, base64: true });
      if (r.canceled) return;
      const a = r.assets[0];
      const photo = await shrink(a.base64 ? `data:${a.mimeType || "image/jpeg"};base64,${a.base64}` : a.uri);
      setProfile({ ...profile, photo });
    } catch (e) {}
  };
  const removePhoto = () => setProfile({ ...profile, photo: "" });

  const title = view === "menu" ? "My Account" : view === "background" ? "Student background" : "Edit name";

  return (
    <KeyboardView>
      <ScreenHeader title={title} onBack={back} hideProfile />

      {view === "menu" && (
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.profile}>
            <Pressable onPress={pickPhoto} accessibilityRole="button" accessibilityLabel="Change profile picture" style={styles.avatar}>
              <Avatar photo={profile.photo} name={user} size={80} />
              <View style={styles.cam}><Ionicons name="camera" size={14} color={colors.highlight} /></View>
            </Pressable>
            <View style={{ flexDirection: "row", marginTop: spacing.sm }}>
              <Pressable onPress={pickPhoto}><Text style={styles.photoLink}>{profile.photo ? "Change photo" : "Add photo"}</Text></Pressable>
              {!!profile.photo && (
                <Pressable onPress={removePhoto}><Text style={[styles.photoLink, { color: colors.danger, marginLeft: spacing.md }]}>Remove</Text></Pressable>
              )}
            </View>
            <Text style={styles.name} numberOfLines={1}>{user}</Text>
            {!!email && <Text style={styles.email}>{email}</Text>}
            {!!profile.course && (
              <Text style={styles.course}>{profile.course}{profile.year ? ` · ${profile.year} year` : ""}</Text>
            )}
          </View>

          <View style={styles.stats}>
            {[["Notes", notes.length], ["Tasks done", done], ["Total tasks", tasks.length]].map(([label, n]) => (
              <View key={label} style={styles.stat}>
                <Text style={styles.statNum}>{n}</Text>
                <Text style={styles.statLabel}>{label}</Text>
              </View>
            ))}
          </View>

          {flash && <Text style={styles.saved}>✓ Saved</Text>}

          <View style={styles.menu}>
            <Row icon="school-outline" label="Student background" sub={`Profile ${pctFilled}% complete`} onPress={openBackground}>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${pctFilled}%` }]} />
              </View>
            </Row>
            <Row icon="person-outline" label="Edit name" sub={user} onPress={openName} last />
          </View>

          <View style={[styles.menu, { marginTop: spacing.lg }]}>
            <Row icon="log-out-outline" label="Log out" onPress={() => setConfirm(true)} danger last />
          </View>
        </ScrollView>
      )}

      {view === "name" && (
        <>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
              <Field label="Display name" value={name} onChangeText={setName} placeholder="Your name" />
            </View>
          </ScrollView>
          <View style={styles.footer}>
            <Button title="Save" onPress={saveName} />
          </View>
        </>
      )}

      {view === "background" && (
        <>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
              <Field label="School / University" value={bg.school} onChangeText={upd("school")} placeholder="e.g. Your university" />
              <Field label="Course / Program" value={bg.course} onChangeText={upd("course")} placeholder="e.g. BS Computer Science" />
              <Text style={styles.chipLabel}>Year level</Text>
              <View style={styles.chips}>
                {YEARS.map((y) => (
                  <Pressable key={y} onPress={() => setBg({ ...bg, year: y })} style={[styles.chip, bg.year === y && styles.chipOn]}>
                    <Text style={[styles.chipText, bg.year === y && { color: "#fff" }]}>{y}</Text>
                  </Pressable>
                ))}
              </View>

              <Pressable onPress={() => setMore(!more)} style={styles.moreRow}>
                <Text style={styles.moreText}>More details (optional)</Text>
                <Ionicons name={more ? "chevron-up" : "chevron-down"} size={20} color={colors.highlight} />
              </Pressable>

              {more && (
                <>
                  <Field label="Section / Block" value={bg.section} onChangeText={upd("section")} placeholder="e.g. Section A" />
                  <Field
                    label="Student ID"
                    value={bg.studentId}
                    onChangeText={(v) => upd("studentId")(formatStudentId(v))}
                    placeholder="e.g. 24-A-123045"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    hint="Dashes are added for you"
                    error={errors.studentId}
                  />
                  <Field
                    label="Contact number"
                    value={bg.phone}
                    onChangeText={(v) => upd("phone")(formatPhone(v))}
                    placeholder="e.g. 09123456789"
                    keyboardType="number-pad"
                    hint={`${(bg.phone || "").length}/11 digits`}
                    error={errors.phone}
                  />
                  <DateField label="Birthday" value={bg.birthday} onChange={upd("birthday")} placeholder="Select your birthday" />
                  <Field
                    label="Address"
                    value={bg.address}
                    onChangeText={upd("address")}
                    placeholder="Street, barangay, city"
                    multiline
                    style={{ flex: 1, minHeight: 70, paddingVertical: 13, fontSize: 15, color: colors.text, textAlignVertical: "top", outlineWidth: 0 }}
                  />
                </>
              )}
            </View>
          </ScrollView>
          {/* Save stays pinned at the bottom so you never have to scroll for it */}
          <View style={styles.footer}>
            <Button title="Save background" onPress={saveBg} />
          </View>
        </>
      )}

      <Modal visible={confirm} transparent animationType="fade" onRequestClose={() => setConfirm(false)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Log out?</Text>
            <Text style={styles.dialogText}>You'll need to log in again to use StudyBuddy.</Text>
            <View style={styles.dialogRow}>
              <Pressable style={[styles.dBtn, { backgroundColor: colors.border }]} onPress={() => setConfirm(false)}>
                <Text style={styles.dText}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.dBtn, { backgroundColor: colors.danger }]} onPress={onLogout}>
                <Text style={styles.dText}>Log out</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardView>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  profile: { alignItems: "center", marginBottom: spacing.lg },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", borderWidth: 4, borderColor: colors.highlight },
  cam: { position: "absolute", right: -4, bottom: -4, width: 28, height: 28, borderRadius: 14, backgroundColor: "#2A0A0D", borderWidth: 2, borderColor: colors.highlight, alignItems: "center", justifyContent: "center" },
  photoLink: { color: colors.highlight, fontWeight: "700", fontSize: 13 },
  name: { marginTop: spacing.md, fontSize: 22, fontWeight: "800", color: colors.text },
  email: { marginTop: 2, color: colors.subtext },
  course: { marginTop: 4, color: colors.highlight, fontWeight: "700" },
  stats: { flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.lg },
  stat: { width: "31%", backgroundColor: colors.card, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: "center", ...shadow },
  statNum: { fontSize: 24, fontWeight: "800", color: colors.highlight },
  statLabel: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  menu: { backgroundColor: colors.card, borderRadius: radius.lg, overflow: "hidden", ...shadow },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 14, paddingHorizontal: spacing.md },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center", marginRight: spacing.md },
  rowLabel: { fontSize: 16, fontWeight: "700", color: colors.text },
  rowSub: { fontSize: 13, color: colors.subtext, marginTop: 2 },
  track: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: "hidden", marginTop: 8, marginRight: spacing.sm },
  fill: { height: 6, backgroundColor: colors.highlight, borderRadius: 3 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, ...shadow },
  chipLabel: { fontSize: 13, fontWeight: "600", color: colors.text, marginTop: spacing.md, marginBottom: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap" },
  chip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, marginRight: 8, marginBottom: 6, backgroundColor: "rgba(255,255,255,0.07)" },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontWeight: "600", fontSize: 13 },
  moreRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.lg, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  moreText: { color: colors.highlight, fontWeight: "700", fontSize: 15 },
  saved: { textAlign: "center", color: colors.highlight, fontWeight: "700", marginBottom: spacing.md },
  overlay: { flex: 1, backgroundColor: "rgba(25,5,8,0.7)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  dialog: { width: "100%", maxWidth: 360, backgroundColor: "#2A0A0D", borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.lg },
  dialogTitle: { fontSize: 20, fontWeight: "800", color: colors.text },
  dialogText: { color: colors.subtext, marginTop: 6, marginBottom: spacing.lg },
  dialogRow: { flexDirection: "row", justifyContent: "space-between" },
  dBtn: { width: "48%", borderRadius: radius.sm, paddingVertical: 13, alignItems: "center" },
  dText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});