// quizAI.js - turns an uploaded file (PDF, Word .docx, or text) into a multiple-choice quiz using Gemini
import { unzipSync, strFromU8 } from "fflate";
import { PDFDocument } from "pdf-lib";
import { readPicked } from "./readPicked";
import { MODEL as CHAT_MODEL } from "./gemini";

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const MODEL = CHAT_MODEL || "gemini-3.5-flash";
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export const MAX_QUESTIONS = 30;
const MAX_PDF_BYTES = 12 * 1024 * 1024; // the PDF that is actually SENT must stay under this (whole request must be under ~20 MB)
const MAX_PDF_PICK_BYTES = 30 * 1024 * 1024; // a bigger PDF may be picked if the user chooses a page range that shrinks it
const MAX_TEXT_BYTES = 8 * 1024 * 1024;
const MAX_CHARS = 150000; // very long documents are cut to the first part
const TIMEOUT_MS = 90000; // per attempt
export const MAX_TRIES = 4; // automatic retries when Gemini is busy (503 etc.)
const RETRY_STATUS = [500, 502, 503, 504];

export const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ---------- reading the file ----------
const extOf = (name = "") => (name.includes(".") ? name.split(".").pop().toLowerCase() : "");

export const kindOf = (asset) => {
  const ext = extOf(asset.name);
  if (ext === "pdf" || asset.mimeType === "application/pdf") return "pdf";
  if (ext === "docx") return "docx";
  if (ext === "doc") return "doc";
  if (["txt", "md", "markdown", "csv"].includes(ext) || (asset.mimeType || "").startsWith("text/")) return "text";
  return "unknown";
};

const b64ToBytes = (b64) => {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

const decodeEntities = (s) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, "&");

// ---------- PDF pages ----------
// How many pages a PDF has (returns null if it can't be read, e.g. password-protected)
export async function getPdfPageCount(asset) {
  try {
    const { base64 } = await readPicked(asset);
    const doc = await PDFDocument.load(base64, { ignoreEncryption: true, updateMetadata: false });
    return doc.getPageCount();
  } catch (e) {
    return null;
  }
}

// Keep only pages from..to (1-based, inclusive) and return the smaller PDF as base64
async function slicePdf(base64, from, to) {
  const src = await PDFDocument.load(base64, { ignoreEncryption: true, updateMetadata: false });
  const total = src.getPageCount();
  const a = Math.max(1, Math.min(total, from));
  const b = Math.max(a, Math.min(total, to));
  const out = await PDFDocument.create();
  const indexes = [];
  for (let k = a - 1; k < b; k++) indexes.push(k);
  const pages = await out.copyPages(src, indexes);
  pages.forEach((pg) => out.addPage(pg));
  return { base64: await out.saveAsBase64(), from: a, to: b, total };
}

// Word stores text inside <w:t> tags, grouped into <w:p> paragraphs
export const docxXmlToText = (xml) =>
  xml
    .split("</w:p>")
    .map((p) => (p.match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g) || []).map((t) => decodeEntities(t.replace(/<[^>]+>/g, ""))).join(""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const docxToText = (bytes) => {
  let files;
  try {
    files = unzipSync(bytes, { filter: (f) => f.name === "word/document.xml" });
  } catch (e) {
    throw new Error("I couldn't open that Word file. Try saving it as a PDF and uploading that instead.");
  }
  const xml = files["word/document.xml"];
  if (!xml) throw new Error("That doesn't look like a valid .docx file.");
  return docxXmlToText(strFromU8(xml));
};

// ---------- talking to Gemini ----------
const SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
          options: { type: "array", items: { type: "string" } },
          answer: { type: "integer" },
          explanation: { type: "string" },
        },
        required: ["question", "options", "answer", "explanation"],
      },
    },
  },
  required: ["title", "questions"],
};

