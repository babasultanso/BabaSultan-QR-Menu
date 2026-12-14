import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import jsQR from "jsqr";
import { PNG } from "pngjs";

const root = process.cwd();
const siteConfig = JSON.parse(readFileSync(resolve(root, "site-config.json"), "utf8"));
const localMenu = JSON.parse(readFileSync(resolve(root, "menu-data.json"), "utf8"));

const urlArg = process.argv.find((a) => a.startsWith("--url="));
const targetBaseUrl = (urlArg ? urlArg.slice("--url=".length) : siteConfig.siteUrl).replace(/\/+$/, "") + "/";
const strictPhase22 = process.argv.includes("--strict-phase22");

async function fetchStrict(path, expectedTypePattern) {
  const fullUrl = new URL(path, targetBaseUrl).toString();
  const res = await fetch(fullUrl, { redirect: "manual" });
  assert.ok(
    res.status < 300 || res.status >= 400,
    `Unexpected redirect from ${fullUrl} -> ${res.status} (${res.headers.get("location") || "unknown"})`
  );
  assert.equal(res.status, 200, `Expected HTTP 200 for ${fullUrl}, got ${res.status}`);
  if (expectedTypePattern) {
    const contentType = res.headers.get("content-type") || "";
    assert.match(contentType, expectedTypePattern, `Unexpected Content-Type for ${fullUrl}: ${contentType}`);
  }
  return { url: fullUrl, res };
}

console.log(`Running Baba Sultan Post-Deploy Health Check against: ${targetBaseUrl}`);

// 1. HTML entry + title + assets
const home = await fetchStrict("./", /text\/html/i);
const homeHtml = await home.res.text();
assert.match(homeHtml, /<title>Baba Sultan/i, "Home page missing Baba Sultan title");
assert.match(homeHtml, /\.\/assets\/js\/app\.js/, "Home page missing app.js reference");

// 2. menu-data.json matches approved counts & owner decisions
const menuFetch = await fetchStrict("./menu-data.json", /application\/json/i);
const liveMenu = await menuFetch.res.json();
assert.equal(liveMenu.categories.length, 6, "Live menu-data.json must have 6 categories");
assert.equal(liveMenu.items.length, 47, "Live menu-data.json must have 47 items");
assert.equal(liveMenu.promotions.items.length, 5, "Live menu-data.json must have 5 promotions");
assert.equal(liveMenu.promotions.enabled, localMenu.promotions.enabled, "Live promotions visibility flag must match the owner-controlled repository setting");
assert.equal(liveMenu.meta.contact.whatsappDisplay, localMenu.meta.contact.whatsappDisplay, "Live WhatsApp display mismatch");
assert.equal(liveMenu.meta.contact.whatsappNeedsOwnerConfirmation, false, "Live WhatsApp confirmation flag mismatch");

// 3. CSS & JS assets
await fetchStrict("./assets/css/style.css", /text\/css/i);
await fetchStrict("./assets/css/brand-refresh.css", /text\/css/i);
await fetchStrict("./assets/js/app.js", /javascript/i);
await fetchStrict("./assets/js/order-utils.js", /javascript/i);

// 4. Print page & QR SVG + PNG pixel decode
await fetchStrict("./qr-print.html", /text\/html/i);
const qrSvgFetch = await fetchStrict(siteConfig.qr.svgPath, /image\/svg\+xml/i);
const qrSvgText = await qrSvgFetch.res.text();
assert.match(qrSvgText, /<svg[^>]+>/i, "Live QR SVG invalid");

const qrPngFetch = await fetchStrict(siteConfig.qr.pngPath, /image\/png/i);
const qrPngBuf = Buffer.from(await qrPngFetch.res.arrayBuffer());
const parsed = PNG.sync.read(qrPngBuf);
const decoded = jsQR(new Uint8ClampedArray(parsed.data), parsed.width, parsed.height);
assert.ok(decoded, "Live QR PNG failed jsQR decode");
assert.equal(decoded.data, siteConfig.siteUrl, `Live QR PNG decoded to ${decoded.data}, expected ${siteConfig.siteUrl}`);

// 5. Optional Phase 2.2 central config check (enabled automatically after Phase 2.2 deploy)
const cfgUrl = new URL("./site-config.json", targetBaseUrl).toString();
const cfgRes = await fetch(cfgUrl, { redirect: "manual" });
if (strictPhase22 || cfgRes.status === 200) {
  assert.equal(cfgRes.status, 200, `Expected site-config.json HTTP 200 at ${cfgUrl}`);
  const liveCfg = await cfgRes.json();
  assert.equal(liveCfg.siteUrl, siteConfig.siteUrl, "Live site-config.json siteUrl mismatch");
}

// 6. All local images reachable (logo + 47 menu WebPs + 5 promo WebPs + gallery)
const imagePaths = [
  "./assets/images/baba-sultan-logo.webp",
  ...liveMenu.items.map((i) => i.image),
  ...liveMenu.promotions.items.flatMap((o) => [o.image, ...(o.imageGallery || []).map((g) => g.url)])
];

const BATCH = 10;
for (let i = 0; i < imagePaths.length; i += BATCH) {
  await Promise.all(imagePaths.slice(i, i + BATCH).map((p) => fetchStrict(p, /image\//i)));
}

console.log(
  `HEALTH CHECK PASSED (${targetBaseUrl}): HTML 200, JSON (6/47/5), CSS/JS, QR PNG decoded -> ${decoded.data}, ${imagePaths.length} images verified.`
);
