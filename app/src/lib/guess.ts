// Turns OCR'd text from a coffee bag into best-effort field guesses.
// Conservative on purpose: a wrong guess is worse than an empty field, and the user
// can tap any recognised line to drop it into a field by hand.
// Self-contained (no imports) so it can be unit-tested with plain Node.

export interface OcrLine {
  text: string;
  /** Height of the line's bounding box in px — bigger text is more likely the name. */
  height?: number;
}

export interface Guess {
  name?: string;
  roaster?: string;
  origin?: string;
  region?: string;
  variety?: string;
  process?: string;
  roastLevel?: string;
  roastDate?: string;
  altitude?: string;
  tastingNotes?: string;
  extra: { label: string; value: string }[];
}

const strip = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const COUNTRIES: Record<string, string> = {
  ethiopia: "Etiopie", etiopie: "Etiopie", ethiopie: "Etiopie",
  colombia: "Kolumbie", kolumbie: "Kolumbie",
  kenya: "Keňa", kena: "Keňa",
  brazil: "Brazílie", brasil: "Brazílie", brazilie: "Brazílie",
  guatemala: "Guatemala",
  "costa rica": "Kostarika", kostarika: "Kostarika",
  rwanda: "Rwanda",
  burundi: "Burundi",
  honduras: "Honduras",
  peru: "Peru",
  panama: "Panama",
  indonesia: "Indonésie", indonesie: "Indonésie", sumatra: "Indonésie",
  yemen: "Jemen", jemen: "Jemen",
  mexico: "Mexiko", mexiko: "Mexiko",
  "el salvador": "Salvador", salvador: "Salvador",
  nicaragua: "Nikaragua", nikaragua: "Nikaragua",
  tanzania: "Tanzanie", tanzanie: "Tanzanie",
  uganda: "Uganda",
  india: "Indie", indie: "Indie",
  "papua new guinea": "Papua Nová Guinea", "papua nova guinea": "Papua Nová Guinea",
  ecuador: "Ekvádor", ekvador: "Ekvádor",
  bolivia: "Bolívie", bolivie: "Bolívie",
  china: "Čína", yunnan: "Čína",
  vietnam: "Vietnam",
  congo: "Kongo", kongo: "Kongo", drc: "Kongo",
  malawi: "Malawi",
  zambia: "Zambie", zambie: "Zambie",
  "dominican republic": "Dominikánská republika", dominikanska: "Dominikánská republika",
  jamaica: "Jamajka", jamajka: "Jamajka",
  hawaii: "Havaj", havaj: "Havaj",
  taiwan: "Tchaj-wan", "tchaj-wan": "Tchaj-wan",
  myanmar: "Myanmar",
  laos: "Laos",
  thailand: "Thajsko", thajsko: "Thajsko",
};

const PROCESSES: [string, string][] = [
  ["carbonic maceration", "Carbonic maceration"],
  ["thermal shock", "Thermal shock"],
  ["co-ferment", "Co-ferment"],
  ["coferment", "Co-ferment"],
  ["double anaerobic", "Double anaerobic"],
  ["anaerobic natural", "Anaerobic natural"],
  ["anaerobic washed", "Anaerobic washed"],
  ["anaerob", "Anaerobic"],
  ["wet hulled", "Wet hulled"],
  ["semi-washed", "Semi-washed"],
  ["black honey", "Black honey"],
  ["red honey", "Red honey"],
  ["yellow honey", "Yellow honey"],
  ["white honey", "White honey"],
  ["honey", "Honey"],
  ["medove", "Honey"],
  ["medova", "Honey"],
  ["washed", "Washed"],
  ["prane", "Washed"],
  ["prana", "Washed"],
  ["prany", "Washed"],
  ["myte", "Washed"],
  ["natural", "Natural"],
  ["prirodni", "Natural"],
  ["suchy proces", "Natural"],
  ["fermented", "Fermented"],
  ["fermentovan", "Fermented"],
];

const VARIETIES = [
  "Pink Bourbon", "Red Bourbon", "Yellow Bourbon", "Bourbon", "Typica", "Caturra", "Catuai", "Castillo",
  "Gesha", "Geisha", "SL28", "SL34", "SL 28", "SL 34", "Ruiru 11", "Batian", "Pacamara", "Pacas",
  "Villa Sarchi", "Java", "Mundo Novo", "Catimor", "Maragogype", "Heirloom", "74110", "74112", "74158",
  "Wush Wush", "Sidra", "Laurina", "Eugenioides", "Mokka", "Sudan Rume", "Parainema", "Marsellesa",
  "Colombia", "Tabi", "Obata", "Arara", "Typica Mejorado", "Chiroso", "Kurume", "Dega", "Wolisho",
];

const ROAST_LEVELS: [RegExp, string][] = [
  [/\b(omni|omniroast)\b/, "Omni"],
  [/\b(espresso)\b/, "Espresso"],
  [/\b(filter|filtr|filtrovan\w*)\b/, "Filtr"],
  [/\b(light roast|svetle prazen\w*|svetla)\b/, "Světlé"],
  [/\b(medium roast|stredne prazen\w*)\b/, "Střední"],
  [/\b(dark roast|tmave prazen\w*)\b/, "Tmavé"],
];