const promptFor = (n) =>
  `Write exactly ${n} multiple-choice questions that test understanding of the study material provided.
Rules:
- Base every question only on the material. Do not use outside facts.
- Each question has exactly 4 options and exactly one correct option. No "all of the above".
- Mix recall and understanding questions. Avoid trick questions.
- Keep questions clear and short, and options brief.
- Add a one or two sentence explanation of why the correct answer is right.
- Cover different parts of the material and never repeat a question.
- Write in the same language as the material.
Return JSON only, in this shape:
{"title": "short topic title", "questions": [{"question": "...", "options": ["...", "...", "...", "..."], "answer": 0, "explanation": "..."}]}
"answer" is the index (0 to 3) of the correct option.`;

const parseJson = (text) => {
  const clean = text.replace(/```json|```/g, "").trim();
  try {
    return JSON.parse(clean);
  } catch (e) {
    const a = clean.indexOf("{");
    const b = clean.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(clean.slice(a, b + 1));
    throw e;
  }
};

async function callGemini(parts, signal, useSchema) {
  const generationConfig = { responseMimeType: "application/json", temperature: 0.6 };
  if (useSchema) generationConfig.responseJsonSchema = SCHEMA;
  return fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig }),
    signal,
  });
}

const abortError = () => Object.assign(new Error("Aborted"), { name: "AbortError" });
const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(t); reject(abortError()); }, { once: true });
  });

// Sends the request. If Gemini is busy (503 / 500 / 502 / 504) it waits a little and tries again by itself.
async function requestGemini(parts, userSignal, onRetry) {
  let useSchema = true;
  let lastStatus = 0;
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    // Timeout + user cancel share one AbortController (a fresh one for each attempt)
    const ctrl = new AbortController();
    let timedOut = false;
    const onAbort = () => ctrl.abort();
    userSignal?.addEventListener("abort", onAbort);
    const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, TIMEOUT_MS);
    try {
      let res = await callGemini(parts, ctrl.signal, useSchema);
      if (res.status === 400 && useSchema) { // retry without the schema if it was rejected
        useSchema = false;
        res = await callGemini(parts, ctrl.signal, false);
      }
      if (res.ok) return await res.json();
      lastStatus = res.status;
      if (res.status === 429) throw new Error("Too many requests. Wait a minute and try again.");
      if (res.status === 401 || res.status === 403) throw new Error("Gemini rejected the API key. Check your key in .env.local.");
      if (res.status === 404) throw new Error("Gemini model not found. Update the model name in gemini.js.");
      if (!RETRY_STATUS.includes(res.status)) throw new Error(`Gemini error (${res.status}). Try again in a moment.`);
      // otherwise it's a "busy" error, so fall through and retry
    } catch (e) {
      if (e.name === "AbortError") {
        if (timedOut) throw new Error("That took too long. Try fewer questions or fewer pages.");
        throw e; // the user cancelled
      }
      if (e instanceof TypeError) throw new Error("Couldn't reach Gemini. Check your internet connection.");
      throw e;
    } finally {
      clearTimeout(timer);
      userSignal?.removeEventListener("abort", onAbort);
    }
    if (attempt < MAX_TRIES) {
      onRetry?.(attempt + 1, MAX_TRIES);
      await sleep(2000 * 2 ** (attempt - 1), userSignal); // waits 2s, 4s, 8s
    }
  }
  throw new Error(`Gemini is very busy right now (error ${lastStatus}). Please try again in a minute or two.`);
}

const clampCount = (n) => Math.max(1, Math.min(MAX_QUESTIONS, Math.round(Number(n) || 10)));

