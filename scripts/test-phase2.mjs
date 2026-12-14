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
  getCatalogEntry,
  getCustomizationGroups,
  makeOrderLineKey,
  normalizeCustomizations,
  removeOrderLine,
  resolveContact,
  safeClearOrderDraft,
  safeLoadOrderDraft,
  safeSaveOrderDraft,
  setOrderNote,
  updateOrderLineDetails,
  updateOrderLineQuantity
} from "../assets/js/order-utils.js";
import { createMenuController, UI_TEXT } from "../assets/js/app.js";

const root = process.cwd();
const read = (rel) => readFileSync(resolve(root, rel), "utf8");
const baseData = JSON.parse(read("menu-data.json"));
const siteConfig = JSON.parse(read("site-config.json"));
const OFFICIAL_URL = siteConfig.siteUrl;

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

console.log("Running Baba Sultan QR Menu — Phase 2 Acceptance Suite...");

// 1. Contact Confirmation & No Hardcoded Phone Digits Check
test("Confirmed WhatsApp contact (0618717152) & no hardcoded phone digits", () => {
  const contact = resolveContact(baseData);
  assert.equal(contact.whatsappDisplay, "0618717152");
  assert.equal(contact.whatsappInternational, "252618717152");
  assert.equal(contact.whatsappUrl, "https://wa.me/252618717152");
  assert.equal(contact.needsConfirmation, false);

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
    "saveChanges",
    "reviewOrder",
    "quantityLabel",
    "totalLabel",
    "clearOrder",
    "sendViaWhatsApp",
    "removeItem",
    "customizeItem",
    "freeOptionsHint",
    "editOptions"
  ]) {
    assert.notEqual(UI_TEXT.ar[orderKey], UI_TEXT.en[orderKey], `Arabic leaked English for ${orderKey}`);
    assert.notEqual(UI_TEXT.so[orderKey], UI_TEXT.en[orderKey], `Somali leaked English for ${orderKey}`);
  }
});

// 6. Full jsdom DOM Integration: Languages, RTL/LTR, Search, Modal, Drawer, Promotions Toggle
function createDomEnvironment() {
  const html = read("index.html");
  const dom = new JSDOM(html, { url: OFFICIAL_URL });
  dom.window.__BABA_SULTAN_TEST__ = true;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  return dom;
}

