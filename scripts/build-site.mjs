import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";
import { createMenuController } from "../assets/js/app.js";

const root = process.cwd();
const outDir = resolve(root, "_site");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const staticFiles = [
  "index.html",
  "qr-print.html",
  "image-credits.html",
  "menu-data.json",
  "site-config.json"
];

for (const file of staticFiles) {
  const src = resolve(root, file);
  assert.ok(existsSync(src), `Missing static file required for build: ${file}`);
  cpSync(src, resolve(outDir, file));
}

const assetsSrc = resolve(root, "assets");
assert.ok(existsSync(assetsSrc), "Missing assets/ directory");
cpSync(assetsSrc, resolve(outDir, "assets"), { recursive: true });
writeFileSync(resolve(outDir, ".nojekyll"), "", "utf8");

// Verify build output contains all menu/promo/QR assets and zero dev-only dependencies
const menuData = JSON.parse(readFileSync(resolve(outDir, "menu-data.json"), "utf8"));
const siteConfig = JSON.parse(readFileSync(resolve(outDir, "site-config.json"), "utf8"));

assert.ok(!existsSync(resolve(outDir, "node_modules")), "_site must not contain node_modules");
assert.ok(existsSync(resolve(outDir, siteConfig.qr.svgPath)), "_site missing QR SVG");
assert.ok(existsSync(resolve(outDir, siteConfig.qr.pngPath)), "_site missing QR PNG");
assert.ok(existsSync(resolve(outDir, "assets/images/baba-sultan-logo.webp")), "_site missing brand logo");

for (const item of menuData.items) {
  assert.ok(existsSync(resolve(outDir, item.image)), `_site missing menu image: ${item.image}`);
}
for (const offer of menuData.promotions.items) {
  assert.ok(existsSync(resolve(outDir, offer.image)), `_site missing promotion image: ${offer.image}`);
  for (const extra of offer.imageGallery || []) {
    assert.ok(existsSync(resolve(outDir, extra.url)), `_site missing promotion gallery image: ${extra.url}`);
  }
}

// Pre-render the approved menu into the static HTML so first paint already has
// its final content geometry. The browser hydrates this exact data instead of
// replacing a small loading panel with the full catalog after an async fetch.
const indexPath = resolve(outDir, "index.html");
const prerenderDom = new JSDOM(readFileSync(indexPath, "utf8"), { url: siteConfig.siteUrl });
const prerenderDocument = prerenderDom.window.document;
const prerenderController = createMenuController(prerenderDocument, prerenderDom.window);
prerenderController.loadDataObject(menuData);

const renderedCards = [...prerenderDocument.querySelectorAll("#menu-content .menu-card")];
assert.equal(renderedCards.length, menuData.items.length, "Pre-rendered menu card count must match approved menu data");
assert.equal(prerenderDocument.querySelectorAll("#menu-content .offer-card").length, 0, "Hidden promotions must remain absent from pre-rendered menu");
assert.equal(prerenderDocument.querySelector("#menu-content .loading-state"), null, "Production HTML must not retain the loading placeholder");

const embeddedMenuData = prerenderDocument.createElement("script");
embeddedMenuData.id = "menu-data";
embeddedMenuData.type = "application/json";
embeddedMenuData.textContent = JSON.stringify(menuData).replace(/</g, "\\u003c");
const moduleScript = prerenderDocument.querySelector('script[type="module"][src*="app.js"]');
if (moduleScript) moduleScript.before(embeddedMenuData);
else prerenderDocument.head.append(embeddedMenuData);

writeFileSync(indexPath, prerenderDom.serialize(), "utf8");
prerenderDom.window.close();

console.log(
  `BUILD READY (_site/): ${staticFiles.length} root files + ${menuData.items.length} menu images + ${menuData.promotions.items.length} promo sets + QR SVG/PNG staged for ${siteConfig.siteUrl}`
);