// asset: the result of DocumentPicker (name, size, mimeType, uri...).
// pageFrom / pageTo: optional, PDF only (1-based). onRetry(attempt, max) is called when it tries again.
// Returns { title, questions, note }
export async function generateQuiz({ asset, count, signal, pageFrom, pageTo, onRetry }) {
  if (!API_KEY) throw new Error("Missing API key. Check your .env.local file and restart Expo.");
  const n = clampCount(count);
  const kind = typeof asset.text === "string" ? "text" : kindOf(asset);

  if (kind === "doc") throw new Error("Old .doc files aren't supported. Save it as .docx or PDF and try again.");
  if (kind === "unknown") throw new Error("Please choose a PDF, Word (.docx) or text file.");
  const wantsRange = kind === "pdf" && Number.isInteger(pageFrom) && Number.isInteger(pageTo);
  const limit = kind === "pdf" ? (wantsRange ? MAX_PDF_PICK_BYTES : MAX_PDF_BYTES) : MAX_TEXT_BYTES;
  if (asset.size && asset.size > limit) {
    throw new Error(
      kind === "pdf" && !wantsRange
        ? `That PDF is over ${Math.round(MAX_PDF_BYTES / 1048576)} MB. Choose a page range to use only part of it.`
        : `That file is too big. Please use one under ${Math.round(limit / 1048576)} MB.`
    );
  }

  let parts;
  let note = "";
  const isNote = typeof asset.text === "string"; // a note already has its text, nothing to read
  const { base64 } = isNote ? {} : await readPicked(asset);
  if (kind === "pdf" && !isNote) {
    let pdfData = base64;
    let extra = "";
    if (wantsRange) {
      try {
        const cut = await slicePdf(base64, pageFrom, pageTo);
        pdfData = cut.base64;
        note = cut.from === 1 && cut.to === cut.total ? "" : `Questions are based on pages ${cut.from} to ${cut.to}.`;
      } catch (e) {
        // couldn't cut the PDF: send it whole and ask Gemini to stick to those pages
        extra = `\nIMPORTANT: Only use pages ${pageFrom} to ${pageTo} of this document. Ignore all other pages.`;
        note = `Questions are based on pages ${pageFrom} to ${pageTo}.`;
      }
    }
    if (pdfData.length * 0.75 > MAX_PDF_BYTES) throw new Error("Those pages are still too big to send. Choose fewer pages.");
    parts = [{ inline_data: { mime_type: "application/pdf", data: pdfData } }, { text: promptFor(n) + extra }];
  } else {
    const bytes = isNote ? null : b64ToBytes(base64);
    let text = isNote ? asset.text : kind === "docx" ? docxToText(bytes) : strFromU8(bytes);
    if (text.trim().length < 50) throw new Error("I couldn't find enough text in that file to write a quiz.");
    if (text.length > MAX_CHARS) {
      text = text.slice(0, MAX_CHARS);
      note = "Questions are based on the first part of your file.";
    }
    parts = [{ text: `STUDY MATERIAL:\n"""\n${text}\n"""\n\n${promptFor(n)}` }];
  }

  const data = await requestGemini(parts, signal, onRetry);

  if (data.promptFeedback?.blockReason) throw new Error("Gemini couldn't use that file. Try a different one.");
  const raw = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
  if (!raw) throw new Error("Gemini didn't return any questions. Try again.");

  let json;
  try {
    json = parseJson(raw);
  } catch (e) {
    throw new Error("The quiz came back in a format I couldn't read. Please try again.");
  }

  const questions = (json.questions || [])
    .filter((q) => q && typeof q.question === "string" && q.question.trim() && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length)
    .slice(0, n)
    .map((q) => {
      const opts = q.options.slice(0, 4).map((o) => String(o).trim());
      const answer = q.answer < opts.length ? q.answer : 0;
      const order = shuffle(opts.map((_, i) => i)); // so the right answer isn't always in the same spot
      return { question: q.question.trim(), options: order.map((i) => opts[i]), answer: order.indexOf(answer), explanation: String(q.explanation || "").trim() };
    });

  if (!questions.length) throw new Error("I couldn't make questions from that file. Try one with more study text.");
  if (questions.length < n) note = `${note} Made ${questions.length} of ${n} questions.`.trim();
  return { title: String(json.title || asset.name || "Your quiz").trim(), questions, note };
}
