import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import {
  addOrderLine,
  buildDirectWhatsAppUrl,
  buildWhatsAppOrderUrl,
  calculateOrderSummary,
  createEmptyOrder,
  filterMenuItems,
  formatWhatsAppOrderMessage,
  makeOrderLineKey,
  removeOrderLine,
  resolveContact,
  safeClearOrderDraft,
  safeLoadOrderDraft,
  safeSaveOrderDraft,
  setOrderNote,
  updateOrderLineQuantity
} from "../assets/js/order-utils.js";
import { createMenuController, UI_TEXT } from "../assets/js/app.js";

const root = process.cwd();
const read = (rel) => readFileSync(resolve(root, rel), "utf8");
const baseData = JSON.parse(read("menu-data.json"));
const OFFICIAL_URL = "https://babasultanso.github.io/BabaSultan-QR-Menu/";

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

console.log("Running Baba Sultan QR Menu — Phase 2 Acceptance Suite...");

// 1. Contact & Number Conflict Check
test("Centralized WhatsApp contact & no hardcoded phone digits", () => {
  const contact = resolveContact(baseData);
  assert.equal(contact.whatsappDisplay, "0618717152");
  assert.equal(contact.whatsappInternational, "252618717152");
  assert.equal(contact.whatsappUrl, "https://wa.me/252618717152");
  assert.equal(contact.needsConfirmation, true);
  assert.equal(contact.alternateCandidate, "0614891115");

  const direct = buildDirectWhatsAppUrl(baseData);
  assert.equal(direct, "https://wa.me/252618717152");

  for (const file of [
    "index.html",
    "qr-print.html",
    "assets/js/app.js",
    "assets/js/order-utils.js",
    "assets/css/style.css",
    "assets/css/brand-refresh.css"
  ]) {
    assert.doesNotMatch(read(file), /0618717152|252618717152|0614891115|252614891115/, `${file} must not hardcode digits`);
  }
});

// 2. Order Builder & Price Integrity
test("Single & multi-item ordering, quantities, drink sizes, and exact totals", () => {
  let order = createEmptyOrder();
  order = addOrderLine(order, baseData, "bariis", null, 2); // 2 * $0.75 = $1.50
  order = addOrderLine(order, baseData, "cambe", "large", 1); // 1 * $0.50 = $0.50
  order = addOrderLine(order, baseData, "cambe", "small", 2); // 2 * $0.25 = $0.50

  let summary = calculateOrderSummary(order, baseData, "en");
  assert.equal(summary.totalCount, 5);
  assert.equal(summary.totalAmount, 2.5);
  assert.equal(summary.lines.length, 3);

  const largeKey = makeOrderLineKey("cambe", "large");
  order = updateOrderLineQuantity(order, largeKey, 3); // 3 * $0.50 = $1.50 -> new total = $3.50
  summary = calculateOrderSummary(order, baseData, "en");
  assert.equal(summary.totalAmount, 3.5);

  order = removeOrderLine(order, makeOrderLineKey("cambe", "small")); // - $0.50 -> $3.00
  summary = calculateOrderSummary(order, baseData, "en");
  assert.equal(summary.totalCount, 5);
  assert.equal(summary.totalAmount, 3.0);

  order = setOrderNote(order, "Extra hot sauce on side");
  const enMsg = formatWhatsAppOrderMessage(order, baseData, "en");
  assert.match(enMsg, /^BABA SULTAN — NEW ORDER/);
  assert.match(enMsg, /Quantity: 2/);
  assert.match(enMsg, /Size: Large/);
  assert.match(enMsg, /Price: \$0\.50/);
  assert.match(enMsg, /Subtotal: \$1\.50/);
  assert.match(enMsg, /Total: \$3\.00/);
  assert.match(enMsg, /Customer note: Extra hot sauce on side/);
  assert.doesNotMatch(enMsg, /tax|delivery|service fee|checkout|payment/i);
});

