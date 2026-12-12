import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, sep } from "node:path";

const root = process.cwd();
const menuImagesRoot = resolve(root, "assets/images/menu");
const promoImagesRoot = resolve(root, "assets/images/promotions");
const read = (path) => readFileSync(resolve(root, path), "utf8");
const data = JSON.parse(read("menu-data.json"));

function validateImageReference(imageRef, id, expectedDir, expectedFolderName) {
  if (imageRef.startsWith("https://")) {
    assert.match(
      imageRef,
      /^https:\/\/(upload\.wikimedia\.org|commons\.wikimedia\.org)\//,
      `External images must use approved Wikimedia Commons hosts: ${id}`
    );
    return { kind: "remote", key: imageRef };
  }

  const localPattern = new RegExp(`^\\.\\/assets\\/images\\/${expectedFolderName}\\/([a-z0-9-]+)\\.webp$`);
  const match = imageRef.match(localPattern);
  assert.ok(
    match,
    `Local image must be a WebP inside ./assets/images/${expectedFolderName}/ named after the ID: ${id} (got ${imageRef})`
  );
  assert.equal(match[1], id, `Local image filename must match item/offer ID (${id}): ${imageRef}`);

  const resolvedPath = resolve(root, imageRef);
  assert.ok(
    resolvedPath.startsWith(expectedDir + sep),
    `Path traversal outside ${expectedFolderName} directory is forbidden: ${imageRef}`
  );
  assert.ok(existsSync(resolvedPath), `Local image file is missing on disk: ${imageRef}`);
  return { kind: "local", key: resolvedPath };
}

assert.equal(data.project.standalone, true, "Project must remain standalone");
assert.equal(data.meta.pricesApproved, true, "Owner has confirmed the Menu V2 prices");
assert.equal(data.project.posterReference.id, "P-04");
assert.deepEqual(data.project.posterReference.dimensionsCm, { width: 110, height: 116 });
assert.equal(data.categories.length, 6, "Menu V2 must contain exactly six sections");
assert.equal(data.items.length, 47, "Menu V2 must contain the 47 supplied products");

// Centralized WhatsApp contact check (Phase 2.1 owner-confirmed 0618717152)
const contact = data.meta?.contact;
assert.ok(contact && typeof contact === "object", "Central contact settings missing under meta.contact");
assert.equal(contact.whatsappDisplay, "0618717152", "whatsappDisplay must be owner-confirmed 0618717152");
assert.equal(contact.whatsappInternational, "252618717152", "whatsappInternational must be 252618717152");
assert.equal(contact.whatsappUrl, "https://wa.me/252618717152", "whatsappUrl must match https://wa.me/252618717152");
assert.equal(contact.whatsappNeedsOwnerConfirmation, false, "whatsappNeedsOwnerConfirmation must be false after owner confirmation");

const categoryIds = new Set(data.categories.map((category) => category.id));
assert.equal(categoryIds.size, data.categories.length, "Category IDs must be unique");

const reviewHeldIds = new Set();
const itemIds = new Set();
const seenItemImages = new Set();
const seenLocalFiles = new Set();
let localMenuImageCount = 0;
let remoteMenuImageCount = 0;
let nullMenuImageCount = 0;

for (const item of data.items) {
  assert.ok(item.id && !itemIds.has(item.id), `Missing or duplicate item ID: ${item.id}`);
  itemIds.add(item.id);
  assert.ok(categoryIds.has(item.categoryId), `Unknown category for ${item.id}`);
  assert.ok(item.name?.ar && item.name?.so && item.name?.en, `Missing translated name: ${item.id}`);
  assert.ok(
    item.description && ["ar", "so", "en"].every((language) => typeof item.description[language] === "string"),
    `Missing description fields: ${item.id}`
  );
  assert.equal(typeof item.available, "boolean", `Availability flag missing: ${item.id}`);
  assert.ok(Number.isInteger(item.sortOrder), `Sort order missing: ${item.id}`);
  assert.ok(Object.hasOwn(item, "image"), `Image field missing: ${item.id}`);
  const pricing = item.pricing;
  assert.ok(pricing && pricing.needsConfirmation === false, `Menu price must match owner-confirmed Menu V2: ${item.id}`);
  if (pricing.type === "fixed") {
    assert.ok(Number.isFinite(pricing.amount) && pricing.amount >= 0, `Invalid fixed amount: ${item.id}`);
  } else {
    assert.equal(pricing.type, "sizes", `Unsupported pricing type: ${item.id}`);
    assert.equal(pricing.sizes.length, 2, `Both drink sizes required: ${item.id}`);
    for (const size of pricing.sizes) {
      assert.ok(Number.isFinite(size.amount) && size.needsConfirmation === false, `Invalid/unapproved size: ${item.id}`);
      assert.ok(size.label?.ar && size.label?.so && size.label?.en, `Missing size labels: ${item.id}`);
    }
  }
  if (reviewHeldIds.has(item.id)) {
    assert.equal(item.image, null, `Ambiguous review-flagged item must remain without an invented image: ${item.id}`);
  }
  if (item.image) {
    assert.ok(!seenItemImages.has(item.image), `Duplicate image reference across menu items: ${item.image}`);
    seenItemImages.add(item.image);
    const validated = validateImageReference(item.image, item.id, menuImagesRoot, "menu");
    if (validated.kind === "local") {
      assert.ok(!seenLocalFiles.has(validated.key), `Duplicate local image file: ${item.image}`);
      seenLocalFiles.add(validated.key);
      localMenuImageCount += 1;
    } else {
      remoteMenuImageCount += 1;
    }
  } else {
    nullMenuImageCount += 1;
  }

  validateCustomization(item, `item:${item.id}`);
}

