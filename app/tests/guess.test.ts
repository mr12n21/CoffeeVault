import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCodes } from "../src/lib/codes.ts";
import { guessFields } from "../src/lib/guess.ts";

const lines = (s: string, big?: string) =>
  s.trim().split("\n").map((text) => ({ text: text.trim(), height: text.trim() === big ? 60 : 20 }));

test("czech bag label", () => {
  const g = guessFields(
    lines(
      `
      NORDBEANS
      Gichathaini AA
      Keňa
      Region: Nyeri
      Odrůda: SL28, SL34, Ruiru 11
      Zpracování: prané
      Nadmořská výška 1 700 - 1 800 m n. m.
      Chuťový profil: černý rybíz, grapefruit, třtinový cukr
      Praženo: 3. 11. 2026
      Spotřebujte do: 3.11.2027
      Farma: Gichathaini Factory
      250 g filtr
      `,
      "Gichathaini AA",
    ),
    ["Nordbeans"],
  );
  assert.equal(g.name, "Gichathaini AA");
  assert.equal(g.roaster, "Nordbeans");
  assert.equal(g.origin, "Keňa");
  assert.equal(g.region, "Nyeri");
  assert.equal(g.variety, "SL28, SL34, Ruiru 11");
  assert.equal(g.process, "Washed");
  assert.equal(g.roastDate, "2026-11-03");
  assert.equal(g.tastingNotes, "černý rybíz, grapefruit, třtinový cukr");
  assert.equal(g.roastLevel, "Filtr");
  assert.equal(g.altitude, "1700-1800 m n. m.");
  assert.deepEqual(g.extra, [{ label: "Farma / producent", value: "Gichathaini Factory" }]);
});

test("english bag label, notes on next line", () => {
  const g = guessFields(
    lines(`
      Finca El Paraiso
      Colombia
      Pink Bourbon
      Thermal shock natural
      Tasting notes
      lychee, rose, mango
      Roasted on 2026-10-28
      1900 masl
    `),
  );
  assert.equal(g.origin, "Kolumbie");
  assert.equal(g.variety, "Pink Bourbon");
  assert.equal(g.process, "Thermal shock");
  assert.equal(g.tastingNotes, "lychee, rose, mango");
  assert.equal(g.roastDate, "2026-10-28");
  assert.equal(g.altitude, "1900 m n. m.");
  assert.equal(g.name, "Finca El Paraiso");
});

test("ignores best-before date and empty input", () => {
  assert.equal(guessFields(lines("Best before 12.05.2027")).roastDate, undefined);
  assert.deepEqual(guessFields([]), { extra: [] });
});

test("tube code parsing", () => {
  assert.deepEqual(parseCodes("01-03"), ["01", "02", "03"]);
  assert.deepEqual(parseCodes("A1 - A3, X"), ["A1", "A2", "A3", "X"]);
  assert.deepEqual(parseCodes("7"), ["7"]);
  assert.deepEqual(parseCodes(" 1–2 ,2"), ["1", "2"]);
  assert.equal(parseCodes("1-1000").length, 200);
});
