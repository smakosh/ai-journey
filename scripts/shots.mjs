import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const [base = "http://127.0.0.1:4817/", size = "1920x1080", out = ".data/deck", only = "", wait = "7200"] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const page = await b.newPage({ viewport: { width, height }, deviceScaleFactor: width < 800 ? 2 : 1 });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
await page.goto(base, { waitUntil: "networkidle" });
if (width < 800) {
  await page.waitForTimeout(800);
  const n = await page.locator("section").count();
  for (let i = 0; i < n; i++) {
    const s = page.locator("section").nth(i);
    await s.scrollIntoViewIfNeeded();
    await page.evaluate((k) => document.querySelectorAll("section")[k].scrollIntoView(), i);
    await page.waitForTimeout(i ? Number(wait) / 2 : Number(wait));
    if (!only || only.split(",").includes(String(i + 1))) await s.screenshot({ path: `${out}/m${String(i + 1).padStart(2, "0")}.png` });
  }
  console.log("overflow", await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
} else {
  const ids = await page.evaluate(() => [...document.querySelectorAll("section")].map((s) => s.getAttribute("aria-label")));
  const hashes = ["line", "page", "stars", "neuron", "stage", "hashtags", "gap", "tries", "gateway", "first-words", "tools", "words", "hours", "tokens", "work", "alone", "routines", "marketing", "pull-requests", "days", "open-source", "apps", "side-quests", "wrong", "rules", "now", "sources"];
  for (let i = 0; i < ids.length; i++) {
    if (only && !only.split(",").includes(String(i + 1))) continue;
    await page.evaluate((h) => { location.hash = h; }, hashes[i]);
    await page.waitForTimeout(Number(wait));
    await page.screenshot({ path: `${out}/s${String(i + 1).padStart(2, "0")}.png` });
    const over = await page.evaluate((k) => {
      const s = document.querySelectorAll("section")[k];
      const st = s.querySelector(".stage").getBoundingClientRect();
      const foot = st.bottom - (90 * st.width) / 1920;
      const bad = [];
      const els = [...s.querySelectorAll(".at, .source, .margin")];
      for (const e of els) {
        const r = e.getBoundingClientRect();
        if (r.right > st.right + 1 || r.bottom > foot + 1 || r.top < st.top - 1) bad.push(`${e.className}|${e.textContent.slice(0, 24)}|${Math.round(r.right - st.right)},${Math.round(r.bottom - foot)}`);
      }
      const boxes = els.map((e) => [e, e.getBoundingClientRect()]);
      for (let a = 0; a < boxes.length; a++) for (let c = a + 1; c < boxes.length; c++) {
        const [x, y] = [boxes[a][1], boxes[c][1]];
        const w = Math.min(x.right, y.right) - Math.max(x.left, y.left);
        const h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
        if (w > 4 && h > 4) bad.push(`OVERLAP ${boxes[a][0].className}/${boxes[c][0].className} ${Math.round(w)}x${Math.round(h)}`);
      }
      return bad;
    }, i);
    if (over.length) console.log(i + 1, hashes[i], over);
  }
}
console.log("errors", [...new Set(errors)]);
await b.close();
