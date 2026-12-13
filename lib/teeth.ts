export const toothTypes = [
  "Central incisor",
  "Lateral incisor",
  "Canine",
  "First premolar",
  "Second premolar",
  "First molar",
  "Second molar",
  "Wisdom tooth",
];
export const purposes = [
  "Cuts food with a thin edge.",
  "Helps cut and guide food.",
  "Tears food with a pointed cusp.",
  "Crushes and tears food.",
  "Helps crush food before grinding.",
  "Grinds food with a broad chewing surface.",
  "Grinds and crushes food.",
  "A third molar at the back of the arch.",
];
export const fdis = [
  18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28, 48, 47, 46,
  45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38,
];
export function toothName(n: number) {
  return (
    (n < 30 ? "Upper " : "Lower ") +
    ([1, 4].includes(Math.floor(n / 10)) ? "right " : "left ") +
    toothTypes[(n % 10) - 1]?.toLowerCase()
  );
}

export type Numbering = "FDI" | "Universal";
export const quadrants = [
  "Upper right",
  "Upper left",
  "Lower right",
  "Lower left",
].map((label, i) => ({ label, teeth: fdis.slice(i * 8, i * 8 + 8) }));
export function universal(n: number) {
  const i = fdis.indexOf(n);
  if (i < 0) throw new RangeError("Invalid permanent tooth");
  return i < 16 ? i + 1 : 48 - i;
}
export function fromNumber(n: number, system: Numbering) {
  return fdis.find((id) => (system === "FDI" ? id : universal(id)) === n);
}
export function toothCode(n: number, system: Numbering) {
  return system === "FDI" ? String(n) : "#" + universal(n);
}
export function opposingTooth(n: number) {
  return fdis[(fdis.indexOf(n) + 16) % 32];
}
export function atlasModel(n: number) {
  const i = n % 10;
  if (i < 3) return "incisor";
  if (i === 3) return "canine";
  if (i <= 5) return i === 4 && n < 30 ? "premolar" : "single-premolar";
  if (i === 8) return n < 30 ? "wisdom" : "lower-wisdom";
  return n < 30 ? "molar" : i === 6 ? "lower-first-molar" : "lower-molar";
}