function validateCustomization(entry, labelPrefix) {
  const custom = entry.customization;
  assert.ok(custom && typeof custom === "object", `Missing customization object on ${labelPrefix}`);
  assert.equal(typeof custom.enabled, "boolean", `customization.enabled must be boolean on ${labelPrefix}`);
  assert.ok(Array.isArray(custom.groups), `customization.groups must be an array on ${labelPrefix}`);

  if (!custom.enabled) {
    assert.equal(custom.groups.length, 0, `Disabled customization must have empty groups on ${labelPrefix}`);
    return;
  }

  assert.ok(custom.groups.length > 0, `Enabled customization must define at least one group on ${labelPrefix}`);
  const groupIds = new Set();
  for (const group of custom.groups) {
    assert.ok(group.id && !groupIds.has(group.id), `Missing or duplicate customization group ID on ${labelPrefix}: ${group?.id}`);
    groupIds.add(group.id);
    assert.ok(group.type === "single" || group.type === "multi", `Group type must be single or multi on ${labelPrefix}:${group.id}`);
    assert.ok(
      group.label?.ar && group.label?.so && group.label?.en,
      `Missing translated labels on customization group ${labelPrefix}:${group.id}`
    );
    assert.ok(Array.isArray(group.options) && group.options.length > 0, `Customization group must have options on ${labelPrefix}:${group.id}`);
    const optionIds = new Set();
    for (const opt of group.options) {
      assert.ok(opt.id && !optionIds.has(opt.id), `Duplicate/missing option ID on ${labelPrefix}:${group.id}:${opt?.id}`);
      optionIds.add(opt.id);
      assert.ok(
        opt.label?.ar && opt.label?.so && opt.label?.en,
        `Missing translated labels on option ${labelPrefix}:${group.id}:${opt.id}`
      );
      assert.equal(opt.additionalPrice, 0, `Customization options must remain free ($0 additionalPrice): ${labelPrefix}:${group.id}:${opt.id}`);
    }
  }
}

assert.equal(localMenuImageCount, 47, "All 47 menu items must have unique local WebP images");
assert.equal(nullMenuImageCount, 0, "No menu item may be missing an image");

// Chicken & dish disambiguation + item-appropriate customization integrity checks
const chickenIds = ["rubac-digaag", "haf-digaag", "hal-digaag", "lug-broast", "chicken-broast"];
const chickenImages = new Set(chickenIds.map((id) => data.items.find((i) => i.id === id)?.image));
assert.equal(chickenImages.size, 5, "Chicken grill portions and broasted chicken must have 5 distinct images");

const byId = new Map(data.items.map((item) => [item.id, item]));
const groupIdsOf = (id) => (byId.get(id)?.customization?.groups || []).map((g) => g.id);

