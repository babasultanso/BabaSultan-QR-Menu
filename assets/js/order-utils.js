export const ORDER_DRAFT_KEY = "baba-sultan-order-draft-v2";

const ORDER_LABELS = {
  ar: {
    header: "بابا سلطان — طلب جديد (Baba Sultan)",
    quantity: "الكمية",
    size: "الحجم",
    price: "السعر",
    each: "للواحد",
    subtotal: "المجموع الفرعي",
    total: "الإجمالي",
    note: "ملاحظة العميل"
  },
  so: {
    header: "BABA SULTAN — DALAB CUSUB",
    quantity: "Tirada",
    size: "Cabbirka",
    price: "Qiimaha",
    each: "midkiiba",
    subtotal: "Wadarta shayga",
    total: "Wadarta Guud",
    note: "Faahfaahinta macaamiilka"
  },
  en: {
    header: "BABA SULTAN — NEW ORDER",
    quantity: "Quantity",
    size: "Size",
    price: "Price",
    each: "each",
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
    needsConfirmation: contact.whatsappNeedsOwnerConfirmation === true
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

export function getCustomizationGroups(catalogMatch) {
  const customization = catalogMatch?.entry?.customization;
  if (!customization || customization.enabled !== true || !Array.isArray(customization.groups)) {
    return [];
  }
  return customization.groups.filter((group) => group?.id && Array.isArray(group.options) && group.options.length > 0);
}

export function normalizeCustomizations(rawCustomizations, catalogMatch) {
  const groups = getCustomizationGroups(catalogMatch);
  if (!groups.length || !rawCustomizations || typeof rawCustomizations !== "object") {
    return {};
  }

  const normalized = {};
  const sortedGroups = [...groups].sort((a, b) => a.id.localeCompare(b.id));

  for (const group of sortedGroups) {
    const validOptionIds = new Set(group.options.map((opt) => opt.id));
    const rawValue = rawCustomizations[group.id];

    if (group.type === "multi") {
      const list = Array.isArray(rawValue) ? rawValue : typeof rawValue === "string" ? [rawValue] : [];
      const clean = [...new Set(list.map((v) => String(v).trim()).filter((id) => validOptionIds.has(id)))].sort();
      if (clean.length) normalized[group.id] = clean;
    } else {
      const choice = typeof rawValue === "string" ? rawValue.trim() : Array.isArray(rawValue) ? String(rawValue[0] || "").trim() : "";
      if (choice && validOptionIds.has(choice)) {
        normalized[group.id] = choice;
      }
    }
  }

  return normalized;
}

export function serializeCustomizationsKey(customizations) {
  if (!customizations || typeof customizations !== "object") return "";
  const entries = Object.keys(customizations)
    .sort()
    .map((groupId) => {
      const val = customizations[groupId];
      if (Array.isArray(val)) {
        return val.length ? `${groupId}=${[...val].sort().join(",")}` : "";
      }
      return val ? `${groupId}=${val}` : "";
    })
    .filter(Boolean);
  return entries.join("&");
}

export function makeOrderLineKey(itemId, sizeId = null, customizations = {}) {
  const base = sizeId ? `${itemId}::${sizeId}` : String(itemId);
  const customPart = serializeCustomizationsKey(customizations);
  return customPart ? `${base}::${customPart}` : base;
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

function cloneLine(line) {
  const clonedCustoms = {};
  for (const [k, v] of Object.entries(line.customizations || {})) {
    clonedCustoms[k] = Array.isArray(v) ? [...v] : v;
  }
  return {
    key: line.key,
    id: line.id,
    sizeId: line.sizeId || null,
    customizations: clonedCustoms,
    quantity: line.quantity
  };
}

export function createEmptyOrder() {
  return { lines: [], note: "" };
}

export function addOrderLine(order, data, itemId, sizeId = null, delta = 1, customizations = {}) {
  const safeOrder = order || createEmptyOrder();
  const match = getCatalogEntry(data, itemId);
  const priceInfo = resolveEntryUnitPrice(match, sizeId);
  if (!match || !priceInfo) return safeOrder;

  const resolvedSizeId = priceInfo.size ? priceInfo.size.id : null;
  const cleanCustomizations = normalizeCustomizations(customizations, match);
  const key = makeOrderLineKey(itemId, resolvedSizeId, cleanCustomizations);
  const qtyToAdd = Math.max(1, Math.floor(Number(delta) || 1));

  const nextLines = safeOrder.lines.map(cloneLine);
  const existing = nextLines.find((line) => line.key === key);
  if (existing) {
    existing.quantity = Math.min(99, existing.quantity + qtyToAdd);
  } else {
    nextLines.push({
      key,
      id: itemId,
      sizeId: resolvedSizeId,
      customizations: cleanCustomizations,
      quantity: Math.min(99, qtyToAdd)
    });
  }
  return { lines: nextLines, note: String(safeOrder.note || "") };
}

export function updateOrderLineDetails(order, data, lineKey, { sizeId = null, quantity = 1, customizations = {} } = {}) {
  const safeOrder = order || createEmptyOrder();
  const target = safeOrder.lines.find((line) => line.key === lineKey);
  if (!target) return safeOrder;

  const match = getCatalogEntry(data, target.id);
  const priceInfo = resolveEntryUnitPrice(match, sizeId);
  if (!match || !priceInfo) return safeOrder;

  const resolvedSizeId = priceInfo.size ? priceInfo.size.id : null;
  const cleanCustomizations = normalizeCustomizations(customizations, match);
  const nextQty = Math.min(99, Math.max(1, Math.floor(Number(quantity) || target.quantity)));
  const nextKey = makeOrderLineKey(target.id, resolvedSizeId, cleanCustomizations);

  const rebuilt = [];
  for (const line of safeOrder.lines) {
    if (line.key === lineKey) {
      const merged = rebuilt.find((l) => l.key === nextKey);
      if (merged) {
        merged.quantity = Math.min(99, merged.quantity + nextQty);
      } else {
        rebuilt.push({
          key: nextKey,
          id: target.id,
          sizeId: resolvedSizeId,
          customizations: cleanCustomizations,
          quantity: nextQty
        });
      }
    } else if (line.key === nextKey) {
      const merged = rebuilt.find((l) => l.key === nextKey);
      if (merged) {
        merged.quantity = Math.min(99, merged.quantity + line.quantity);
      } else {
        rebuilt.push(cloneLine(line));
      }
    } else {
      rebuilt.push(cloneLine(line));
    }
  }

  return { lines: rebuilt, note: String(safeOrder.note || "") };
}

export function updateOrderLineQuantity(order, lineKey, nextQuantity) {
  const safeOrder = order || createEmptyOrder();
  const qty = Math.floor(Number(nextQuantity) || 0);
  if (qty <= 0) {
    return removeOrderLine(safeOrder, lineKey);
  }
  const capped = Math.min(99, qty);
  const nextLines = safeOrder.lines.map((line) => {
    const copy = cloneLine(line);
    if (copy.key === lineKey) copy.quantity = capped;
    return copy;
  });
  return { lines: nextLines, note: String(safeOrder.note || "") };
}

export function removeOrderLine(order, lineKey) {
  const safeOrder = order || createEmptyOrder();
  return {
    lines: safeOrder.lines.filter((line) => line.key !== lineKey).map(cloneLine),
    note: String(safeOrder.note || "")
  };
}

export function setOrderNote(order, noteText) {
  const safeOrder = order || createEmptyOrder();
  return {
    lines: safeOrder.lines.map(cloneLine),
    note: String(noteText ?? "").slice(0, 400)
  };
}

export function resolveCustomizationDetails(customizations, catalogMatch, lang = "so") {
  const groups = getCustomizationGroups(catalogMatch);
  const clean = normalizeCustomizations(customizations, catalogMatch);
  const details = [];
  const joiner = lang === "ar" ? "، " : ", ";

  for (const group of groups) {
    const selected = clean[group.id];
    if (!selected) continue;
    const optionIds = Array.isArray(selected) ? selected : [selected];
    const optionLabels = optionIds
      .map((optId) => group.options.find((opt) => opt.id === optId))
      .filter(Boolean)
      .map((opt) => localizedText(opt.label, lang));

    if (optionLabels.length) {
      details.push({
        groupId: group.id,
        groupLabel: localizedText(group.label, lang),
        optionIds,
        valueText: optionLabels.join(joiner)
      });
    }
  }
  return details;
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
    // Free customization rules (§5): additionalPrice is 0; total stays item/size catalog prices only
    const lineSubtotal = Number((priceInfo.amount * qty).toFixed(2));
    totalAmount = Number((totalAmount + lineSubtotal).toFixed(2));
    totalCount += qty;

    const entry = match.entry;
    const localizedName = localizedText(entry.name, lang);
    const sourceName = entry.sourceName || localizedName;
    const sizeLabel = priceInfo.size ? localizedText(priceInfo.size.label, lang) : null;
    const customizations = normalizeCustomizations(rawLine.customizations || {}, match);
    const customizationDetails = resolveCustomizationDetails(customizations, match, lang);
    const supportsCustomization = getCustomizationGroups(match).length > 0;

    resolvedLines.push({
      key: makeOrderLineKey(entry.id, priceInfo.size ? priceInfo.size.id : null, customizations),
      id: entry.id,
      kind: match.kind,
      sourceName,
      name: localizedName,
      sizeId: priceInfo.size ? priceInfo.size.id : null,
      sizeLabel,
      customizations,
      customizationDetails,
      supportsCustomization,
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

  summary.lines.forEach((line, index) => {
    const displayTitle =
      line.sourceName && line.name !== line.sourceName
        ? `${line.name} (${line.sourceName})`
        : line.name;

    const lines = [`${index + 1}. ${displayTitle}`];
    if (line.sizeLabel) {
      lines.push(`${labels.size}: ${line.sizeLabel}`);
    }
    for (const detail of line.customizationDetails) {
      lines.push(`${detail.groupLabel}: ${detail.valueText}`);
    }
    lines.push(`${labels.quantity}: ${line.quantity}`);
    if (line.quantity > 1) {
      lines.push(`${labels.price}: ${formatMoney(line.unitPrice, line.currency)} ${labels.each}`);
      lines.push(`${labels.subtotal}: ${formatMoney(line.subtotal, line.currency)}`);
    } else {
      lines.push(`${labels.price}: ${formatMoney(line.unitPrice, line.currency)}`);
    }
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
          item.customizations && typeof item.customizations === "object" ? item.customizations : {}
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
        customizations: l.customizations && typeof l.customizations === "object" ? l.customizations : {},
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
