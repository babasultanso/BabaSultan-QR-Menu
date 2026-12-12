import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import QRCode from "qrcode";

export function loadSiteConfig(rootDir = process.cwd()) {
  const configPath = resolve(rootDir, "site-config.json");
  assert.ok(existsSync(configPath), `Missing site-config.json at ${configPath}`);
  const cfg = JSON.parse(readFileSync(configPath, "utf8"));
  assert.ok(typeof cfg.siteUrl === "string" && /^https:\/\/.+/.test(cfg.siteUrl), "site-config.json must define a valid https:// siteUrl");
  assert.doesNotMatch(cfg.siteUrl, /menu-data\.json|[?&](v|ver|version|updated|item)=/i, "siteUrl must remain independent from menu-data.json and menu versions");
  assert.ok(cfg.qr?.svgPath && cfg.qr?.pngPath, "site-config.json must define qr.svgPath and qr.pngPath");
  return cfg;
}

export function decodeQrPngBuffer(pngBuffer) {
  const parsedPng = PNG.sync.read(pngBuffer);
  const decoded = jsQR(new Uint8ClampedArray(parsedPng.data), parsedPng.width, parsedPng.height);
  return {
    data: decoded ? decoded.data : null,
    width: parsedPng.width,
    height: parsedPng.height
  };
}

