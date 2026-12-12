export const ORDER_DRAFT_KEY = "baba-sultan-order-draft-v1";

export const ADDON_ELIGIBLE_CATEGORIES = new Set([
  "main-dishes",
  "chicken-kebab",
  "breakfast-casari",
  "light-bites"
]);

export const FOOD_ADDON_OPTIONS = [
  {
    id: "extra-garlic",
    label: {
      ar: "ثوم إضافي",
      so: "Toon dheeraad ah",
      en: "Extra Garlic"
    }
  },
  {
    id: "extra-sauce",
    label: {
      ar: "صوص إضافي",
      so: "Soos dheeraad ah",
      en: "Extra Sauce"
    }
  },
  {
    id: "hot-sauce",
    label: {
      ar: "صوص حار (شطة)",
      so: "Basbaas kulul",
      en: "Spicy Sauce"
    }
  },
  {
    id: "mild-no-spice",
    label: {
      ar: "بدون شطة",
      so: "Basbaas la'aan",
      en: "No Spice"
    }
  },
  {
    id: "no-onion",
    label: {
      ar: "بدون بصل",
      so: "Basal la'aan",
      en: "No Onion"
    }
  }
];

const ADDON_BY_ID = new Map(FOOD_ADDON_OPTIONS.map((opt) => [opt.id, opt]));

const ORDER_LABELS = {
  ar: {
    header: "بابا سلطان — طلب جديد (Baba Sultan)",
    quantity: "الكمية",
    size: "الحجم",
    addons: "الإضافات",
    price: "السعر",
    subtotal: "المجموع الفرعي",
    total: "الإجمالي",
    note: "ملاحظة العميل"
  },
  so: {
    header: "BABA SULTAN — DALAB CUSUB",
    quantity: "Tirada",
    size: "Cabbirka",
    addons: "Dheeraad",
    price: "Qiimaha",
    subtotal: "Wadarta shayga",
    total: "Wadarta Guud",
    note: "Faahfaahinta macaamiilka"
  },
  en: {
    header: "BABA SULTAN — NEW ORDER",
    quantity: "Quantity",
    size: "Size",
    addons: "Add-ons",
    price: "Price",
    subtotal: "Subtotal",
    total: "Total",
    note: "Customer note"
  }
};

export function resolveContact(data) {
  const contact = data?.meta?.contact || {};
  const whatsappDisplay = String(contact.whatsappDisplay || "").trim();
  const whatsappInternational = String(contact.whatsappInternational || "").replace(/\D+/g, "");
  const whatsappUrl = contact.whatsappUrl
    ? String(contact.whatsappUrl).trim()
    : (whatsappInternational ? `https://wa.me/${whatsappInternational}` : "");

  return {
    whatsappDisplay,
    whatsappInternational,
    whatsappUrl,
    needsConfirmation: contact.whatsappNeedsOwnerConfirmation === true,
    alternateCandidate: contact.whatsappAlternateCandidate ? String(contact.whatsappAlternateCandidate).trim() : ""
  };
}

export function localizedText(value, lang = "so") {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  return value[lang] || value.so || value.en || value.ar || "";
}

export function formatMoney(value, currency = "USD") {
  const num = Number(value);
  const safe = Number.isFinite(num) ? num : 0;
  return currency === "USD" ? `$${safe.toFixed(2)}` : `${currency} ${safe.toFixed(2)}`;
}

export function getAvailableAddonsForEntry(catalogMatch) {
  if (!catalogMatch || !catalogMatch.entry) return [];
  if (catalogMatch.kind === "offer") return FOOD_ADDON_OPTIONS;
  return ADDON_ELIGIBLE_CATEGORIES.has(catalogMatch.entry.categoryId) ? FOOD_ADDON_OPTIONS : [];
}

export function normalizeAddons(addons, catalogMatch = null) {
  if (!Array.isArray(addons) || !addons.length) return [];
  const allowed = catalogMatch
    ? new Set(getAvailableAddonsForEntry(catalogMatch).map((opt) => opt.id))
    : ADDON_BY_ID;

  const unique = [];
  for (const rawId of addons) {
    const id = String(rawId || "").trim();
    if (allowed.has(id) && !unique.includes(id)) {
      unique.push(id);
    }
  }
  return unique.sort();
}

