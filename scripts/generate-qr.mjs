import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import QRCode from "qrcode";

export const OFFICIAL_MENU_URL = "https://babasultanso.github.io/BabaSultan-QR-Menu/";

const root = process.cwd();
const qrDir = resolve(root, "assets/qr");
const svgPath = resolve(qrDir, "baba-sultan-qr.svg");
const pngPath = resolve(qrDir, "baba-sultan-qr.png");

mkdirSync(qrDir, { recursive: true });

const svgMarkup = await QRCode.toString(OFFICIAL_MENU_URL, {
  type: "svg",
  errorCorrectionLevel: "Q",
  margin: 4,
  color: {
    dark: "#000000",
    light: "#ffffff"
  }
});

writeFileSync(svgPath, svgMarkup, "utf8");

await QRCode.toFile(pngPath, OFFICIAL_MENU_URL, {
  errorCorrectionLevel: "Q",
  margin: 4,
  width: 1200,
  color: {
    dark: "#000000",
    light: "#ffffff"
  }
});

const pngBuffer = readFileSync(pngPath);
const parsedPng = PNG.sync.read(pngBuffer);
const decoded = jsQR(new Uint8ClampedArray(parsedPng.data), parsedPng.width, parsedPng.height);

assert.ok(decoded, "Generated PNG QR code failed pixel-level decoding with jsQR");
assert.equal(decoded.data, OFFICIAL_MENU_URL, "Decoded QR URL does not match official GitHub Pages URL");
assert.ok(parsedPng.width >= 1000 && parsedPng.height >= 1000, "PNG QR resolution must be high-res (>=1000px)");
assert.match(svgMarkup, /<svg[^>]+>/i, "Generated SVG file must contain valid <svg> markup");
assert.match(svgMarkup, /#ffffff/i, "Generated SVG must explicitly paint white background quiet zone");

console.log(
  `QR GENERATED & VERIFIED: ${OFFICIAL_MENU_URL} -> SVG (${svgMarkup.length} bytes), PNG (${parsedPng.width}x${parsedPng.height}px)`
);