const NOTE_KEYS = /^(chutovy profil|chut|chute|tasting notes?|notes?|v salku|in the cup|profil|we taste|taste|cup)\b\s*[:\-–]?\s*/;
const ROAST_DATE_KEYS = /(prazeno|prazen[io]|datum prazeni|roasted|roast date|roasted on|praz\.)/;
const NOT_ROAST_DATE = /(spotreb|minimalni trvan|min\. trvan|best before|exp|trvanlivost|datum min)/;

function lineValue(lines: string[], i: number, keyRe: RegExp): string {
  const after = lines[i].replace(/^[^:]*[:：]\s*/, "");
  if (after !== lines[i] && after.trim()) return after.trim();
  const stripped = strip(lines[i]).replace(keyRe, "").trim();
  if (stripped) return lines[i].slice(lines[i].length - stripped.length).trim();
  return (lines[i + 1] ?? "").trim();
}

function parseDate(s: string): string | undefined {
  let m = s.match(/\b(20\d{2})[-./](\d{1,2})[-./](\d{1,2})\b/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/\b(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(20\d{2}|\d{2})\b/);
  if (m) return iso(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  return undefined;
}

function iso(y: number, m: number, d: number): string | undefined {
  if (m < 1 || m > 12 || d < 1 || d > 31) return undefined;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

const wordRe = (w: string) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`);

export function guessFields(input: OcrLine[], knownRoasters: string[] = []): Guess {
  const lines = input.map((l) => l.text.trim()).filter(Boolean);
  const low = lines.map(strip);
  const all = low.join("\n");
  const g: Guess = { extra: [] };

  // Roaster: anything the user has saved before wins.
  for (const r of knownRoasters) {
    if (r.trim().length > 2 && all.includes(strip(r.trim()))) {
      g.roaster = r.trim();
      break;
    }
  }

  for (const [key, value] of Object.entries(COUNTRIES)) {
    if (wordRe(key).test(all)) {
      g.origin = value;
      break;
    }
  }

  for (const [key, value] of PROCESSES) {
    if (all.includes(key)) {
      g.process = value;
      break;
    }
  }

  const varieties: string[] = [];
  for (const v of VARIETIES) {
    const key = strip(v);
    if (key === "colombia" && g.origin === "Kolumbie") continue; // country, not variety
    if (wordRe(key).test(all) && !varieties.some((x) => strip(x).includes(key))) varieties.push(v);
  }
  if (varieties.length) g.variety = varieties.join(", ");

  for (const [re, value] of ROAST_LEVELS) {
    if (re.test(all)) {
      g.roastLevel = value;
      break;
    }
  }

  const alt = all.match(/(?<![\d.])(\d[\d .]{2,5}(?: *[-–] *\d[\d .]{2,5})?) *(m\.? ?n\.? ?m|masl|m\.?a\.?s\.?l|metr|m\b)/);
  if (alt) g.altitude = alt[1].replace(/\s+/g, "").replace(/[–]/, "-") + " m n. m.";

  for (let i = 0; i < lines.length; i++) {
    const l = low[i];

    if (!g.roastDate && ROAST_DATE_KEYS.test(l) && !NOT_ROAST_DATE.test(l)) {
      g.roastDate = parseDate(lines[i]) ?? (lines[i + 1] ? parseDate(lines[i + 1]) : undefined);
    }
    if (!g.tastingNotes && NOTE_KEYS.test(l)) {
      const v = lineValue(lines, i, NOTE_KEYS);
      if (v) g.tastingNotes = v;
    }
    if (!g.region && /^(region|oblast|area)\b/.test(l)) {
      const v = lineValue(lines, i, /^(region|oblast|area)\b\s*[:\-–]?\s*/);
      if (v) g.region = v;
    }
    const farm = l.match(/^(farma|farm|producent|producer|farmar|farmer|washing station|stanice|cooperative|druzstvo)\b\s*[:\-–]?\s*/);
    if (farm) {
      const v = lineValue(lines, i, new RegExp(farm[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      if (v && !g.extra.some((e) => e.label === "Farma / producent")) g.extra.push({ label: "Farma / producent", value: v });
    }
  }

  // Name: the biggest text near the top that isn't one of the facts above.
  const used = new Set([g.roaster, g.origin, g.process, g.roastLevel].filter(Boolean).map((s) => strip(s!)));
  const candidates = input
    .map((l, idx) => ({ text: l.text.trim(), h: l.height ?? 0, idx }))
    .filter(({ text }) => {
      const s = strip(text);
      return /[a-z]{3}/.test(s) && text.length <= 40 && !used.has(s) && !/[:]/.test(text) && !/\d{3,}/.test(text);
    });
  if (candidates.length) {
    const best = candidates.some((c) => c.h > 0)
      ? candidates.reduce((a, b) => (b.h > a.h * 1.1 ? b : a))
      : candidates[0];
    g.name = best.text;
  }

  return g;
}
