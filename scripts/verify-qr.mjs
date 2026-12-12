import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadSiteConfig, verifyQrAssets } from "./generate-qr.mjs";

const root = process.cwd();
const cfg = loadSiteConfig(root);
const verification = verifyQrAssets(root);

assert.equal(
  verification.valid,
  true,
  `QR verification failed:\n - ${verification.errors.join("\n - ")}`
);

// Ensure JS modules do not hardcode the operational site URL outside site-config.json
const jsFiles = [
  "assets/js/app.js",
  "assets/js/order-utils.js",
  "scripts/generate-qr.mjs",
  "scripts/verify-qr.mjs",
  "scripts/validate-menu.mjs",
  "scripts/test-phase2.mjs",
  "scripts/test-qr-stability.mjs",
  "scripts/health-check.mjs",
  "scripts/build-site.mjs"
];

for (const rel of jsFiles) {
  const abs = resolve(root, rel);
  if (!existsSync(abs)) continue;
  const source = readFileSync(abs, "utf8");
  assert.ok(
    !source.includes(cfg.siteUrl),
    `${rel} must read siteUrl from site-config.json instead of hardcoding ${cfg.siteUrl}`
  );
}

console.log(
  `PASS QR VERIFY: ${verification.decodedUrl} | PNG ${verification.width}x${verification.height}px | SVG ${verification.svgBytes} bytes | Central source: site-config.json`
);
