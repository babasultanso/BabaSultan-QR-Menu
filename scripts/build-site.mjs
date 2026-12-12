import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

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

console.log(
  `BUILD READY (_site/): ${staticFiles.length} root files + ${menuData.items.length} menu images + ${menuData.promotions.items.length} promo sets + QR SVG/PNG staged for ${siteConfig.siteUrl}`
);