export function makeOrderLineKey(itemId, sizeId = null, addons = []) {
  const base = sizeId ? `${itemId}::${sizeId}` : String(itemId);
  const cleanAddons = Array.isArray(addons) ? [...new Set(addons.filter((id) => ADDON_BY_ID.has(id)))].sort() : [];
  return cleanAddons.length ? `${base}::${cleanAddons.join(",")}` : base;
}

export function getCatalogEntry(data, itemId) {
  if (!data || !itemId) return null;
  const standard = (data.items || []).find((entry) => entry.id === itemId);
  if (standard) return { kind: "item", entry: standard };

  if (data.promotions?.enabled === true) {
    const offer = (data.promotions.items || []).find((entry) => entry.id === itemId);
    if (offer) return { kind: "offer", entry: offer };
  }
  return null;
}

export function resolveEntryUnitPrice(catalogMatch, sizeId = null) {
  if (!catalogMatch) return null;
  const { kind, entry } = catalogMatch;

  if (kind === "offer") {
    const amount = entry?.offerPrice?.amount;
    if (!Number.isFinite(amount)) return null;
    return {
      amount,
      currency: entry.offerPrice.currency || "USD",
      size: null
    };
  }

  if (entry.available === false) return null;
  const pricing = entry.pricing;
  if (!pricing) return null;

  if (pricing.type === "fixed") {
    if (!Number.isFinite(pricing.amount)) return null;
    return {
      amount: pricing.amount,
      currency: pricing.currency || "USD",
      size: null
    };
  }

  if (pricing.type === "sizes" && Array.isArray(pricing.sizes) && pricing.sizes.length) {
    const chosen = (sizeId ? pricing.sizes.find((s) => s.id === sizeId) : null) || pricing.sizes[0];
    if (!chosen || !Number.isFinite(chosen.amount)) return null;
    return {
      amount: chosen.amount,
      currency: pricing.currency || "USD",
      size: chosen
    };
  }

  return null;
}

export function createEmptyOrder() {
  return { lines: [], note: "" };
}

export function addOrderLine(order, data, itemId, sizeId = null, delta = 1, addons = []) {
  const safeOrder = order || createEmptyOrder();
  const match = getCatalogEntry(data, itemId);
  const priceInfo = resolveEntryUnitPrice(match, sizeId);
  if (!match || !priceInfo) return safeOrder;

  const resolvedSizeId = priceInfo.size ? priceInfo.size.id : null;
  const cleanAddons = normalizeAddons(addons, match);
  const key = makeOrderLineKey(itemId, resolvedSizeId, cleanAddons);
  const qtyToAdd = Math.max(1, Math.floor(Number(delta) || 1));

  const nextLines = safeOrder.lines.map((line) => ({ ...line, addons: [...(line.addons || [])] }));
  const existing = nextLines.find((line) => line.key === key);
  if (existing) {
    existing.quantity = Math.min(99, existing.quantity + qtyToAdd);
  } else {
    nextLines.push({
      key,
      id: itemId,
      sizeId: resolvedSizeId,
      addons: cleanAddons,
      quantity: Math.min(99, qtyToAdd)
    });
  }
  return { lines: nextLines, note: String(safeOrder.note || "") };
}

export function toggleOrderLineAddon(order, data, lineKey, addonId) {
  const safeOrder = order || createEmptyOrder();
  const target = safeOrder.lines.find((line) => line.key === lineKey);
  if (!target) return safeOrder;

  const match = getCatalogEntry(data, target.id);
  const allowedIds = new Set(getAvailableAddonsForEntry(match).map((opt) => opt.id));
  if (!allowedIds.has(addonId)) return safeOrder;

  const currentAddons = Array.isArray(target.addons) ? target.addons : [];
  const nextAddons = currentAddons.includes(addonId)
    ? currentAddons.filter((id) => id !== addonId)
    : [...currentAddons, addonId];

  const cleanNextAddons = normalizeAddons(nextAddons, match);
  const nextKey = makeOrderLineKey(target.id, target.sizeId || null, cleanNextAddons);

  const rebuiltLines = [];
  for (const line of safeOrder.lines) {
    if (line.key === lineKey) {
      const existingMerged = rebuiltLines.find((l) => l.key === nextKey);
      if (existingMerged) {
        existingMerged.quantity = Math.min(99, existingMerged.quantity + line.quantity);
      } else {
        rebuiltLines.push({
          ...line,
          key: nextKey,
          addons: cleanNextAddons
        });
      }
    } else if (line.key === nextKey) {
      const existingMerged = rebuiltLines.find((l) => l.key === nextKey);
      if (existingMerged) {
        existingMerged.quantity = Math.min(99, existingMerged.quantity + line.quantity);
      } else {
        rebuiltLines.push({ ...line, addons: [...(line.addons || [])] });
      }
    } else {
      rebuiltLines.push({ ...line, addons: [...(line.addons || [])] });
    }
  }

  return { lines: rebuiltLines, note: String(safeOrder.note || "") };
}