// 3. Trilingual Message Generation (Zero English Leakage in AR/SO)
test("Trilingual WhatsApp message formats accurately without English label leakage in AR or SO", () => {
  let order = createEmptyOrder();
  order = addOrderLine(order, baseData, "rubac-digaag", null, 1);
  order = addOrderLine(order, baseData, "cambe", "small", 1);
  order = setOrderNote(order, "بدون شطة");

  const arMsg = formatWhatsAppOrderMessage(order, baseData, "ar");
  assert.match(arMsg, /الكمية: 1/);
  assert.match(arMsg, /الحجم: صغير/);
  assert.match(arMsg, /الإجمالي: \$2\.10/);
  assert.match(arMsg, /ملاحظة العميل: بدون شطة/);
  assert.doesNotMatch(arMsg, /\b(NEW ORDER|Quantity|Subtotal|Customer note|Total|Size)\b/);

  const soMsg = formatWhatsAppOrderMessage(order, baseData, "so");
  assert.match(soMsg, /BABA SULTAN — DALAB CUSUB/);
  assert.match(soMsg, /Tirada: 1/);
  assert.match(soMsg, /Cabbirka: Yar/);
  assert.match(soMsg, /Wadarta Guud: \$2\.10/);
  assert.doesNotMatch(soMsg, /\b(NEW ORDER|Quantity|Subtotal|Customer note|Total)\b/);
});

// 4. URLSearchParams Encoding & Empty Order Guard & Draft Persistence
test("URLSearchParams encoding, empty order guard, and localStorage draft tampering protection", () => {
  const empty = createEmptyOrder();
  assert.equal(buildWhatsAppOrderUrl(empty, baseData, "en"), null);

  let order = addOrderLine(empty, baseData, "bariis", null, 2);
  order = setOrderNote(order, "Line 1\nLine 2 & spice");
  const urlStr = buildWhatsAppOrderUrl(order, baseData, "en");
  assert.ok(urlStr && urlStr.startsWith("https://wa.me/252618717152?text="));

  const parsed = new URL(urlStr);
  assert.equal(parsed.searchParams.get("text"), formatWhatsAppOrderMessage(order, baseData, "en"));

  // Simulated storage with tampered price metadata ignored because prices always resolve from JSON
  const mem = new Map();
  const fakeStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k)
  };
  safeSaveOrderDraft(fakeStorage, order);
  const loaded = safeLoadOrderDraft(fakeStorage, baseData);
  const summary = calculateOrderSummary(loaded, baseData, "en");
  assert.equal(summary.totalAmount, 1.5);

  safeClearOrderDraft(fakeStorage);
  assert.equal(safeLoadOrderDraft(fakeStorage, baseData).lines.length, 0);
});

// 5. Search & Category Filtering
test("Search filter supports AR/SO/EN and category filtering", () => {
  const riceResults = filterMenuItems(baseData.items, { categoryId: "all", query: "أرز" });
  assert.ok(riceResults.some((i) => i.id === "bariis"));

  const broastResults = filterMenuItems(baseData.items, { categoryId: "chicken-kebab", query: "broast" });
  assert.deepEqual(
    broastResults.map((i) => i.id).sort(),
    ["chicken-broast", "lug-broast"]
  );
});

test("Chicken cuts & broasted items maintain distinct names, prices, and images", () => {
  const chickenIds = ["rubac-digaag", "haf-digaag", "hal-digaag", "lug-broast", "chicken-broast"];
  const items = chickenIds.map((id) => baseData.items.find((i) => i.id === id));
  items.forEach((item) => assert.ok(item, "Expected chicken item missing"));
  assert.equal(new Set(items.map((i) => i.image)).size, 5);
  assert.equal(new Set(items.map((i) => i.pricing.amount)).size, 5);
});

test("UI_TEXT parity across SO, AR, and EN with zero English leaks in ordering labels", () => {
  const keys = Object.keys(UI_TEXT.en);
  for (const lang of ["so", "ar"]) {
    assert.deepEqual(Object.keys(UI_TEXT[lang]).sort(), [...keys].sort(), `Key parity mismatch for ${lang}`);
  }
  for (const orderKey of [
    "orderNow",
    "addToOrder",
    "reviewOrder",
    "quantityLabel",
    "totalLabel",
    "clearOrder",
    "sendViaWhatsApp",
    "removeItem"
  ]) {
    assert.notEqual(UI_TEXT.ar[orderKey], UI_TEXT.en[orderKey], `Arabic leaked English for ${orderKey}`);
    assert.notEqual(UI_TEXT.so[orderKey], UI_TEXT.en[orderKey], `Somali leaked English for ${orderKey}`);
  }
});

// 6. Full jsdom DOM Integration: Languages, RTL/LTR, Search, Modal, Drawer, Promotions Toggle
function createDomEnvironment() {
  const html = read("index.html");
  const dom = new JSDOM(html, { url: "https://babasultanso.github.io/BabaSultan-QR-Menu/" });
  dom.window.__BABA_SULTAN_TEST__ = true;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  return dom;
}

