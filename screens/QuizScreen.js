// QuizScreen.js - upload a PDF / Word / text file, choose how many questions, and take an AI-made quiz.
// The old 4-question quiz is still available as "Practice quiz".
import React, { useState, useRef, useEffect } from "react";
import { View, Text, Pressable, ScrollView, TextInput, ActivityIndicator, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { ScreenHeader, Button, KeyboardView } from "../components";
import { colors, spacing, radius, shadow } from "../theme";
import { generateQuiz, getPdfPageCount, kindOf, shuffle, MAX_QUESTIONS } from "../quizAI";

const DARK = "#3A0F12";
const LETTERS = ["A", "B", "C", "D"];
const FILE_TYPES = "*/*";

const SAMPLE = {
  title: "Study skills practice",
  note: "",
  questions: [
    { question: "Which technique means testing yourself to learn?", options: ["Highlighting", "Active recall", "Rereading"], answer: 1, explanation: "Active recall means pulling information from memory, which strengthens it more than rereading." },
    { question: "How long is a classic Pomodoro focus session?", options: ["10 minutes", "25 minutes", "60 minutes"], answer: 1, explanation: "A Pomodoro is 25 minutes of focus followed by a short break." },
    { question: "Spaced repetition means reviewing…", options: ["All at once the night before", "Over increasing gaps of time", "Only one time"], answer: 1, explanation: "Spreading reviews over growing gaps helps memories last." },
    { question: "Which helps your memory the most?", options: ["Getting enough sleep", "All-nighters", "Skipping meals"], answer: 0, explanation: "Sleep helps your brain store what you learned." },
  ],
};

const clamp = (v) => Math.max(1, Math.min(MAX_QUESTIONS, parseInt(v, 10) || 10));
const fmtSize = (b) => (!b ? "" : b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`);

export default function QuizScreen({ onNavigate, note, onNoteUsed, scores = [], onScore }) {
  const [stage, setStage] = useState("home"); // home | loading | play | result
  // A note sent from the Notes screen is treated like an uploaded text file
  const [file, setFile] = useState(() => (note ? { name: `${note.title}.txt`, text: note.text } : null));
  const [count, setCount] = useState("10");
  const [pages, setPages] = useState(null); // total pages of the picked PDF (null = not a PDF / unknown)
  const [rangeOn, setRangeOn] = useState(false); // false = all pages
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState(""); // shows "Gemini is busy, retrying..."
  const [error, setError] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState([]);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []); // stop a running request if the screen closes

  useEffect(() => { onNoteUsed?.(); }, []); // so the note is only loaded once

  const start = (q) => {
    setQuiz(q);
    setI(0);
    setPicked(null);
    setAnswers([]);
    setStage("play");
  };

  const pickFile = async () => {
    setError("");
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: FILE_TYPES, copyToCacheDirectory: true, base64: false, multiple: false });
      if (r.canceled || !r.assets?.length) return;
      const f = r.assets[0];
      setFile(f);
      setRangeOn(false);
      setPages(null);
      if (kindOf(f) === "pdf") {
        const total = await getPdfPageCount(f);
        if (total) {
          setPages(total);
          setFrom("1");
          setTo(String(Math.min(total, 20))); // a sensible starting range
          if (f.size && f.size > 12 * 1024 * 1024) setRangeOn(true); // big PDFs must use a range
        }
      }
    } catch (e) {
      setError("Couldn't open the file picker. Please try again.");
    }
  };

  const generate = async () => {
    if (!file) return;
    const n = clamp(count);
    setCount(String(n));
    setError("");

    // page range (PDF only)
    let pageFrom;
    let pageTo;
    if (pages && rangeOn) {
      const a = parseInt(from, 10);
      const b = parseInt(to, 10);
      if (!a || !b || a < 1 || b > pages || a > b) return setError(`Enter pages between 1 and ${pages}, like 1 to 10.`);
      if (!(a === 1 && b === pages)) { pageFrom = a; pageTo = b; }
    }

    setStatus("");
    setStage("loading");
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      start(await generateQuiz({
        asset: file,
        count: n,
        signal: ctrl.signal,
        pageFrom,
        pageTo,
        onRetry: (attempt, max) => setStatus(`Gemini is busy. Trying again (${attempt} of ${max})…`),
      }));
    } catch (e) {
      if (e.name === "AbortError") return; // the user cancelled
      setError(e.message || "Something went wrong. Please try again.");
      setStage("home");
    } finally {
      abortRef.current = null;
    }
  };
  const cancel = () => {
    abortRef.current?.abort();
    setStage("home");
  };

  const pick = (n) => {
    if (picked !== null) return;
    setPicked(n);
    setAnswers((a) => [...a, n]);
  };
  const next = () => {
    if (i + 1 >= quiz.questions.length) {
      if (!quiz.mistakesOnly) onScore?.({ id: Date.now(), title: quiz.title, score, total });
      return setStage("result");
    }
    setI(i + 1);
    setPicked(null);
  };
  const retry = () => start({ ...quiz, questions: shuffle(quiz.questions) });

  const retryMissed = () => start({ ...quiz, questions: shuffle(missed), mistakesOnly: true }); // not saved to Past scores

  const total = quiz?.questions.length || 0;
  const score = quiz ? answers.filter((a, k) => a === quiz.questions[k].answer).length : 0;
  const missed = quiz ? quiz.questions.filter((q, k) => answers[k] !== q.answer) : [];

  return (
    <KeyboardView>
      <ScreenHeader title="Quiz Me" onBack={() => onNavigate("Dashboard")} />
      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {stage === "home" && (
          <>
            <View style={st.card}>
              <Text style={st.h}>Make a quiz from your notes</Text>
              <Text style={st.sub}>Upload a PDF, Word (.docx) or text file and StudyBuddy will write questions from it.</Text>

              {file ? (
                <View style={st.fileRow}>
                  <Ionicons name="document-text-outline" size={24} color={colors.highlight} style={st.fileIcon} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={st.fileName} numberOfLines={1}>{file.name}</Text>
                    {!!file.size && <Text style={st.fileMeta}>{fmtSize(file.size)}</Text>}
                  </View>
                  <Pressable onPress={pickFile} hitSlop={8}><Text style={st.link}>Change</Text></Pressable>
                  <Pressable onPress={() => setFile(null)} hitSlop={8} style={{ marginLeft: spacing.md }}><Text style={[st.link, { color: colors.danger }]}>Remove</Text></Pressable>
                </View>
              ) : (
                <Pressable onPress={pickFile} accessibilityRole="button" accessibilityLabel="Upload a file" style={({ pressed }) => [st.drop, pressed && { opacity: 0.85 }]}>
                  <Ionicons name="cloud-upload-outline" size={32} color={colors.highlight} style={st.dropIcon} />
                  <Text style={st.dropTitle}>Upload a file</Text>
                  <Text style={st.dropHint}>PDF, Word (.docx) or text</Text>
                </Pressable>
              )}

              {!!pages && (
                <>
                  <Text style={st.label}>Which pages? <Text style={st.hintSmall}>(this PDF has {pages} pages)</Text></Text>
                  <View style={st.chips}>
                    <Pressable onPress={() => setRangeOn(false)} style={[st.chip, !rangeOn && st.chipOn]}>
                      <Text style={[st.chipText, !rangeOn && { color: DARK }]}>All pages</Text>
                    </Pressable>
                    <Pressable onPress={() => setRangeOn(true)} style={[st.chip, rangeOn && st.chipOn]}>
                      <Text style={[st.chipText, rangeOn && { color: DARK }]}>Choose pages</Text>
                    </Pressable>
                  </View>
                  {rangeOn && (
                    <View style={st.rangeRow}>
                      <Text style={st.rangeText}>From</Text>
                      <View style={st.customBox}>
                        <TextInput style={st.customInput} value={from} onChangeText={(v) => setFrom(v.replace(/[^0-9]/g, ""))} keyboardType="number-pad" maxLength={4} accessibilityLabel="First page" />
                      </View>
                      <Text style={st.rangeText}>to</Text>
                      <View style={st.customBox}>
                        <TextInput style={st.customInput} value={to} onChangeText={(v) => setTo(v.replace(/[^0-9]/g, ""))} keyboardType="number-pad" maxLength={4} accessibilityLabel="Last page" />
                      </View>
                    </View>
                  )}
                  <Text style={st.hintSmall}>Fewer pages means a faster quiz that focuses on one topic.</Text>
                </>
              )}

              <Text style={st.label}>How many questions?</Text>
              <View style={st.stepper}>
                <Pressable onPress={() => setCount(String(Math.max(1, clamp(count) - 1)))} disabled={clamp(count) <= 1} accessibilityRole="button" accessibilityLabel="Fewer questions" style={[st.stepBtn, clamp(count) <= 1 && { opacity: 0.4 }]}>
                  <Ionicons name="remove" size={24} color={colors.text} />
                </Pressable>
                <TextInput
                  style={st.stepInput}
                  value={count}
                  onChangeText={(v) => setCount(v.replace(/[^0-9]/g, ""))}
                  onBlur={() => setCount(String(clamp(count)))}
                  keyboardType="number-pad"
                  maxLength={2}
                  selectTextOnFocus
                  accessibilityLabel="Number of questions"
                />
                <Pressable onPress={() => setCount(String(clamp(clamp(count) + 1)))} disabled={clamp(count) >= MAX_QUESTIONS} accessibilityRole="button" accessibilityLabel="More questions" style={[st.stepBtn, clamp(count) >= MAX_QUESTIONS && { opacity: 0.4 }]}>
                  <Ionicons name="add" size={24} color={colors.text} />
                </Pressable>
              </View>
              <Text style={st.hintSmall}>Choose 1 to {MAX_QUESTIONS}. More questions take a little longer to make.</Text>

              {!!error && <Text style={st.error}>{error}</Text>}

              <Pressable onPress={generate} disabled={!file} accessibilityRole="button" style={({ pressed }) => [st.gen, !file && { opacity: 0.45 }, pressed && file && { backgroundColor: colors.primaryDark }]}>
                <Text style={st.genText}>  Generate quiz</Text>
              </Pressable>
              <Text style={st.privacy}>Your file is sent to Google's Gemini to write the questions.</Text>
            </View>

            <Pressable onPress={() => start(SAMPLE)} style={st.sampleBtn} accessibilityRole="button">
              <Text style={st.sampleText}>Or try the practice quiz (4 questions)</Text>
            </Pressable>

            {scores.length > 0 && (
              <View style={[st.card, { marginTop: spacing.md }]}>
                <Text style={st.h}>Past scores</Text>
                <Text style={st.sub}>
                  Average: {Math.round((scores.reduce((a, s) => a + s.score / s.total, 0) / scores.length) * 100)}% from {scores.length} {scores.length === 1 ? "quiz" : "quizzes"}
                </Text>
                {scores.slice(0, 5).map((s) => (
                  <View key={s.id} style={st.scoreRow}>
                    <View style={{ flex: 1, minWidth: 0, marginRight: spacing.md }}>
                      <Text style={st.scoreTitle} numberOfLines={1}>{s.title}</Text>
                      <Text style={st.scoreDate}>{new Date(s.id).toLocaleDateString()}</Text>
                    </View>
                    <Text style={st.scoreTitle}>{s.score} / {s.total}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        {stage === "loading" && (
          <View style={[st.card, { alignItems: "center" }]}>
            <ActivityIndicator size="large" color={colors.highlight} />
            <Text style={[st.h, { marginTop: spacing.md, textAlign: "center" }]}>Writing your quiz…</Text>
            <Text style={[st.sub, { textAlign: "center" }]}>Reading {file?.name} and making {clamp(count)} questions. This can take up to a minute.</Text>
            {!!status && <Text style={[st.hintSmall, { textAlign: "center", marginTop: spacing.sm }]}>{status}</Text>}
            <Pressable onPress={cancel} style={st.cancel} accessibilityRole="button"><Text style={st.cancelText}>Cancel</Text></Pressable>
          </View>
        )}

        {stage === "play" && quiz && (
          <View style={st.card}>
            <Text style={st.quizTitle} numberOfLines={2}>{quiz.title}</Text>
            <Text style={st.progress}>Question {i + 1} of {total}</Text>
            <View style={st.track}><View style={[st.fill, { width: `${((i + (picked !== null ? 1 : 0)) / total) * 100}%` }]} /></View>
            <Text style={st.question}>{quiz.questions[i].question}</Text>
            {quiz.questions[i].options.map((o, n) => {
              const right = picked !== null && n === quiz.questions[i].answer;
              const wrong = picked === n && n !== quiz.questions[i].answer;
              return (
                <Pressable key={n} onPress={() => pick(n)} style={[st.option, right && st.right, wrong && st.wrong]} accessibilityRole="button">
                  <View style={[st.letter, right && { backgroundColor: "#5BD08F" }, wrong && { backgroundColor: colors.danger }]}>
                    <Text style={st.letterText}>{LETTERS[n]}</Text>
                  </View>
                  <Text style={st.optionText}>{o}</Text>
                </Pressable>
              );
            })}
            {picked !== null && (
              <>
                <View style={st.explain}>
                  <Text style={st.explainTitle}>{picked === quiz.questions[i].answer ? "✓ Correct" : "✕ Not quite"}</Text>
                  {!!quiz.questions[i].explanation && <Text style={st.explainText}>{quiz.questions[i].explanation}</Text>}
                </View>
                <Button title={i + 1 >= total ? "See score" : "Next"} onPress={next} />
              </>
            )}
          </View>
        )}

        {stage === "result" && quiz && (
          <>
            <View style={st.card}>
              <Text style={st.big}>{score} / {total}</Text>
              <Text style={st.resultMsg}>
                {score === total ? "Perfect score! 🎉" : score / total >= 0.7 ? "Great job! 👏" : score / total >= 0.4 ? "Nice try! Review the ones you missed." : "Keep practicing. You'll get there! 💪"}
              </Text>
              {!!quiz.note && <Text style={st.hintSmall}>{quiz.note}</Text>}
              {missed.length > 0 && <Button title={`Retry wrong answers (${missed.length})`} onPress={retryMissed} />}
              <Button title="Try again" onPress={retry} />
              <Pressable onPress={() => setStage("home")} style={st.sampleBtn} accessibilityRole="button"><Text style={st.sampleText}>Make a new quiz</Text></Pressable>
            </View>

            {missed.length > 0 && (
              <View style={[st.card, { marginTop: spacing.lg }]}>
                <Text style={st.h}>Review what you missed</Text>
                {missed.map((q, k) => (
                  <View key={k} style={st.missed}>
                    <Text style={st.missedQ}>{q.question}</Text>
                    <Text style={st.missedA}>Answer: {q.options[q.answer]}</Text>
                    {!!q.explanation && <Text style={st.missedE}>{q.explanation}</Text>}
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardView>
  );
}

const st = StyleSheet.create({
  body: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, ...shadow },
  scoreRow: { flexDirection: "row", alignItems: "center", paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  scoreTitle: { color: colors.text, fontWeight: "700" },
  scoreDate: { color: colors.subtext, fontSize: 12 },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 6, marginVertical: spacing.sm },
  stepBtn: { width: 48, height: 48, flexShrink: 0, borderRadius: radius.md, backgroundColor: colors.border, alignItems: "center", justifyContent: "center" },
  stepInput: { flex: 1, minWidth: 0, width: 0, textAlign: "center", fontSize: 22, fontWeight: "800", color: colors.text, paddingVertical: 4, outlineWidth: 0 },
  h: { fontSize: 18, fontWeight: "800", color: colors.text },
  sub: { color: colors.subtext, marginTop: 4, marginBottom: spacing.md },
  drop: { borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.highlight, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: "center", backgroundColor: "rgba(255,255,255,0.04)" },
  dropIcon: { marginBottom: 4 },
  dropTitle: { color: colors.text, fontWeight: "800", fontSize: 16, marginTop: 4 },
  dropHint: { color: colors.subtext, fontSize: 12, marginTop: 2 },
  fileRow: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md },
  fileIcon: { marginRight: spacing.md },
  fileName: { color: colors.text, fontWeight: "700" },
  fileMeta: { color: colors.subtext, fontSize: 12, marginTop: 2 },
  link: { color: colors.highlight, fontWeight: "700", fontSize: 13 },
  label: { fontSize: 13, fontWeight: "600", color: colors.text, marginTop: spacing.lg, marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
  chip: { minWidth: 48, alignItems: "center", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1.5, borderColor: colors.border, marginRight: 8, marginBottom: 8, backgroundColor: "rgba(255,255,255,0.07)" },
  chipOn: { backgroundColor: colors.highlight, borderColor: colors.highlight },
  chipText: { color: colors.text, fontWeight: "700" },
  customBox: { marginBottom: 8, borderWidth: 1.5, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 14, backgroundColor: "rgba(255,255,255,0.07)" },
  customInput: { width: 52, minWidth: 0, paddingVertical: 9, color: colors.text, fontWeight: "700", fontSize: 15, textAlign: "center", outlineWidth: 0 },
  rangeRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  rangeText: { color: colors.text, fontWeight: "700", marginRight: 8, marginBottom: 8 },
  hintSmall: { color: colors.subtext, fontSize: 12, marginTop: 2 },
  error: { color: colors.error, marginTop: spacing.md },
  gen: { backgroundColor: colors.primary, borderRadius: radius.sm, paddingVertical: 15, alignItems: "center", marginTop: spacing.lg },
  genText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  privacy: { color: colors.subtext, fontSize: 11, textAlign: "center", marginTop: spacing.sm },
  sampleBtn: { alignSelf: "center", marginTop: spacing.lg, paddingVertical: 6 },
  sampleText: { color: colors.highlight, fontWeight: "700", textDecorationLine: "underline" },
  cancel: { marginTop: spacing.lg, paddingVertical: 10, paddingHorizontal: 24, borderRadius: radius.sm, backgroundColor: colors.border },
  cancelText: { color: colors.text, fontWeight: "700" },
  quizTitle: { color: colors.highlight, fontWeight: "800", fontSize: 13, textAlign: "center", marginBottom: 4 },
  progress: { color: colors.subtext, fontWeight: "600", textAlign: "center", marginBottom: 8 },
  track: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: "hidden" },
  fill: { height: 6, backgroundColor: colors.highlight, borderRadius: 3 },
  question: { fontSize: 19, fontWeight: "700", color: colors.text, marginVertical: spacing.md },
  option: { flexDirection: "row", alignItems: "center", borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.sm, padding: spacing.md, marginBottom: spacing.sm },
  letter: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.border, alignItems: "center", justifyContent: "center", marginRight: spacing.md },
  letterText: { color: "#fff", fontWeight: "800", fontSize: 12 },
  optionText: { flex: 1, color: colors.text, fontSize: 15 },
  right: { backgroundColor: "rgba(76,175,120,0.25)", borderColor: "#5BD08F" },
  wrong: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
  explain: { backgroundColor: "rgba(255,255,255,0.07)", borderRadius: radius.sm, padding: spacing.md, marginTop: spacing.xs },
  explainTitle: { color: colors.text, fontWeight: "800" },
  explainText: { color: colors.subtext, marginTop: 4 },
  big: { fontSize: 48, fontWeight: "800", color: colors.highlight, textAlign: "center" },
  resultMsg: { color: colors.text, fontWeight: "600", textAlign: "center", marginTop: 4 },
  missed: { marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  missedQ: { color: colors.text, fontWeight: "700" },
  missedA: { color: colors.highlight, marginTop: 4, fontWeight: "600" },
  missedE: { color: colors.subtext, marginTop: 2, fontSize: 13 },
});