test("DOM flow (promotions.enabled=false toggle): language switch, search, modal, drawer & empty guard", () => {
  const dom = createDomEnvironment();
  const doc = dom.window.document;
  const controller = createMenuController(doc, dom.window);
  const disabledData = structuredClone(baseData);
  disabledData.promotions.enabled = false;
  controller.loadDataObject(disabledData);

  // Promotions hidden when explicitly set enabled=false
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

test("Pre-rendered production menu hydrates without replacing catalog markup or fetching JSON", () => {
  const dom = createDomEnvironment();
  const doc = dom.window.document;
  const prerenderController = createMenuController(doc, dom.window);
  prerenderController.loadDataObject(structuredClone(baseData));
  const originalMarkup = doc.getElementById("menu-content").innerHTML;

  const embeddedData = doc.createElement("script");
  embeddedData.id = "menu-data";
  embeddedData.type = "application/json";
  embeddedData.textContent = JSON.stringify(baseData);
  doc.head.append(embeddedData);
  dom.window.fetch = () => {
    throw new Error("Hydration must use embedded build data instead of fetching menu-data.json");
  };

  const hydratedController = createMenuController(doc, dom.window);
  hydratedController.start();
  assert.equal(hydratedController.state.data.items.length, 47);
  assert.equal(doc.getElementById("menu-content").innerHTML, originalMarkup);
  assert.equal(doc.querySelectorAll("#menu-content .menu-card").length, 47);
});

test("Menu and gallery images decode asynchronously while retaining lazy loading; order thumbnails keep fixed dimensions", () => {
  const dom = createDomEnvironment();
  const doc = dom.window.document;
  const controller = createMenuController(doc, dom.window);
  const enabledData = structuredClone(baseData);
  enabledData.promotions.enabled = true;
  controller.loadDataObject(enabledData);

  const menuImages = [...doc.querySelectorAll(".menu-card .item-media img, .offer-card .offer-media img")];
  assert.ok(menuImages.length >= 47, "Expected menu and enabled offer images to render");
  for (const img of menuImages) {
    assert.equal(img.getAttribute("loading"), "lazy");
    assert.equal(img.getAttribute("decoding"), "async");
  }

  controller.openItemModal("chicken-broast");
  const modalImages = [...doc.querySelectorAll("#item-modal img")];
  assert.ok(modalImages.length > 0, "Expected item modal image");
  assert.ok(modalImages.every((img) => img.getAttribute("decoding") === "async"));

  controller.closeItemModal();
  doc.querySelector("[data-item-id='chicken-broast'] [data-action='card-add']").click();
  controller.openOrderDrawer();
  const thumb = doc.querySelector(".drawer-line-thumb");
  assert.ok(thumb, "Expected an order thumbnail");
  assert.equal(thumb.getAttribute("loading"), "lazy");
  assert.equal(thumb.getAttribute("decoding"), "async");
  assert.equal(thumb.getAttribute("width"), "52");
  assert.equal(thumb.getAttribute("height"), "52");
});

test("Dialog keyboard accessibility: initial focus, Tab containment, Escape priority & focus restoration", () => {
  const dom = createDomEnvironment();
  const doc = dom.window.document;
  const controller = createMenuController(doc, dom.window);
  controller.loadDataObject(structuredClone(baseData));

  // Drawer receives focus, traps both Tab directions, and restores its opener.
  const drawerOpener = doc.getElementById("hero-order-btn");
  drawerOpener.focus();
  drawerOpener.click();
  assert.equal(doc.activeElement, doc.getElementById("drawer-close"));
  const drawerFocusable = [...doc.querySelectorAll(
    '#order-drawer a[href], #order-drawer button:not([disabled]), #order-drawer textarea:not([disabled])'
  )].filter((node) => !node.closest("[hidden]"));
  const drawerLast = drawerFocusable[drawerFocusable.length - 1];
  drawerLast.focus();
  let tab = new dom.window.KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
  doc.dispatchEvent(tab);
  assert.equal(tab.defaultPrevented, true);
  assert.equal(doc.activeElement, doc.getElementById("drawer-close"));
  tab = new dom.window.KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true });
  doc.dispatchEvent(tab);
  assert.equal(tab.defaultPrevented, true);
  assert.equal(doc.activeElement, drawerLast);

  // Item dialog takes precedence over the drawer; Escape closes only the top dialog.
  controller.openItemModal("chicken-broast");
  assert.equal(doc.activeElement, doc.getElementById("modal-close"));
  const modalLast = doc.getElementById("modal-add-btn");
  modalLast.focus();
  tab = new dom.window.KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
  doc.dispatchEvent(tab);
  assert.equal(tab.defaultPrevented, true);
  assert.equal(doc.activeElement, doc.getElementById("modal-close"));

  doc.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(doc.getElementById("item-modal").hidden, true);
  assert.equal(doc.getElementById("order-drawer").hidden, false);
  assert.equal(doc.activeElement, drawerLast, "Closing the item dialog restores focus to its actual opener");

  doc.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(doc.getElementById("order-drawer").hidden, true);
  assert.equal(doc.activeElement, drawerOpener);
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

test("Phase 2.1 per-item customization profile isolation & disambiguation rules", () => {
  const groupsOf = (id) => getCustomizationGroups(getCatalogEntry(baseData, id)).map((g) => g.id);

  // Grilled chicken: spice + sauce only, never sugar/ice
  assert.deepEqual(groupsOf("rubac-digaag"), ["spice-level", "sauce-choice"]);
  assert.deepEqual(groupsOf("haf-digaag"), ["spice-level", "sauce-choice"]);
  assert.deepEqual(groupsOf("hal-digaag"), ["spice-level", "sauce-choice"]);

  // Drinks: never show sauce, spice, onion, salt, or fries
  assert.deepEqual(groupsOf("cambe"), ["sugar-level", "ice-level"]);
  assert.deepEqual(groupsOf("chocolate-cheek"), ["sugar-level"]);

  // Burger: sauce-choice + burger-removals (no-onion) only
  assert.deepEqual(groupsOf("burger"), ["sauce-choice", "burger-removals"]);

  // Disambiguation: distinct profiles for Falafel vs Falafel Ukun, Shibisi vs Chicken Shibisi, Lug Broast vs Chicken Broast
  assert.deepEqual(groupsOf("falafel"), ["sauce-choice", "spice-level"]);
  assert.deepEqual(groupsOf("falafel-ukun"), ["spice-level"]);
  assert.deepEqual(groupsOf("shibisi"), ["salt-level", "spice-level"]);
  assert.deepEqual(groupsOf("chicken-shibisi"), ["sauce-choice", "spice-level"]);
  assert.deepEqual(groupsOf("lug-broast"), ["sauce-choice", "spice-level"]);
  assert.deepEqual(groupsOf("chicken-broast"), ["sauce-choice", "spice-level", "fries-choice"]);

  // Non-customizable items remain clean
  assert.deepEqual(groupsOf("bariis"), []);
  assert.deepEqual(groupsOf("malawax"), []);
  assert.deepEqual(groupsOf("offer-macsoub"), []);
});

test("Modal radios/checkboxes start unselected, keep distinct lines, allow Drawer Edit Options, preserve zero surcharge & trilingual WhatsApp text", () => {
  const dom = createDomEnvironment();
  const doc = dom.window.document;
  const controller = createMenuController(doc, dom.window);
  controller.loadDataObject(structuredClone(baseData));

  // Unspecified items hide customize trigger on card and in modal
  assert.equal(doc.querySelector("[data-item-id='bariis'] .card-customize-btn"), null);
  assert.ok(doc.querySelector("[data-item-id='chicken-broast'] .card-customize-btn"));
  controller.openItemModal("bariis");
  assert.equal(doc.getElementById("modal-addons").hidden, true);
  controller.closeItemModal();

  // Drinks only display drink options (no food options)
  controller.openItemModal("cambe");
  assert.equal(doc.getElementById("modal-addons").hidden, false);
  assert.ok(doc.querySelector("#modal-addons [data-group='sugar-level']"));
  assert.ok(doc.querySelector("#modal-addons [data-group='ice-level']"));
  assert.equal(doc.querySelector("#modal-addons [data-group='sauce-choice']"), null);
  assert.equal(doc.querySelector("#modal-addons [data-group='spice-level']"), null);
  controller.closeItemModal();

  // Open Chicken Broast ($2.50): verify NO radio/checkbox is pre-selected by default
  controller.openItemModal("chicken-broast");
  const initialInputs = [...doc.querySelectorAll("#modal-addons input")];
  assert.ok(initialInputs.length >= 6);
  assert.equal(initialInputs.some((input) => input.checked), false, "No customization option should be pre-selected");

  // Select Hot sauce, Hot spice, No Fries -> Line 1 ($2.50)
  const checkInput = (groupId, value) => {
    const input = doc.querySelector(`#modal-addons input[data-group-id='${groupId}'][value='${value}']`);
    assert.ok(input, `Missing option ${groupId}=${value}`);
    input.checked = true;
    input.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  };
  checkInput("sauce-choice", "hot");
  checkInput("spice-level", "hot");
  checkInput("fries-choice", "no-fries");
  doc.getElementById("modal-add-btn").click();
  assert.equal(doc.getElementById("order-bar-total").textContent, "$2.50");

  // Add second Chicken Broast with Regular sauce + With Fries -> creates SEPARATE cart line ($5.00 total)
  controller.openItemModal("chicken-broast");
  checkInput("sauce-choice", "normal");
  checkInput("fries-choice", "with-fries");
  doc.getElementById("modal-add-btn").click();
  assert.equal(doc.getElementById("order-bar-total").textContent, "$5.00");

  // Add Burger with multi checkbox removal (no-onion) -> $1.25 -> total $6.25
  controller.openItemModal("burger");
  checkInput("burger-removals", "no-onion");
  doc.getElementById("modal-add-btn").click();
  assert.equal(doc.getElementById("order-bar-total").textContent, "$6.25");

  // Add Large Cambe qty 2 ($0.50 * 2 = $1.00) with No Sugar + Less Ice -> total $7.25
  controller.openItemModal("cambe");
  doc.querySelector("#modal-sizes [data-size='large']").click();
  checkInput("sugar-level", "no-sugar");
  checkInput("ice-level", "less");
  doc.getElementById("modal-qty-inc").click();
  doc.getElementById("modal-add-btn").click();
  assert.equal(doc.getElementById("order-bar-total").textContent, "$7.25");

  // Open Cart Drawer: verify 4 distinct lines, Edit Options button works, & WhatsApp message formatting in AR/SO/EN
  controller.openOrderDrawer();
  assert.equal(doc.querySelectorAll(".drawer-line").length, 4);
  const editBtns = doc.querySelectorAll(".drawer-edit-btn");
  assert.equal(editBtns.length, 4);

  // Edit Burger line in drawer to switch sauce-choice to no-sauce
  const burgerLine = [...doc.querySelectorAll(".drawer-line")].find((li) => li.dataset.lineKey.startsWith("burger::"));
  assert.ok(burgerLine);
  burgerLine.querySelector(".drawer-edit-btn").click();
  assert.equal(doc.getElementById("item-modal").hidden, false);
  assert.equal(doc.getElementById("modal-add-btn").textContent, UI_TEXT.so.saveChanges);
  assert.equal(doc.querySelector("#modal-addons input[value='no-onion']").checked, true);
  checkInput("sauce-choice", "no-sauce");
  doc.getElementById("modal-add-btn").click();

  // Total remains $7.25 (zero extra charges)
  assert.equal(doc.getElementById("drawer-total").textContent, "$7.25");

  // Verify Arabic WhatsApp message with customizations (zero English leakage)
  controller.setLanguage("ar");
  const arHref = doc.getElementById("whatsapp-send-link").getAttribute("href");
  const arMsg = new URL(arHref).searchParams.get("text");
  assert.match(arMsg, /اختيار الصوص: حار/);
  assert.match(arMsg, /البطاطس: بدون بطاطس/);
  assert.match(arMsg, /استبعاد مكونات: بدون بصل/);
  assert.match(arMsg, /مستوى السكر: بدون سكر/);
  assert.match(arMsg, /الإجمالي: \$7\.25/);
  assert.doesNotMatch(arMsg, /\b(Sauce Choice|Sugar Level|Quantity|Subtotal|Total)\b/);

  // Verify Somali WhatsApp message
  controller.setLanguage("so");
  const soMsg = new URL(doc.getElementById("whatsapp-send-link").getAttribute("href")).searchParams.get("text");
  assert.match(soMsg, /Doorashada Suugada: Basbaas/);
  assert.match(soMsg, /Baradhada: Baradho la'aan/);
  assert.match(soMsg, /Wax laga saaro: Basal la'aan/);
  assert.match(soMsg, /Heerka Sonkorta: Sonkor la'aan/);
  assert.match(soMsg, /Wadarta Guud: \$7\.25/);
  assert.doesNotMatch(soMsg, /\b(Sauce Choice|Sugar|Fries|Quantity|Subtotal|Total)\b/);

  // Verify English WhatsApp message
  controller.setLanguage("en");
  const enMsg = new URL(doc.getElementById("whatsapp-send-link").getAttribute("href")).searchParams.get("text");
  assert.match(enMsg, /Sauce Choice: Spicy/);
  assert.match(enMsg, /Fries: No Fries/);
  assert.match(enMsg, /Remove Ingredients: No Onion/);
  assert.match(enMsg, /Sugar: No Sugar/);
  assert.match(enMsg, /Total: \$7\.25/);
});

test("Draft persistence preserves valid customizations & strips forged/inappropriate options", () => {
  const mem = new Map();
  const fakeStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k)
  };
  fakeStorage.setItem(
    "baba-sultan-order-draft-v2",
    JSON.stringify({
      lines: [
        { id: "cambe", sizeId: "small", quantity: 1, customizations: { "sugar-level": "no-sugar", "sauce-choice": "hot" } },
        { id: "bariis", sizeId: null, quantity: 1, customizations: { "extra-garlic": "yes" } }
      ],
      note: "Keep ice minimal"
    })
  );

  const loaded = safeLoadOrderDraft(fakeStorage, baseData);
  const summary = calculateOrderSummary(loaded, baseData, "en");
  assert.equal(summary.lines.length, 2);
  assert.deepEqual(summary.lines[0].customizations, { "sugar-level": "no-sugar" });
  assert.deepEqual(summary.lines[1].customizations, {});
  assert.equal(summary.totalAmount, 1.0);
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
  assert.match(css, /\.custom-option[^}]*min-height:\s*44px/);
  assert.match(css, /@media\(min-width:700px\)/);
  assert.match(css, /@media\(max-width:520px\)/);
  assert.match(css, /@media print/);
});

console.log(`\nALL ${passed} PHASE 2.1 ACCEPTANCE TESTS PASSED.`);
