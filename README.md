# CoffeeVault

Jednoduchá offline aplikace do telefonu (Android) na kávu v mrazáku:

- **Mrazák** – vlastní zkumavky s vlastními kódy (`01`, `A3`…). Do každé dáš kávu ze svého seznamu, gramáž a datum. Vidíš, co kde je a jak dlouho, i přehled podle kávy. Celý sáček zamrazíš do víc zkumavek najednou.
- **Kávy** – seznam káv s fotkami. Novou kávu stačí **naskenovat**: vyfotíš obal a text se rozpozná přímo v telefonu (Google ML Kit, bez internetu). Aplikace předvyplní zemi, odrůdu, zpracování, datum pražení, chuťový profil atd. Klepnutím na kterýkoli rozpoznaný řádek ho vložíš do právě vybraného pole. Chybějící údaje doplníš ručně nebo si přidáš vlastní pole.
- **Zápisky** – recepty, ochutnávky, nastavení mlýnku. Obyčejný text, volitelně navázaný na kávu.
- **Záloha** – export všech dat (bez fotek) do jednoho JSON souboru přes sdílení (Disk, e-mail…) a obnova ze zálohy.

Všechna data zůstávají **jen v telefonu** (IndexedDB uvnitř aplikace). Žádný server, účet ani hosting. Aplikace nic neposílá na internet; Content Security Policy povoluje jen místní zdroje.

## Instalace do telefonu

Na počítači stačí `podman` (nebo `docker`). Node, Java ani Android SDK instalovat nemusíš, vše běží v kontejneru.

```bash
./tools/build-apk.sh
```

Výsledkem je `apk/CoffeeVault-<verze>.apk`. Soubor přenes do telefonu (USB, Disk, e-mailem…) a otevři ho. Android se zeptá na povolení instalace z neznámého zdroje.
Jde to i přes USB s `adb install -r apk/CoffeeVault-*.apk`.

**Podepisovací klíč:** při prvním buildu se vytvoří v `~/.config/coffeevault/` (`release.jks` + heslo v `keystore.env`). **Zálohuj si ho.** Aktualizaci aplikace jde nainstalovat jen se stejným klíčem. S jiným klíčem by se musela aplikace odinstalovat, a tím by se smazala všechna data. Stejný klíč půjde použít i pro Google Play.

Aktualizace = znovu spustit `./tools/build-apk.sh` a nainstalovat nové APK přes staré. Data zůstanou.

## Vývoj

```bash
cd app
npm install
npm run dev      # webová verze v prohlížeči (bez skenování textu)
npm test         # testy rozpoznávání údajů z obalu a kódů zkumavek
```

Struktura:

| Cesta | Co tam je |
| --- | --- |
| `app/src/views/` | obrazovky (mrazák, zkumavka, kávy, sken, zápisky, záloha) |
| `app/src/lib/store.ts` | data a operace nad nimi |
| `app/src/lib/db.ts` | úložiště v IndexedDB |
| `app/src/lib/guess.ts` | odhad údajů z textu obalu |
| `app/src/lib/backup.ts` | export a import zálohy |
| `app/android/.../TextScannerPlugin.java` | nativní OCR (ML Kit, offline) |
| `tools/` | build kontejner a skript pro APK |

Technologie: Vue 3 + Vite, Capacitor 7 (Android), Google ML Kit Text Recognition (model je součástí APK).

## Google Play (později)

Projekt je na to připravený: `cd app/android && ./gradlew bundleRelease` (v kontejneru) vytvoří `.aab` podepsaný stejným klíčem. Pak už jen účet vývojáře, ikona a popis.