export function updateOrderLineQuantity(order, lineKey, nextQuantity) {
  const safeOrder = order || createEmptyOrder();
  const qty = Math.floor(Number(nextQuantity) || 0);
  if (qty <= 0) {
    return removeOrderLine(safeOrder, lineKey);
  }
  const capped = Math.min(99, qty);
  const nextLines = safeOrder.lines.map((line) =>
    line.key === lineKey ? { ...line, quantity: capped, addons: [...(line.addons || [])] } : { ...line, addons: [...(line.addons || [])] }
  );
  return { lines: nextLines, note: String(safeOrder.note || "") };
}

export function removeOrderLine(order, lineKey) {
  const safeOrder = order || createEmptyOrder();
  return {
    lines: safeOrder.lines.filter((line) => line.key !== lineKey).map((line) => ({ ...line, addons: [...(line.addons || [])] })),
    note: String(safeOrder.note || "")
  };
}

export function setOrderNote(order, noteText) {
  const safeOrder = order || createEmptyOrder();
  return {
    lines: safeOrder.lines.map((line) => ({ ...line, addons: [...(line.addons || [])] })),
    note: String(noteText ?? "").slice(0, 400)
  };
}

export function calculateOrderSummary(order, data, lang = "so") {
  const safeOrder = order || createEmptyOrder();
  const resolvedLines = [];
  let totalAmount = 0;
  let totalCount = 0;
  let currency = "USD";

  for (const rawLine of safeOrder.lines || []) {
    const qty = Math.floor(Number(rawLine.quantity) || 0);
    if (qty <= 0) continue;
    const match = getCatalogEntry(data, rawLine.id);
    const priceInfo = resolveEntryUnitPrice(match, rawLine.sizeId || null);
    if (!match || !priceInfo) continue;

    currency = priceInfo.currency || currency;
    const lineSubtotal = Number((priceInfo.amount * qty).toFixed(2));
    totalAmount = Number((totalAmount + lineSubtotal).toFixed(2));
    totalCount += qty;

    const entry = match.entry;
    const localizedName = localizedText(entry.name, lang);
    const sourceName = entry.sourceName || localizedName;
    const sizeLabel = priceInfo.size ? localizedText(priceInfo.size.label, lang) : null;
    const availableAddons = getAvailableAddonsForEntry(match);
    const addons = normalizeAddons(rawLine.addons || [], match);
    const addonLabels = addons
      .map((addonId) => ADDON_BY_ID.get(addonId))
      .filter(Boolean)
      .map((opt) => localizedText(opt.label, lang));

    resolvedLines.push({
      key: makeOrderLineKey(entry.id, priceInfo.size ? priceInfo.size.id : null, addons),
      id: entry.id,
      kind: match.kind,
      sourceName,
      name: localizedName,
      sizeId: priceInfo.size ? priceInfo.size.id : null,
      sizeLabel,
      addons,
      addonLabels,
      supportsAddons: availableAddons.length > 0,
      quantity: qty,
      unitPrice: priceInfo.amount,
      subtotal: lineSubtotal,
      currency: priceInfo.currency,
      image: entry.image || null
    });
  }

  return {
    lines: resolvedLines,
    totalCount,
    totalAmount,
    currency,
    note: String(safeOrder.note || "").trim()
  };
}

