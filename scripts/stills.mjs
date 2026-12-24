import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
import path from "node:path";

const [times, out = ".data/stills", scale = "0.5"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("film/index.ts"), publicDir: path.resolve("public") });
const browser = await openBrowser("chrome", { chromiumOptions: { gl: "angle" } });
const composition = await selectComposition({ serveUrl, id: "Film", puppeteerInstance: browser });
const list = times.includes(":") ? (([a, b, s]) => Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => a + i * s))(times.split(":").map(Number)) : times.split(",").map(Number);
for (const s of list) {
  await renderStill({ serveUrl, composition, frame: Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps)), output: `${out}/${s.toFixed(2).padStart(6, "0")}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale), puppeteerInstance: browser, onBrowserLog: (l) => l.type === "error" && console.log(l.text.slice(0, 200)) });
}
await browser.close({ silent: true });
console.log(list.length, "stills");
