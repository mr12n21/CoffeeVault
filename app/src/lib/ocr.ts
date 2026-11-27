import { Capacitor, registerPlugin } from "@capacitor/core";
import type { OcrLine } from "./guess";
import { blobToBase64 } from "./images";

/** Native plugin (android/.../TextScannerPlugin.java) — Google ML Kit, runs fully on-device. */
interface TextScannerPlugin {
  recognize(options: { base64: string }): Promise<{ text: string; lines: { text: string; height: number; top: number }[] }>;
}

const TextScanner = registerPlugin<TextScannerPlugin>("TextScanner");

export const ocrAvailable = () => Capacitor.isNativePlatform();

export async function recognize(image: Blob): Promise<OcrLine[]> {
  if (!ocrAvailable()) throw new Error("Skenování textu funguje jen v aplikaci v telefonu.");
  const res = await TextScanner.recognize({ base64: await blobToBase64(image) });
  return res.lines.map((l) => ({ text: l.text, height: l.height }));
}