for (const drink of data.items.filter((i) => ["natural-drinks", "sultan-cheek"].includes(i.categoryId))) {
  const gIds = groupIdsOf(drink.id);
  for (const forbidden of ["sauce-choice", "spice-level", "burger-removals", "fries-choice", "salt-level"]) {
    assert.ok(!gIds.includes(forbidden), `Drink ${drink.id} must not have food customization group ${forbidden}`);
  }
}
for (const grillId of ["rubac-digaag", "haf-digaag", "hal-digaag"]) {
  const gIds = groupIdsOf(grillId);
  assert.ok(!gIds.includes("sugar-level") && !gIds.includes("ice-level"), `Grilled chicken ${grillId} must not have drink groups`);
}
assert.deepEqual(groupIdsOf("burger"), ["sauce-choice", "burger-removals"]);
assert.notDeepEqual(groupIdsOf("lug-broast"), groupIdsOf("chicken-broast"), "lug-broast and chicken-broast must keep distinct customization profiles");
assert.ok(groupIdsOf("chicken-broast").includes("fries-choice") && !groupIdsOf("lug-broast").includes("fries-choice"));
assert.notDeepEqual(groupIdsOf("shibisi"), groupIdsOf("chicken-shibisi"), "shibisi and chicken-shibisi must keep distinct customization profiles");
assert.ok(groupIdsOf("shibisi").includes("salt-level") && !groupIdsOf("chicken-shibisi").includes("salt-level"));
assert.notDeepEqual(groupIdsOf("falafel"), groupIdsOf("falafel-ukun"), "falafel and falafel-ukun must keep distinct customization profiles");

const required = {
  "bariis-hilib-issaar": ["Bariis Hilib (Issaar)", 1],
  "malawax": ["Malawax", 0.25],
  "macsoub": ["Macsoub", 2],
  "macsoub-malaki": ["Macsoub Malaki", 4],
  "cudka-malawax-caano-macan": ["Cudka + Malawax + Caano Macan", 2.5],
  "shawarma-gumbala": ["Shawarma Gumbala", 2],
  "chicken-shibisi": ["Chicken Shibisi", 1.9],
  "shibisi": ["Shibisi", 1],
  "sausage-sandwich": ["Sausage Sandwich", 0.75],
  "sausage-sawayad": ["Sausage Sawayad", 1],
  "qaaro": ["Qaaro", null],
  "furalaato": ["Furalaato", null],
  "batiiq": ["Batiiq", null]
};
for (const [id, [sourceName, amount]] of Object.entries(required)) {
  const found = data.items.find((item) => item.id === id);
  assert.ok(found, `Required item missing: ${id}`);
  assert.equal(found.sourceName, sourceName, `Source spelling changed: ${id}`);
  if (amount !== null) assert.equal(found.pricing.amount, amount, `Incorrect price: ${id}`);
}
const expectedMenuPrices = {
  "bariis": 0.75, "baasto": 0.75, "bariis-digaag-issaar": 1.00, "bariis-hilib-issaar": 1.00,
  "rubac-digaag": 1.85, "haf-digaag": 3.70, "hal-digaag": 7.25, "haf-saxan-kabaab": 3.00, "saxan-kabaab": 7.00,
  "lug-broast": 1.00, "chicken-broast": 2.50,
  "shakshuuko-2-sawayad": 1.50, "fool-2-sawayad": 1.50, "beer-2-sawayad": 1.75,
  "sawayad": 0.25, "malawax": 0.25, "canjeero": 0.25, "sambuus-2-xabbo": 0.25, "buur-2-xabbo": 0.25, "ukun": 0.25,
  "macsoub": 2.00, "macsoub-malaki": 4.00, "cudka-malawax-caano-macan": 2.50,
  "shawarma": 1.25, "shawarma-gumbala": 2.00, "burger": 1.25, "burger-carabi": 1.50,
  "falafel": 0.50, "falafel-ukun": 0.90, "chicken-shibisi": 1.90, "shibisi": 1.00,
  "sausage-sandwich": 0.75, "sausage-sawayad": 1.00
};
for (const [id, amount] of Object.entries(expectedMenuPrices)) {
  const entry = data.items.find((item) => item.id === id);
  assert.equal(entry?.pricing?.amount, amount, `Confirmed menu price mismatch: ${id}`);
}
for (const entry of data.items.filter((item) => ["natural-drinks", "sultan-cheek"].includes(item.categoryId))) {
  const expected = entry.categoryId === "natural-drinks" ? [0.25, 0.50] : [0.75, 1.00];
  assert.deepEqual(entry.pricing.sizes.map((size) => size.amount), expected, `Drink size prices mismatch: ${entry.id}`);
}

const qaaro = data.items.find((item) => item.id === "qaaro");
assert.equal(qaaro.name.ar, "بطيخ", "Qaaro must be translated as watermelon");
assert.equal(qaaro.name.en, "Watermelon", "Qaaro must be translated as watermelon");
const furalaato = data.items.find((item) => item.id === "furalaato");
assert.equal(furalaato.sourceName, "Furalaato");
assert.match(furalaato.description.en, /papaya/i, "Furalaato must be identified as papaya-based");
assert.ok(!data.items.some((item) => item.sourceName === "Mulwax"), "Old spelling Mulwax must not appear");
assert.ok(!data.items.some((item) => item.sourceName === "Faralaato"), "Old spelling Faralaato must not appear");