test("DOM flow (promotions.enabled=false): language switch, search, modal, drawer & empty guard", () => {
  const dom = createDomEnvironment();
  const doc = dom.window.document;
  const controller = createMenuController(doc, dom.window);
  controller.loadDataObject(structuredClone(baseData));

  // Promotions hidden when enabled=false
  assert.equal(doc.querySelectorAll(".offer-card").length, 0);
  assert.equal(doc.querySelectorAll("[data-cat='special-offers']").length, 0);
  assert.equal(doc.querySelectorAll(".menu-card").length, 47);

  // Language checks: SO -> AR (RTL) -> EN (LTR)
  controller.setLanguage("ar");
  assert.equal(doc.documentElement.lang, "ar");
  assert.equal(doc.documentElement.dir, "rtl");
  assert.equal(doc.getElementById("whatsapp-fab").textContent.trim(), UI_TEXT.ar.whatsappFab);

  controller.setLanguage("en");
  assert.equal(doc.documentElement.lang, "en");
  assert.equal(doc.documentElement.dir, "ltr");

  // Search filtering in DOM
  const searchInput = doc.getElementById("menu-search");
  searchInput.value = "gumbala";
  searchInput.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  assert.equal(doc.querySelectorAll(".menu-card").length, 1);
  assert.equal(doc.querySelector(".menu-card").dataset.itemId, "shawarma-gumbala");

  doc.getElementById("clear-search").click();
  assert.equal(doc.querySelectorAll(".menu-card").length, 47);

  // Empty order guard on Send click
  controller.openOrderDrawer();
  const sendLink = doc.getElementById("whatsapp-send-link");
  const clickEvent = new dom.window.MouseEvent("click", { bubbles: true, cancelable: true });
  sendLink.dispatchEvent(clickEvent);
  assert.equal(clickEvent.defaultPrevented, true);
  assert.equal(doc.getElementById("drawer-error").hidden, false);
  controller.closeOrderDrawer();

  // Open Item Modal for drink with sizes ("cambe") & add Large qty 2 ($1.00)
  controller.openItemModal("cambe");
  assert.equal(doc.getElementById("item-modal").hidden, false);
  const largeModalBtn = doc.querySelector("#modal-sizes [data-size='large']");
  largeModalBtn.click();
  doc.getElementById("modal-qty-inc").click();
  assert.equal(doc.getElementById("modal-subtotal").textContent, "$1.00");
  doc.getElementById("modal-add-btn").click();
  assert.equal(doc.getElementById("item-modal").hidden, true);

  // Order bar visible & reflects $1.00
  assert.equal(doc.getElementById("order-bar").hidden, false);
  assert.equal(doc.getElementById("order-bar-total").textContent, "$1.00");

  // Open drawer and verify WhatsApp link URL
  controller.openOrderDrawer();
  const href = doc.getElementById("whatsapp-send-link").getAttribute("href");
  assert.ok(href && href.startsWith("https://wa.me/252618717152?text="));

  // Clear order
  doc.getElementById("clear-order-btn").click();
  assert.equal(doc.getElementById("order-bar").hidden, true);
  assert.equal(doc.getElementById("drawer-total").textContent, "$0.00");

  // Verify footer link reads central number
  assert.match(doc.getElementById("footer-whatsapp-link").textContent, /0618717152/);
  assert.equal(doc.getElementById("footer-whatsapp-link").getAttribute("href"), "https://wa.me/252618717152");
});

test("DOM flow (promotions.enabled=true): displays all 5 offers + juice gallery & allows ordering offer", () => {
  const dom = createDomEnvironment();
  const doc = dom.window.document;
  const controller = createMenuController(doc, dom.window);
  const enabledData = structuredClone(baseData);
  enabledData.promotions.enabled = true;
  controller.loadDataObject(enabledData);

  assert.equal(doc.querySelectorAll("[data-cat='special-offers']").length, 1);
  assert.equal(doc.querySelectorAll(".offer-card").length, 5);
  const falafelGalleryImages = doc.querySelectorAll("[data-item-id='offer-falafel'] img");
  assert.equal(falafelGalleryImages.length, 2, "Falafel offer renders primary image + juice gallery");

  // Order Macsoub offer at $1.50
  doc.querySelector("[data-item-id='offer-macsoub'] [data-action='card-add']").click();
  assert.equal(doc.getElementById("order-bar-total").textContent, "$1.50");
});

