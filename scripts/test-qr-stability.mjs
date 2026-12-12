import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";
import { createMenuController } from "../assets/js/app.js";
import { decodeQrPngBuffer, loadSiteConfig, syncQrAssets, verifyQrAssets } from "./generate-qr.mjs";

const root = process.cwd();
const sha256 = (filePath) => createHash("sha256").update(readFileSync(filePath)).digest("hex");

let passed = 0;
async function testAsync(name, fn) {
  await fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

console.log("Running Baba Sultan QR Menu — Phase 2.2 QR Permanence & Stability Tests...");

const siteConfig = loadSiteConfig(root);
const baseMenu = JSON.parse(readFileSync(resolve(root, "menu-data.json"), "utf8"));
const indexHtml = readFileSync(resolve(root, "index.html"), "utf8");

function makeTempWorkspace() {
  const dir = mkdtempSync(resolve(tmpdir(), "baba-sultan-qr-stability-"));
  cpSync(resolve(root, "site-config.json"), resolve(dir, "site-config.json"));
  cpSync(resolve(root, "menu-data.json"), resolve(dir, "menu-data.json"));
  cpSync(resolve(root, "qr-print.html"), resolve(dir, "qr-print.html"));
  mkdirSync(resolve(dir, "assets/qr"), { recursive: true });
  cpSync(resolve(root, "assets/qr/baba-sultan-qr.svg"), resolve(dir, "assets/qr/baba-sultan-qr.svg"));
  cpSync(resolve(root, "assets/qr/baba-sultan-qr.png"), resolve(dir, "assets/qr/baba-sultan-qr.png"));
  const baastoImage = baseMenu.items.find((item) => item.id === "baasto")?.image;
  if (!baastoImage?.startsWith("./")) throw new Error("Baasto must use a local relative image path for the QR stability fixture.");
  const fixtureRelativePath = "assets/images/menu/baasto-qr-stability-fixture.webp";
  mkdirSync(resolve(dir, "assets/images/menu"), { recursive: true });
  cpSync(resolve(root, baastoImage.slice(2)), resolve(dir, fixtureRelativePath));
  return dir;
}

function renderMenuAtOfficialUrl(menuObj) {
  const dom = new JSDOM(indexHtml, { url: siteConfig.siteUrl });
  dom.window.__BABA_SULTAN_TEST__ = true;
  const ctrl = createMenuController(dom.window.document, dom.window);
  ctrl.loadDataObject(menuObj);
  return { dom, doc: dom.window.document, ctrl };
}

const tempDir = makeTempWorkspace();

try {
  const pngFile = resolve(tempDir, siteConfig.qr.pngPath);
  const svgFile = resolve(tempDir, siteConfig.qr.svgPath);
  const initialPngHash = sha256(pngFile);
  const initialSvgHash = sha256(svgFile);

  const menuMutations = [
    [
      "Case A.1: Changing an item name does NOT alter QR",
      (m) => {
        const bariis = m.items.find((i) => i.id === "bariis");
        bariis.name.en = "Spiced Basmati Rice";
      },
      ({ doc, ctrl }) => {
        ctrl.setLanguage("en");
        assert.match(doc.querySelector("[data-item-id='bariis']").textContent, /Spiced Basmati Rice/);
      }
    ],
    [
      "Case A.2: Changing an item price does NOT alter QR",
      (m) => {
        const bariis = m.items.find((i) => i.id === "bariis");
        bariis.pricing.amount = 1.1;
      },
      (doc) => assert.match(doc.querySelector("[data-item-id='bariis']").textContent, /\$1\.10/)
    ],
    [
      "Case A.3: Adding a new menu item does NOT alter QR",
      (m) => {
        const clone = structuredClone(m.items[0]);
        clone.id = "bariis-special-test";
        clone.sourceName = "Bariis Special Test";
        clone.name = { ar: "أرز خاص", so: "Bariis Gaar ah", en: "Bariis Special Test" };
        m.items.push(clone);
      },
      (doc) => assert.equal(doc.querySelectorAll(".menu-card").length, 48)
    ],
    [
      "Case A.4: Removing a menu item does NOT alter QR",
      (m) => {
        m.items = m.items.filter((i) => i.id !== "ukun");
      },
      (doc) => assert.equal(doc.querySelectorAll(".menu-card").length, 46)
    ],
    [
      "Case A.5: Changing an item image path does NOT alter QR",
      (m) => {
        const baasto = m.items.find((i) => i.id === "baasto");
        baasto.image = "./assets/images/menu/baasto-qr-stability-fixture.webp";
      },
      (doc) => assert.match(doc.querySelector("[data-item-id='baasto'] img").getAttribute("src"), /baasto-qr-stability-fixture\.webp/)
    ],
    [
      "Case A.6: Toggling promotions.enabled (true/false) does NOT alter QR",
      (m) => {
        m.promotions.enabled = false;
      },
      (doc) => assert.equal(doc.querySelectorAll(".offer-card").length, 0)
    ],
    [
      "Case A.7: Changing item customization options does NOT alter QR",
      (m) => {
        const rubac = m.items.find((i) => i.id === "rubac-digaag");
        rubac.customization.groups[0].options.push({
          id: "extra-mild",
          label: { ar: "خفيف جداً", so: "Basbaas aad u yar", en: "Extra Mild" },
          additionalPrice: 0
        });
      },
      (doc) => assert.ok(doc.querySelector("[data-item-id='rubac-digaag'] .card-customize-btn"))
    ]
  ];

  for (const [label, mutate, assertDom] of menuMutations) {
    await testAsync(label, async () => {
      const mutatedMenu = structuredClone(baseMenu);
      mutate(mutatedMenu);
      writeFileSync(resolve(tempDir, "menu-data.json"), JSON.stringify(mutatedMenu, null, 2), "utf8");

      const syncResult = await syncQrAssets({ rootDir: tempDir });
      assert.equal(syncResult.action, "unchanged");
      assert.equal(syncResult.reprintRequired, false);
      assert.equal(sha256(pngFile), initialPngHash, "QR PNG bytes must stay identical");
      assert.equal(sha256(svgFile), initialSvgHash, "QR SVG bytes must stay identical");

      const decoded = decodeQrPngBuffer(readFileSync(pngFile));
      assert.equal(decoded.data, siteConfig.siteUrl);

      const { doc } = renderMenuAtOfficialUrl(mutatedMenu);
      assertDom(doc);
    });
  }

  await testAsync("Case A.8: Local QR assets continue to encode the official siteUrl", async () => {
    const verification = verifyQrAssets(tempDir);
    assert.equal(verification.valid, true);
    assert.equal(verification.decodedUrl, siteConfig.siteUrl);
  });

  await testAsync("Case B: Changing siteUrl detects mismatch, invalidates old QR, regenerates SVG/PNG, updates print page & flags reprint", async () => {
    const newUrl = "https://menu.babasultan.example/";
    const updatedCfg = structuredClone(siteConfig);
    updatedCfg.siteUrl = newUrl;
    writeFileSync(resolve(tempDir, "site-config.json"), JSON.stringify(updatedCfg, null, 2), "utf8");

    // Old QR is NOT valid for the new URL
    const preCheck = verifyQrAssets(tempDir);
    assert.equal(preCheck.valid, false, "Old QR must not be considered valid after siteUrl change");
    assert.equal(preCheck.decodedUrl, siteConfig.siteUrl);

    // Sync regenerates SVG/PNG, updates qr-print.html, and reports reprintRequired
    const regenResult = await syncQrAssets({ rootDir: tempDir, writeChangeReport: true });
    assert.equal(regenResult.action, "regenerated-url-change");
    assert.equal(regenResult.urlChanged, true);
    assert.equal(regenResult.reprintRequired, true);
    assert.notEqual(sha256(pngFile), initialPngHash, "New siteUrl must produce new QR PNG");

    const postCheck = verifyQrAssets(tempDir);
    assert.equal(postCheck.valid, true);
    assert.equal(postCheck.decodedUrl, newUrl);
    assert.ok(postCheck.width >= 1200 && postCheck.height >= 1200);

    const updatedPrintHtml = readFileSync(resolve(tempDir, "qr-print.html"), "utf8");
    assert.ok(updatedPrintHtml.includes(newUrl), "qr-print.html must update to new siteUrl");
    assert.ok(existsSync(resolve(tempDir, "QR_CHANGE_REPORT.md")), "Change report must be written on URL change");
  });
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}

console.log(`\nALL ${passed} QR PERMANENCE & STABILITY TESTS PASSED.`);