const promotions = data.promotions;
assert.equal(typeof promotions.enabled, "boolean", "promotions.enabled must remain a boolean customer-visibility toggle");
assert.equal(promotions.items.length, 5, "All five promotions must be present in the separate promotions list");
const expectedOffers = {
  "offer-macsoub": [2, 1.5],
  "offer-macsoub-malaki": [4, 3],
  "offer-cudka-malawax-caano-macan": [2.5, 1.75],
  "offer-sausage-sawayad": [null, 1.5],
  "offer-falafel": [null, 0.85]
};
const seenOfferImages = new Set();
for (const [id, [regular, sale]] of Object.entries(expectedOffers)) {
  const offer = promotions.items.find((item) => item.id === id);
  assert.ok(offer, `Missing promotion: ${id}`);
  assert.equal(offer.regularPrice?.amount ?? null, regular, `Regular price mismatch: ${id}`);
  assert.equal(offer.offerPrice?.amount, sale, `Offer price mismatch: ${id}`);
  assert.equal(offer.offerPrice.needsConfirmation, false, `Offer price status mismatch: ${id}`);
  if (offer.image) {
    assert.ok(!seenOfferImages.has(offer.image), `Duplicate image reference across promotions: ${offer.image}`);
    seenOfferImages.add(offer.image);
    const validated = validateImageReference(offer.image, id, promoImagesRoot, "promotions");
    if (validated.kind === "local") {
      assert.ok(!seenLocalFiles.has(validated.key), `Duplicate local image file: ${offer.image}`);
      seenLocalFiles.add(validated.key);
    }
  }
  assert.ok(offer.visualBrief, `Visual requirements must be preserved: ${id}`);
  validateCustomization(offer, `offer:${offer.id}`);
}
const classic = promotions.items.find((offer) => offer.id === "offer-macsoub");
const royal = promotions.items.find((offer) => offer.id === "offer-macsoub-malaki");
assert.notEqual(classic.image, royal.image, "Macsoub and royal Macsoub must use distinct images");
assert.notEqual(classic.visualBrief, royal.visualBrief, "Macsoub and royal Macsoub must have different image briefs");
const cudkaOffer = promotions.items.find((offer) => offer.id === "offer-cudka-malawax-caano-macan");
if (cudkaOffer.image) {
  assert.match(cudkaOffer.image, /^\.\/assets\/images\/promotions\/offer-cudka-malawax-caano-macan\.webp$/, "Cudka offer may only use its dedicated local promotion image");
}
const sausageOffer = promotions.items.find((offer) => offer.id === "offer-sausage-sawayad");
if (sausageOffer.image) {
  assert.match(sausageOffer.image, /^\.\/assets\/images\/promotions\/offer-sausage-sawayad\.webp$/, "Sausage Sawayad offer may only use its dedicated local promotion image");
}
assert.match(cudkaOffer.visualBrief, /not minced/i);
assert.match(cudkaOffer.visualBrief, /soft flexible Malawax/i);
assert.match(cudkaOffer.visualBrief, /separate small bowl/i);
assert.match(sausageOffer.visualBrief, /not a standard sandwich/i);
const falafelOffer = promotions.items.find((offer) => offer.id === "offer-falafel");
assert.equal(falafelOffer.imageGallery.length, 1, "Falafel offer should show a separate natural juice reference image");
const galleryValidated = validateImageReference(falafelOffer.imageGallery[0].url, "offer-falafel-juice", promoImagesRoot, "promotions");
if (galleryValidated.kind === "local") {
  assert.ok(!seenLocalFiles.has(galleryValidated.key), `Duplicate local image file: ${falafelOffer.imageGallery[0].url}`);
  seenLocalFiles.add(galleryValidated.key);
}
assert.match(falafelOffer.visualBrief, /Do not show a separate plate or loose falafel balls/i);

const requiredFiles = [
  "index.html",
  "qr-print.html",
  "site-config.json",
  "assets/js/app.js",
  "assets/js/order-utils.js",
  "assets/css/style.css",
  "assets/css/brand-refresh.css",
  "assets/qr/baba-sultan-qr.svg",
  "assets/qr/baba-sultan-qr.png"
];
for (const path of requiredFiles) {
  assert.ok(existsSync(resolve(root, path)), `Missing required file: ${path}`);
}