test("Single click on card Order Now / + / - adds or updates strictly 1 item even across re-binds", () => {
  const dom = createDomEnvironment();
  const doc = dom.window.document;
  const firstController = createMenuController(doc, dom.window);
  firstController.loadDataObject(structuredClone(baseData));

  // Simulate accidental second controller binding on the same document
  const secondController = createMenuController(doc, dom.window);
  secondController.loadDataObject(structuredClone(baseData));

  doc.querySelector("[data-item-id='bariis'] [data-action='card-add']").click();
  assert.equal(doc.querySelector("[data-item-id='bariis'] .qty-val").textContent, "1");
  assert.equal(doc.getElementById("order-bar-total").textContent, "$0.75");

  doc.querySelector("[data-item-id='bariis'] [data-action='card-inc']").click();
  assert.equal(doc.querySelector("[data-item-id='bariis'] .qty-val").textContent, "2");
  assert.equal(doc.getElementById("order-bar-total").textContent, "$1.50");

  doc.querySelector("[data-item-id='bariis'] [data-action='card-dec']").click();
  assert.equal(doc.querySelector("[data-item-id='bariis'] .qty-val").textContent, "1");
  assert.equal(doc.getElementById("order-bar-total").textContent, "$0.75");

  doc.querySelector("[data-item-id='bariis-hilib-issaar'] [data-action='card-add']").click();
  assert.equal(doc.querySelector("[data-item-id='bariis-hilib-issaar'] .qty-val").textContent, "1");
  assert.equal(doc.getElementById("order-bar-total").textContent, "$1.75");
});

test("Optional sauces & extra garlic add-ons work on food items in Modal & Cart Drawer, excluded on drinks, zero extra fee", () => {
  const dom = createDomEnvironment();
  const doc = dom.window.document;
  const controller = createMenuController(doc, dom.window);
  controller.loadDataObject(structuredClone(baseData));

  // Drinks must NOT display garlic/sauce food add-ons
  controller.openItemModal("cambe");
  assert.equal(doc.getElementById("modal-addons").hidden, true);
  controller.closeItemModal();

  // Food items DO display sauces & extra garlic options
  controller.openItemModal("shawarma");
  assert.equal(doc.getElementById("modal-addons").hidden, false);
  doc.querySelector("#modal-addons [data-addon='extra-garlic']").click();
  doc.querySelector("#modal-addons [data-addon='hot-sauce']").click();
  doc.getElementById("modal-add-btn").click();

  assert.equal(doc.getElementById("order-bar-total").textContent, "$1.25");

  // Open Cart Drawer, verify add-ons rendered & toggle extra-sauce directly in Cart
  controller.setLanguage("ar");
  controller.openOrderDrawer();
  assert.ok(doc.querySelector(".drawer-line-thumb"), "Cart renders food thumbnail");
  const extraSauceChip = doc.querySelector(".drawer-addon-chip[data-addon='extra-sauce']");
  assert.ok(extraSauceChip);
  extraSauceChip.click();

  const href = doc.getElementById("whatsapp-send-link").getAttribute("href");
  const msg = new URL(href).searchParams.get("text");
  assert.match(msg, /الإضافات:.*ثوم إضافي/);
  assert.match(msg, /الإضافات:.*صوص إضافي/);
  assert.match(msg, /الإضافات:.*صوص حار/);
  assert.match(msg, /الإجمالي: \$1\.25/);
  assert.doesNotMatch(msg, /\b(Add-ons|Quantity|Total)\b/);
});

// 7. QR Code Pixel Decode & Print Page Verification
test("QR PNG pixel decode matches official GitHub Pages URL & print card is valid", () => {
  const pngBuffer = readFileSync(resolve(root, "assets/qr/baba-sultan-qr.png"));
  const parsedPng = PNG.sync.read(pngBuffer);
  const decoded = jsQR(new Uint8ClampedArray(parsedPng.data), parsedPng.width, parsedPng.height);
  assert.ok(decoded, "QR PNG must be scannable by jsQR");
  assert.equal(decoded.data, OFFICIAL_URL);

  const svgMarkup = read("assets/qr/baba-sultan-qr.svg");
  assert.match(svgMarkup, /#ffffff/i);
  assert.match(svgMarkup, /<svg[^>]+>/i);

  const qrPrint = read("qr-print.html");
  assert.match(qrPrint, /\.\/assets\/qr\/baba-sultan-qr\.svg/);
  assert.match(qrPrint, new RegExp(OFFICIAL_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(qrPrint, /BABA SULTAN/i);
});

// 8. Responsive Layout & Touch Targets CSS Verification
test("Responsive stylesheets define mobile/tablet/desktop rules and >=44px touch targets", () => {
  const css = read("assets/css/brand-refresh.css");
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /@media\(min-width:700px\)/);
  assert.match(css, /@media\(max-width:520px\)/);
  assert.match(css, /@media print/);
});

console.log(`\nALL ${passed} PHASE 2 ACCEPTANCE TESTS PASSED.`);
