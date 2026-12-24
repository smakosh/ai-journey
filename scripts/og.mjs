import { chromium } from "@playwright/test";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1200, height: 675 }, deviceScaleFactor: 1 });
await p.goto(`${process.argv[2] ?? "http://127.0.0.1:4817/"}#line`, { waitUntil: "networkidle" });
await p.addStyleTag({ content: ".bar{display:none!important}" });
await p.waitForTimeout(6500);
await p.screenshot({ path: "public/og.png", clip: { x: 0, y: 0, width: 1200, height: 630 } });
await b.close();