const siteConfig = JSON.parse(read("site-config.json"));
assert.ok(typeof siteConfig.siteUrl === "string" && /^https:\/\/.+/.test(siteConfig.siteUrl), "site-config.json must define valid https:// siteUrl");
assert.doesNotMatch(siteConfig.siteUrl, /menu-data\.json|[?&](v|ver|version|updated|item)=/i, "siteUrl must remain independent from menu-data.json");
assert.equal(siteConfig.qr?.svgPath, "./assets/qr/baba-sultan-qr.svg", "QR SVG path must stay stable for print card");
assert.equal(siteConfig.qr?.pngPath, "./assets/qr/baba-sultan-qr.png", "QR PNG path must stay stable for print card");
assert.ok(["Q", "H"].includes(siteConfig.qr?.errorCorrectionLevel), "QR errorCorrectionLevel must be Q or H");
assert.ok(Number(siteConfig.qr?.margin) >= 4, "QR Quiet Zone margin must be >= 4");
assert.ok(Number(siteConfig.qr?.pngWidth) >= 1200, "QR PNG width must be >= 1200px");
assert.doesNotMatch(JSON.stringify(siteConfig), /0618717152|252618717152|0614891115/, "Do not duplicate WhatsApp number inside site-config.json");

const app = read("assets/js/app.js");
const orderUtils = read("assets/js/order-utils.js");
const indexHtml = read("index.html");
const qrPrintHtml = read("qr-print.html");
const styleCss = read("assets/css/style.css");
const brandCss = read("assets/css/brand-refresh.css");
const qrSvg = read("assets/qr/baba-sultan-qr.svg");

assert.match(qrPrintHtml, /fetch\("\.\/site-config\.json"/, "qr-print.html must load central siteUrl from site-config.json");
assert.ok(qrPrintHtml.includes(siteConfig.siteUrl), "qr-print.html fallback display must match site-config.json");
assert.match(app, /fetch\("\.\/menu-data\.json"/, "Only the local menu JSON should be fetched");
assert.match(app, /data\.promotions\?\.enabled === true/, "Offers must render only when manually enabled");
assert.doesNotMatch(app, /localizedText\(item\.reviewNote|localizedText\(category\.reviewNote/, "Internal review notes must not be shown to customers");
assert.match(orderUtils, /new URLSearchParams/, "WhatsApp message URL must use URLSearchParams");
assert.match(orderUtils, /https:\/\/wa\.me\//, "WhatsApp order builder must target https://wa.me/");
assert.doesNotMatch(orderUtils, /FOOD_ADDON_OPTIONS/, "Generic food add-ons list must not exist in Phase 2.1");
assert.match(qrSvg, /<svg[^>]+>/i, "QR SVG must contain valid <svg> markup");

const frontEndFiles = {
  "index.html": indexHtml,
  "qr-print.html": qrPrintHtml,
  "assets/js/app.js": app,
  "assets/js/order-utils.js": orderUtils,
  "assets/css/style.css": styleCss,
  "assets/css/brand-refresh.css": brandCss
};

// Enforce single centralized WhatsApp source inside menu-data.json -> meta.contact
for (const [fileName, source] of Object.entries(frontEndFiles)) {
  assert.doesNotMatch(
    source,
    /0618717152|252618717152|0614891115|252614891115/,
    `Hardcoded WhatsApp phone digits found in ${fileName}; must read from menu-data.json -> meta.contact`
  );
  assert.doesNotMatch(
    source,
    /firebase|firestore|axios|XMLHttpRequest/i,
    `External database or network client prohibited in ${fileName}`
  );
  assert.doesNotMatch(
    source,
    /stripe|paypal|payment gateway|credit card|\bcheckout\b|delivery fee|tax rate|service charge/i,
    `Payment, checkout, tax, or invented fee logic prohibited in ${fileName}`
  );
}

for (const jsFile of ["assets/js/app.js", "assets/js/order-utils.js"]) {
  assert.ok(!read(jsFile).includes(siteConfig.siteUrl), `${jsFile} must not hardcode siteUrl`);
}

console.log(
  `PASS: ${data.categories.length} categories, ${data.items.length} menu items (${localMenuImageCount} local WebP, ${remoteMenuImageCount} Wikimedia, ${nullMenuImageCount} unlinked), ${promotions.items.length} offers (enabled=${promotions.enabled}), centralized WhatsApp (${contact.whatsappDisplay}), central siteUrl (${siteConfig.siteUrl}), QR assets verified.`
);
