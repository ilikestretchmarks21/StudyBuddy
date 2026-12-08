// gemini.js - sends the chat to Google's Gemini API and returns the answer text
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
export const MODEL = "gemini-3.5-flash"; // if you get an error, copy the current model name from the Gemini quickstart
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYSTEM =
  "You are StudyBuddy, a friendly study assistant for students. " +
  "Give clear, accurate help in under 150 words unless asked for more. Use plain text.";

export async function askGemini(messages) {
  if (!API_KEY) throw new Error("Missing API key. Check your .env.local file and restart Expo.");

  // Use the last 12 real messages; Gemini wants the conversation to start with the user
  let recent = messages.filter((m) => !m.error).slice(-12);
  while (recent.length && recent[0].from !== "me") recent = recent.slice(1);

  const contents = recent.map((m) => ({
    role: m.from === "me" ? "user" : "model",
    parts: [{ text: m.text }],
  }));

  const res = await fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents }),
  });

  if (res.status === 429) throw new Error("Too many requests. Wait a moment and try again.");
  if (!res.ok) throw new Error(`Gemini error (${res.status}). Check your key and model name.`);

  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
  if (!text) throw new Error("I couldn't answer that one. Try rephrasing.");
  return text;
}
