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
  assert.ok(item.description && ["ar", "so", "en"].every((language) => typeof item.description[language] === "string"), `Missing description fields: ${item.id}`);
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
}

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

for (const path of ["index.html", "assets/js/app.js", "assets/css/style.css"]) assert.ok(existsSync(resolve(root, path)), `Missing required file: ${path}`);
const app = read("assets/js/app.js");
assert.match(app, /fetch\("\.\/menu-data\.json"/, "Only the local menu JSON should be fetched");
assert.match(app, /data\.promotions\?\.enabled === true/, "Offers must render only when manually enabled");
assert.doesNotMatch(app, /localized\(item\.reviewNote|localized\(category\.reviewNote/, "Internal review notes must not be shown to customers");
const allSource = [read("index.html"), app, read("assets/css/style.css")].join("\n");
assert.doesNotMatch(allSource, /firebase|firestore|axios|fetch\(['"]https?:|XMLHttpRequest/i, "No external backend or network API integrations allowed");
assert.doesNotMatch(allSource, /checkout|shopping cart|place order|table number|payment gateway/i, "Ordering and payment functions are prohibited");

console.log(`PASS: ${data.categories.length} categories, ${data.items.length} menu items (${localMenuImageCount} local WebP, ${remoteMenuImageCount} Wikimedia, ${nullMenuImageCount} unlinked), ${promotions.items.length} offers (enabled=${promotions.enabled}), owner-confirmed prices, 3 languages, local data only.`);
