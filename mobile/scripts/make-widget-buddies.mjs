// Draws the buddy pictures the iPhone widgets show (targets/widget/Assets.xcassets/buddy_*.imageset).
// A widget can't run the app's JavaScript or draw its SVG, so every look of the buddy is saved as a PNG:
// 2 buddies x 6 stages x 4 moods. Rerun after changing charSVG in src/web-data.js:
//   npm i --no-save @resvg/resvg-js && node scripts/make-widget-buddies.mjs
import { mkdirSync, writeFileSync, rmSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { charSVG, PAL } from "../src/web-data.js";

// Same white clothes for the girl as in the app (src/Buddy.js).
PAL.f = [
  { hijab: "#f8f5ee", dress: "#efe9d8", trim: "#2f7f6d" },
  { hijab: "#ffffff", dress: "#f8f5ee", trim: "#3a9a86" },
  { hijab: "#fff8ec", dress: "#ffffff", trim: "#f5b83d" },
];
const clean = s => s.replace(/ class="[^"]*"/g, "").replace(/ style="[^"]*"/g, "").replace(/ role="img" aria-label="[^"]*"/, "");

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "targets", "widget", "Assets.xcassets");
mkdirSync(root, { recursive: true });
for (const f of readdirSync(root)) if (f.startsWith("buddy_")) rmSync(join(root, f), { recursive: true });
writeFileSync(join(root, "Contents.json"), JSON.stringify({ info: { author: "xcode", version: 1 } }, null, 2) + "\n");

let n = 0;
for (const g of ["m", "f"]) for (let st = 0; st < 6; st++) for (const mood of ["happy", "miss", "sad", "upset"]) {
  const name = `buddy_${g}_${st}_${mood}`;
  const png = new Resvg(clean(charSVG(g, st, { mood })), { fitTo: { mode: "width", value: 360 } }).render().asPng();
  const dir = join(root, name + ".imageset");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, name + ".png"), png);
  writeFileSync(join(dir, "Contents.json"), JSON.stringify({ images: [{ filename: name + ".png", idiom: "universal" }], info: { author: "xcode", version: 1 } }, null, 2) + "\n");
  n++;
}
console.log(`${n} buddy pictures in ${root}`);