export function formatWhatsAppOrderMessage(order, data, lang = "so") {
  const summary = calculateOrderSummary(order, data, lang);
  if (!summary.lines.length) return "";

  const labels = ORDER_LABELS[lang] || ORDER_LABELS.en;
  const blocks = [labels.header];
  const joiner = lang === "ar" ? "، " : ", ";

  summary.lines.forEach((line, index) => {
    const displayTitle =
      line.sourceName && line.name !== line.sourceName
        ? `${line.name} (${line.sourceName})`
        : line.name;

    const lines = [`${index + 1}. ${displayTitle}`];
    if (line.sizeLabel) {
      lines.push(`${labels.size}: ${line.sizeLabel}`);
    }
    if (line.addonLabels.length) {
      lines.push(`${labels.addons}: ${line.addonLabels.join(joiner)}`);
    }
    lines.push(`${labels.quantity}: ${line.quantity}`);
    lines.push(`${labels.price}: ${formatMoney(line.unitPrice, line.currency)}`);
    lines.push(`${labels.subtotal}: ${formatMoney(line.subtotal, line.currency)}`);
    blocks.push(lines.join("\n"));
  });

  blocks.push(`${labels.total}: ${formatMoney(summary.totalAmount, summary.currency)}`);

  if (summary.note) {
    blocks.push(`${labels.note}: ${summary.note}`);
  }

  return blocks.join("\n\n");
}

export function buildWhatsAppOrderUrl(order, data, lang = "so") {
  const contact = resolveContact(data);
  if (!contact.whatsappInternational) return null;

  const message = formatWhatsAppOrderMessage(order, data, lang);
  if (!message) return null;

  const params = new URLSearchParams({ text: message });
  return `https://wa.me/${contact.whatsappInternational}?${params.toString()}`;
}

export function buildDirectWhatsAppUrl(data) {
  const contact = resolveContact(data);
  if (!contact.whatsappInternational) return null;
  return `https://wa.me/${contact.whatsappInternational}`;
}

export function filterMenuItems(items, { categoryId = "all", query = "" } = {}) {
  const list = Array.isArray(items) ? items : [];
  const normalizedQuery = String(query || "").trim().toLowerCase();

  return list.filter((item) => {
    if (categoryId && categoryId !== "all" && item.categoryId !== categoryId) {
      return false;
    }
    if (!normalizedQuery) return true;

    const haystack = [
      item.sourceName,
      item.name?.ar,
      item.name?.so,
      item.name?.en,
      item.description?.ar,
      item.description?.so,
      item.description?.en
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function safeLoadOrderDraft(storage, data) {
  if (!storage) return createEmptyOrder();
  try {
    const raw = storage.getItem(ORDER_DRAFT_KEY);
    if (!raw) return createEmptyOrder();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.lines)) return createEmptyOrder();

    let order = createEmptyOrder();
    for (const item of parsed.lines) {
      if (item && typeof item.id === "string" && Number(item.quantity) > 0) {
        order = addOrderLine(
          order,
          data,
          item.id,
          item.sizeId || null,
          Number(item.quantity),
          Array.isArray(item.addons) ? item.addons : []
        );
      }
    }
    order = setOrderNote(order, typeof parsed.note === "string" ? parsed.note : "");
    return order;
  } catch (_) {
    return createEmptyOrder();
  }
}

export function safeSaveOrderDraft(storage, order) {
  if (!storage) return;
  try {
    const lines = (order?.lines || [])
      .filter((l) => l.quantity > 0)
      .map((l) => ({
        id: l.id,
        sizeId: l.sizeId || null,
        addons: Array.isArray(l.addons) ? l.addons : [],
        quantity: l.quantity
      }));
    const note = String(order?.note || "");
    if (!lines.length && !note) {
      storage.removeItem(ORDER_DRAFT_KEY);
      return;
    }
    storage.setItem(ORDER_DRAFT_KEY, JSON.stringify({ lines, note }));
  } catch (_) {
    /* ignore storage quota or private browsing */
  }
}

export function safeClearOrderDraft(storage) {
  if (!storage) return;
  try {
    storage.removeItem(ORDER_DRAFT_KEY);
  } catch (_) {
    /* ignore */
  }
}
