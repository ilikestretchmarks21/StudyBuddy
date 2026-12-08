// dates.js - small date/time helpers shared by the Schedule and Dashboard screens
export const pad = (n) => String(n).padStart(2, "0");

// Date -> "2026-09-01" (local time, used as the key for a calendar day)
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// "2026-09-01" -> Date
export const fromYmd = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// "13:05" -> "1:05 PM"
export const fmtTime = (t) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? "PM" : "AM"}`;
};

// Turns an old to-do item ({ id, text, done }) into a schedule item, so saved data keeps working
export const normalizeTask = (t) => ({
  id: String(t.id ?? Date.now()),
  title: t.title ?? t.text ?? "",
  date: t.date ?? ymd(new Date()),
  start: t.start ?? "",
  end: t.end ?? "",
  place: t.place ?? "",
  notes: t.notes ?? "",
  done: !!t.done,
});
