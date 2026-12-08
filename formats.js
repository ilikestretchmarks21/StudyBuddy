// formats.js - keeps the Student ID and contact number in the right shape while typing

// Student ID: 2 digits, 1 letter, 6 digits  ->  24-A-123045
// Type the dashes or leave them out; they are added automatically. Characters in the wrong spot are ignored.
export const formatStudentId = (text) => {
  let year = "", letter = "", num = "";
  for (const c of (text || "").toUpperCase()) {
    const digit = c >= "0" && c <= "9";
    if (year.length < 2) { if (digit) year += c; }
    else if (!letter) { if (c >= "A" && c <= "Z") letter = c; }
    else if (digit && num.length < 6) num += c;
  }
  const id = [year, letter, num].filter(Boolean).join("-");
  // Keep a dash you type yourself, right after the year or the letter
  const dashFits = year.length === 2 && !num && (text || "").endsWith("-");
  return dashFits ? id + "-" : id;
};
export const isStudentId = (s) => /^\d{2}-[A-Z]-\d{6}$/.test(s);

// Contact number: digits only, 11 max. A pasted +63 number becomes 0...
export const formatPhone = (text) => {
  let d = (text || "").replace(/\D/g, "");
  if ((text || "").trim().startsWith("+63") && d.length >= 12) d = "0" + d.slice(2);
  return d.slice(0, 11);
};
export const isPhone = (s) => /^\d{11}$/.test(s);