export function verifyQrAssets(rootDir = process.cwd()) {
  const cfg = loadSiteConfig(rootDir);
  const svgPath = resolve(rootDir, cfg.qr.svgPath);
  const pngPath = resolve(rootDir, cfg.qr.pngPath);
  const printPath = resolve(rootDir, "qr-print.html");
  const errors = [];

  if (!existsSync(svgPath)) {
    errors.push(`Missing QR SVG file: ${cfg.qr.svgPath}`);
  }
  if (!existsSync(pngPath)) {
    errors.push(`Missing QR PNG file: ${cfg.qr.pngPath}`);
  }

  let svgMarkup = "";
  if (existsSync(svgPath)) {
    svgMarkup = readFileSync(svgPath, "utf8");
    if (!/<svg[^>]+>/i.test(svgMarkup)) errors.push("QR SVG does not contain valid <svg> markup");
    if (!/#ffffff/i.test(svgMarkup)) errors.push("QR SVG must include #ffffff background quiet zone");
    if (!/#000000/i.test(svgMarkup)) errors.push("QR SVG must include #000000 foreground modules");
  }

  let decodedUrl = null;
  let width = 0;
  let height = 0;
  if (existsSync(pngPath)) {
    const decoded = decodeQrPngBuffer(readFileSync(pngPath));
    decodedUrl = decoded.data;
    width = decoded.width;
    height = decoded.height;
    if (!decodedUrl) {
      errors.push("QR PNG failed pixel decoding via jsQR");
    } else if (decodedUrl !== cfg.siteUrl) {
      errors.push(`QR PNG decodes to ${decodedUrl}, which does not match site-config.json siteUrl ${cfg.siteUrl}`);
    }
    if (width < 1200 || height < 1200) {
      errors.push(`QR PNG dimensions (${width}x${height}) must be at least 1200x1200`);
    }
  }

  if (existsSync(printPath)) {
    const printHtml = readFileSync(printPath, "utf8");
    if (!printHtml.includes("./site-config.json")) {
      errors.push("qr-print.html must load site-config.json dynamically");
    }
    if (!printHtml.includes(cfg.siteUrl)) {
      errors.push(`qr-print.html fallback URL does not match ${cfg.siteUrl}`);
    }
    if (!printHtml.includes(cfg.qr.svgPath) || !printHtml.includes(cfg.qr.pngPath)) {
      errors.push("qr-print.html must reference configured SVG and PNG paths");
    }
  }

  return {
    valid: errors.length === 0,
    siteUrl: cfg.siteUrl,
    decodedUrl,
    width,
    height,
    svgBytes: svgMarkup.length,
    svgPath: cfg.qr.svgPath,
    pngPath: cfg.qr.pngPath,
    errors
  };
}

export function updateQrPrintHtml(rootDir, cfg) {
  const printPath = resolve(rootDir, "qr-print.html");
  if (!existsSync(printPath)) return false;
  let html = readFileSync(printPath, "utf8");
  const nextHtml = html
    .replace(/(<p class="qr-print-url" id="qr-print-url">)[^<]*(<\/p>)/, `$1${cfg.siteUrl}$2`)
    .replace(/(alt="QR code linking to )[^"]*(")/, `$1${cfg.siteUrl}$2`)
    .replace(/(id="qr-code-img"[^>]*\ssrc=")[^"]*(")/, `$1${cfg.qr.svgPath}$2`)
    .replace(/(id="download-svg-link"[^>]*\shref=")[^"]*(")/, `$1${cfg.qr.svgPath}$2`)
    .replace(/(id="download-png-link"[^>]*\shref=")[^"]*(")/, `$1${cfg.qr.pngPath}$2`);
  if (nextHtml !== html) {
    writeFileSync(printPath, nextHtml, "utf8");
    return true;
  }
  return false;
}

export function buildUrlChangeReport({ previousUrl, newUrl, width, height, svgPath, pngPath }) {
  return [
    "# Baba Sultan QR URL Change Report",
    "",
    "## Action Required: Reprint Physical QR Cards",
    "",
    `- **Previous QR Target**: \`${previousUrl || "none"}\``,
    `- **New Official Site URL**: \`${newUrl}\``,
    `- **Status**: Old printed QR codes are NO LONGER valid for the new URL and must be reprinted.`,
    `- **Regenerated Assets**:`,
    `  - SVG: \`${svgPath}\``,
    `  - PNG: \`${pngPath}\` (${width}x${height}px, pixel-verified via jsQR)`,
    `- **Updated Print Page**: \`qr-print.html\` synced to \`${newUrl}\``
  ].join("\n") + "\n";
}

export async function syncQrAssets({ rootDir = process.cwd(), force = false, writeChangeReport = false } = {}) {
  const cfg = loadSiteConfig(rootDir);
  const svgPath = resolve(rootDir, cfg.qr.svgPath);
  const pngPath = resolve(rootDir, cfg.qr.pngPath);

  let previousDecodedUrl = null;
  let existingValidForSiteUrl = false;
  let existingWidth = 0;
  let existingHeight = 0;

  if (existsSync(pngPath) && existsSync(svgPath)) {
    try {
      const existingDecoded = decodeQrPngBuffer(readFileSync(pngPath));
      previousDecodedUrl = existingDecoded.data;
      existingWidth = existingDecoded.width;
      existingHeight = existingDecoded.height;
      const existingSvg = readFileSync(svgPath, "utf8");
      if (
        previousDecodedUrl === cfg.siteUrl &&
        existingWidth >= 1200 &&
        existingHeight >= 1200 &&
        /<svg[^>]+>/i.test(existingSvg) &&
        /#ffffff/i.test(existingSvg)
      ) {
        existingValidForSiteUrl = true;
      }
    } catch (_) {
      existingValidForSiteUrl = false;
    }
  }

  if (existingValidForSiteUrl && !force) {
    const printUpdated = updateQrPrintHtml(rootDir, cfg);
    return {
      action: "unchanged",
      reprintRequired: false,
      urlChanged: false,
      siteUrl: cfg.siteUrl,
      previousDecodedUrl,
      width: existingWidth,
      height: existingHeight,
      printUpdated
    };
  }

  const urlChanged = Boolean(previousDecodedUrl && previousDecodedUrl !== cfg.siteUrl);
  const level = cfg.qr.errorCorrectionLevel === "H" ? "H" : "Q";
  const margin = Math.max(4, Number(cfg.qr.margin) || 4);
  const pngWidth = Math.max(1200, Number(cfg.qr.pngWidth) || 1200);
  const dark = cfg.qr.foreground || "#000000";
  const light = cfg.qr.background || "#ffffff";

  mkdirSync(dirname(svgPath), { recursive: true });
  mkdirSync(dirname(pngPath), { recursive: true });

  const svgMarkup = await QRCode.toString(cfg.siteUrl, {
    type: "svg",
    errorCorrectionLevel: level,
    margin,
    color: { dark, light }
  });
  writeFileSync(svgPath, svgMarkup, "utf8");

  await QRCode.toFile(pngPath, cfg.siteUrl, {
    errorCorrectionLevel: level,
    margin,
    width: pngWidth,
    color: { dark, light }
  });

  const decoded = decodeQrPngBuffer(readFileSync(pngPath));
  assert.ok(decoded.data, "Generated PNG QR code failed pixel-level decoding with jsQR");
  assert.equal(decoded.data, cfg.siteUrl, "Decoded QR URL does not match site-config.json siteUrl");
  assert.ok(decoded.width >= 1200 && decoded.height >= 1200, "PNG QR resolution must be >= 1200x1200");
  assert.match(svgMarkup, /<svg[^>]+>/i, "Generated SVG file must contain valid <svg> markup");
  assert.match(svgMarkup, /#ffffff/i, "Generated SVG must explicitly paint white background quiet zone");

  const printUpdated = updateQrPrintHtml(rootDir, cfg);
  let changeReport = null;
  if (urlChanged) {
    changeReport = buildUrlChangeReport({
      previousUrl: previousDecodedUrl,
      newUrl: cfg.siteUrl,
      width: decoded.width,
      height: decoded.height,
      svgPath: cfg.qr.svgPath,
      pngPath: cfg.qr.pngPath
    });
    if (writeChangeReport) {
      writeFileSync(resolve(rootDir, "QR_CHANGE_REPORT.md"), changeReport, "utf8");
    }
  }

  return {
    action: urlChanged ? "regenerated-url-change" : "generated",
    reprintRequired: urlChanged,
    urlChanged,
    siteUrl: cfg.siteUrl,
    previousDecodedUrl,
    width: decoded.width,
    height: decoded.height,
    svgBytes: svgMarkup.length,
    printUpdated,
    changeReport
  };
}

const isCli = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isCli) {
  const args = new Set(process.argv.slice(2));
  const result = await syncQrAssets({
    force: args.has("--force"),
    writeChangeReport: true
  });
  if (result.action === "unchanged") {
    console.log(
      `CASE A (QR PERMANENT): Existing QR already encodes ${result.siteUrl} (${result.width}x${result.height}px). No regeneration or reprint needed.`
    );
  } else if (result.urlChanged) {
    console.log(
      `CASE B (SITE URL CHANGED): ${result.previousDecodedUrl} -> ${result.siteUrl}. Regenerated SVG & PNG (${result.width}x${result.height}px), updated qr-print.html, and wrote QR_CHANGE_REPORT.md. REPRINT REQUIRED.`
    );
  } else {
    console.log(
      `QR GENERATED & VERIFIED: ${result.siteUrl} -> SVG (${result.svgBytes} bytes), PNG (${result.width}x${result.height}px)`
    );
  }
}
