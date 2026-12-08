import React, { useState, useEffect } from "react";
import { View, StyleSheet, BackHandler, Alert, Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import LoginScreen from "./screens/LoginScreen";
import SignUpScreen from "./screens/SignUpScreen";
import DashboardScreen from "./screens/DashboardScreen";
import AccountScreen from "./screens/AccountScreen";
import AskScreen from "./screens/AskScreen";
import NotesScreen from "./screens/NotesScreen";
import QuizScreen from "./screens/QuizScreen";
import ScheduleScreen from "./screens/ScheduleScreen";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "./theme";
import { TabBar, Orb, UserContext, Reveal, LoginTransition } from "./components";
import FocusScreen from "./screens/FocusScreen";
import Splash from "./Splash";
import ResetPassword, { recovery } from "./ResetPassword";
import NamePrompt from "./NamePrompt";
import { normalizeTask } from "./dates";
import { supabase } from "./supabase";

const EMPTY_PROFILE = { school: "", course: "", year: "", section: "", studentId: "", phone: "", birthday: "", address: "", photo: "" };
const START_NOTES = [{ id: "1", text: "Welcome to StudyBuddy! Add your own notes here." }];
const START_TASKS = []; // new accounts start with an empty schedule
const TOOLS = ["ask", "notes", "quiz", "schedule", "account", "focus"];

const cap = (s) => {
  const n = (s || "").trim() || "Student";
  return n.charAt(0).toUpperCase() + n.slice(1);
};

// Loads the logged-in user's saved data from Supabase (table: user_data)
const load = async () => {
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user?.id;
  if (!uid) return null;
  const { data, error } = await supabase.from("user_data").select("data").eq("user_id", uid).maybeSingle();
  if (error) throw error; // a failed load must not look like an empty account
  return data?.data ?? null;
};

// State-based navigation. Login is handled by Supabase Auth; data is saved in the user_data table.
export default function App() {
  return (
    <SafeAreaProvider>
      <AppInner />
    </SafeAreaProvider>
  );
}

function AppInner() {
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState("Login");
  const [user, setUser] = useState("Student");
  const [asked, setAsked] = useState(true); // has this user already chosen what to be called?
  const [suggest, setSuggest] = useState(""); // name pre-filled in the prompt
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [notes, setNotes] = useState(START_NOTES);
  const [tasks, setTasks] = useState(START_TASKS);
  const [scores, setScores] = useState([]); // finished quizzes, newest first
  const [chat, setChat] = useState([]); // saved Ask AI conversation
  const [focusDone, setFocusDone] = useState(0); // finished focus sessions
  const [quizNote, setQuizNote] = useState(null); // note sent to the Quiz screen
  const [trans, setTrans] = useState(null); // login transition overlay
  const [intro, setIntro] = useState(false); // dashboard entrance animation
  const [splash, setSplash] = useState(true); // startup logo animation overlay
  const [booted, setBooted] = useState(false); // true once the splash starts fading out

  const apply = (d, mail) => {
    setUser(d.user);
    setAsked(d.asked ?? false); // older accounts get asked once
    setEmail(mail);
    setProfile({ ...EMPTY_PROFILE, ...d.profile });
    setNotes(d.notes);
    setTasks((d.tasks || []).map(normalizeTask)); // also upgrades old to-do items
    setScores(d.scores || []);
    setChat(d.chat || []);
    setFocusDone(d.focusDone || 0);
  };

  // On app start: restore the Supabase session, if any
  useEffect(() => {
    (async () => {
      try {
        const { data: s } = await supabase.auth.getSession();
        const mail = s.session?.user?.email;
        const d = mail ? await load() : null;
        if (d) {
          apply(d, mail);
          setScreen("Dashboard");
        }
      } catch (e) {}
      setReady(true);
    })();
  }, []);

  // Save this user's data to Supabase whenever it changes
  useEffect(() => {
    if (!ready || !email) return;
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      const uid = s.session?.user?.id;
      if (!uid) {
        console.log("SAVE SKIPPED: no session");
        return;
      }
      const { error } = await supabase.from("user_data").upsert({
        user_id: uid,
        data: { user, asked, profile, notes, tasks, scores, chat: chat.slice(-50), focusDone },
        updated_at: new Date().toISOString(),
      });
      if (error) console.log("SAVE ERROR:", error.message);
      else console.log("SAVED OK");
    })().catch((e) => console.log("SAVE CRASH:", e.message));
  }, [ready, email, user, asked, profile, notes, tasks, scores, chat, focusDone]);

  const onAuth = async (name, mail, isNew, details = {}) => {
    let saved = null;
    try {
      saved = await load();
    } catch (e) {
      // Stop here, otherwise the empty defaults would be saved over the real data
      try { await supabase.auth.signOut(); } catch (err) {}
      const msg = "We couldn't load your saved data. Check your internet connection, then log in again.";
      if (Platform.OS === "web") window.alert(msg);
      else Alert.alert("Couldn't log in", msg);
      return;
    }
    const d =
      saved && !isNew
        ? saved
        : { user: cap(name), asked: false, profile: { ...EMPTY_PROFILE, ...saved?.profile, ...details }, notes: saved?.notes || START_NOTES, tasks: saved?.tasks || START_TASKS, scores: saved?.scores || [], chat: saved?.chat || [], focusDone: saved?.focusDone || 0 };
    apply(d, mail);
    setSuggest(isNew ? cap(name).split(" ")[0] : ""); // sign-up: suggest the first name they typed
    setIntro(true);
    setTrans({ name: d.asked ? d.user : "" }); // no email-based name on the welcome splash // the overlay switches to the Dashboard itself
  };

  const onLogout = async () => {
    try { await supabase.auth.signOut(); } catch (e) {}
    apply({ user: "Student", asked: true, profile: EMPTY_PROFILE, notes: START_NOTES, tasks: START_TASKS }, "");
    setScreen("Login");
  };

  // Entrance animation only plays right after login
  useEffect(() => {
    if (screen !== "Dashboard") setIntro(false);
  }, [screen]);

  // Android back button returns to the Dashboard from a tool screen
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (TOOLS.includes(screen)) {
        setScreen("Dashboard");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen]);

  if (!ready) return <View style={styles.flex} />;
  const showTabs = booted && screen !== "Login" && screen !== "SignUp";

  return (
    <View style={styles.flex}>
      <StatusBar style="light" />
      {/* On a wide desktop browser the app stays phone-sized and centered */}
      <UserContext.Provider value={{ name: user, photo: profile.photo, openProfile: () => setScreen("account") }}>
      <View style={styles.app}>
        <LinearGradient colors={["#632B2A", "#2A0A0D", "#190608", "#2A0A0D", "#57211F"]} locations={[0, 0.28, 0.5, 0.72, 1]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
        <Orb color="#FED7B8" size={240} style={{ top: -80, left: -80 }} />
        <Orb color="#C97D64" size={240} style={{ top: 280, right: -110 }} />
        <Orb color="#FED7B8" size={260} style={{ bottom: -60, right: -70 }} />
        {/* content stays clear of the notch / status bar and the gesture bar */}
        <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: showTabs ? 0 : insets.bottom }}>
          {booted && screen === "Login" && <LoginScreen onNavigate={setScreen} onAuth={onAuth} />}
          {booted && screen === "SignUp" && <SignUpScreen onNavigate={setScreen} onAuth={onAuth} />}
          {booted && screen === "Dashboard" && (
            <DashboardScreen onNavigate={setScreen} user={user} notes={notes} tasks={tasks} profile={profile} animate={intro} scores={scores} focusDone={focusDone} />
          )}
          {booted && screen === "account" && (
            <AccountScreen onNavigate={setScreen} user={user} setUser={setUser} email={email} notes={notes} tasks={tasks} profile={profile} setProfile={setProfile} onLogout={onLogout} />
          )}
          {booted && screen === "ask" && <AskScreen onNavigate={setScreen} chat={chat} setChat={setChat} />}
          {booted && screen === "notes" && <NotesScreen onNavigate={setScreen} notes={notes} setNotes={setNotes} onQuiz={(n) => { setQuizNote(n); setScreen("quiz"); }} />}
          {booted && screen === "focus" && <FocusScreen onNavigate={setScreen} done={focusDone} onDone={() => setFocusDone((n) => n + 1)} />}
          {booted && screen === "quiz" && <QuizScreen onNavigate={setScreen} note={quizNote} onNoteUsed={() => setQuizNote(null)} scores={scores} onScore={(s) => setScores((p) => [s, ...p].slice(0, 20))} />}
          {booted && screen === "schedule" && <ScheduleScreen onNavigate={setScreen} tasks={tasks} setTasks={setTasks} />}
        </View>
        {showTabs && (
          <Reveal enabled={intro} from={60} index={7}>
            <TabBar screen={screen} onNavigate={setScreen} />
          </Reveal>
        )}
        {booted && !splash && !trans && !!email && !asked && screen !== "Login" && screen !== "SignUp" && (
          <NamePrompt
            initial={suggest}
            onSave={(n) => { setUser(cap(n)); setAsked(true); }}
            onSkip={() => { setUser("Student"); setAsked(true); }}
          />
        )}
        {splash && <Splash onSwap={() => setBooted(true)} onDone={() => setSplash(false)} />}
        {recovery && <ResetPassword />}
        {trans && <LoginTransition name={trans.name} onSwap={() => setScreen("Dashboard")} onDone={() => setTrans(null)} />}
      </View>
      </UserContext.Provider>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  app: { flex: 1, width: "100%", minWidth: 0, maxWidth: 520, alignSelf: "center", overflow: "hidden" },
});