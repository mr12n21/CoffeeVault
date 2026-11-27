/**
 * Parse user input for new tube codes: "07", "1-20", "01–12", "A1-A6", "A1, B3, X".
 * Ranges keep zero padding of the first number ("01-03" → 01, 02, 03). Max 200 codes.
 */
export function parseCodes(input: string): string[] {
  const out: string[] = [];
  for (const raw of input.replace(/\s*[-–]\s*/g, "-").split(/[,;\s]+/)) {
    const token = raw.trim();
    if (!token) continue;
    const m = token.match(/^([A-Za-z]*)(\d+)-([A-Za-z]*)(\d+)$/);
    if (m && (!m[3] || m[3] === m[1])) {
      const [from, to] = [parseInt(m[2], 10), parseInt(m[4], 10)];
      const pad = m[2].length;
      const step = from <= to ? 1 : -1;
      for (let n = from; step > 0 ? n <= to : n >= to; n += step) {
        out.push(m[1] + String(n).padStart(pad, "0"));
        if (out.length >= 200) return out;
      }
    } else {
      out.push(token);
    }
  }
  return [...new Set(out)].slice(0, 200);
}
