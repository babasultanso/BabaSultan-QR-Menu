import {
  addOrderLine,
  buildDirectWhatsAppUrl,
  buildWhatsAppOrderUrl,
  calculateOrderSummary,
  createEmptyOrder,
  filterMenuItems,
  formatMoney,
  getCatalogEntry,
  getCustomizationGroups,
  localizedText,
  makeOrderLineKey,
  removeOrderLine,
  resolveContact,
  resolveEntryUnitPrice,
  safeClearOrderDraft,
  safeLoadOrderDraft,
  safeSaveOrderDraft,
  setOrderNote,
  updateOrderLineDetails,
  updateOrderLineQuantity
} from "./order-utils.js";

export const UI_TEXT = {
  so: {
    skip: "U gudub liiska cuntada",
    tagline: "Dhadhan badan hal meel.",
    welcome: "Ku Soo Dhawoow",
    menuTitle: "Liiska Cuntada",
    heroCopy: "Cunto iyo cabitaannada Baba Sultan.",
    priceAlert: "Qiimayaasha menu-ga waa la xaqiijiyey.",
    heroOrderCta: "Diyaari Dalabkaaga WhatsApp",
    searchPlaceholder: "Raadi cunto ama cabitaan…",
    searchLabel: "Raadi menu-ga",
    clearSearch: "Nadiifi raadinta",
    allCategories: "Dhammaan",
    loading: "Liiska cuntada ayaa la soo gelinayaa…",
    translationNote: "Magacyada asalka ah ee Soomaaliga, tarjumaadaha, iyo qiimayaasha waa la xaqiijiyey.",
    photoNote: "Sawirradu waa tusaalooyin AI ah; ma aha sawirro dhab ah oo cuntooyinka Baba Sultan.",
    footerText: "Mahadsanid booqashadaada.",
    itemCount: "shay",
    itemsCountLabel: "shay",
    showingResults: "Waxaa muuqda",
    noResults: "Ma jiro wax ku habboon raadintaada.",
    resetFilters: "Muuji dhammaan",
    pricePending: "Qiimaha wali lama xaqiijin",
    confirmation: "Qiime sugaya xaqiijin",
    photoPlaceholder: "Sawir sax ah ayaa halkan lagu dari doonaa",
    illustrative: "Sawir tusaale ah",
    unavailable: "Hadda lama heli karo",
    small: "Yar",
    large: "Weyn",
    loadError: "Liiska lama soo gelin. Hubi in dhammaan faylasha mashruucu ku jiraan hal gal.",
    fileMode: "Waxaad furtay HTML si toos ah. Xir boggan, kadib laba jeer guji START-MENU.bat.",
    offersTitle: "Dalabyada Gaarka ah",
    regularPrice: "Qiimaha caadiga ah",
    offerPrice: "Qiimaha dalabka",
    offerIncluded: "Waxa ku jira",
    orderNow: "Dalbo Hadda",
    addToOrder: "Ku dar Dalabka",
    saveChanges: "Kaydi Isbeddelka",
    reviewOrder: "Eeg oo Dir Dalabka",
    whatsappFab: "Dalabka WhatsApp",
    whatsappFooterPrefix: "Dalabyada WhatsApp",
    quantityLabel: "Tirada",
    orderSummaryTitle: "Faahfaahinta Dalabka",
    emptyOrderTitle: "Dalabkaagu waa madhan yahay",
    emptyOrderCopy: "Dooro cunto ama cabitaan ka mid ah liiska si aad ugu diyaariso farriinta WhatsApp.",
    browseMenu: "Eeg Liiska Cuntada",
    chatDirectly: "La hadal makhaayadda WhatsApp",
    customerNoteLabel: "Faahfaahin dheeraad ah (ikhtiyaari)",
    customerNotePlaceholder: "Tusaale: basbaas yar ama wax codsi ah…",
    totalLabel: "Wadarta Guud",
    noExtraFeesNote: "Qiimayaashu waa kuwo toos ah oo menu-ga ah; laguma darin khidmad dheeraad ah.",
    whatsappConfirmNote: "Markaad gujiso U dir WhatsApp, WhatsApp ayaa kuu furmaya si aad u hubiso una dirto dalabkaaga.",
    emptyOrderError: "Fadlan ugu yaraan hal shay ku dar dalabka ka hor intaadan dirin.",
    clearOrder: "Masax Dalabka",
    sendViaWhatsApp: "U dir WhatsApp",
    removeItem: "Ka saar",
    close: "Xir",
    decreaseQty: "Yaree tirada",
    increaseQty: "Kordhi tirada",
    qrPrintLink: "Kaarka QR ee Daabacaadda",
    imageCreditsLink: "Ilaha Sawirrada",
    customizeItem: "Dooro Ikhtiyaar",
    freeOptionsHint: "Doorashooyin bilaash ah (ikhtiyaari)",
    editOptions: "Beddel Doorashada"
  },
  ar: {
    skip: "انتقل إلى قائمة الطعام",
    tagline: "نكهة مميزة في مكان واحد.",
    welcome: "أهلاً وسهلاً",
    menuTitle: "قائمة الطعام",
    heroCopy: "أطعمة ومشروبات بابا سلطان.",
    priceAlert: "تم اعتماد أسعار قائمة الطعام.",
    heroOrderCta: "جهّز طلبك عبر واتساب",
    searchPlaceholder: "ابحث عن طبق أو مشروب…",
    searchLabel: "ابحث في القائمة",
    clearSearch: "مسح البحث",
    allCategories: "الكل",
    loading: "يتم تحميل قائمة الطعام…",
    translationNote: "تم اعتماد جميع الأصناف واللغات والأسعار من إدارة بابا سلطان.",
    photoNote: "الصور المعروضة توضيحية مولّدة بالذكاء الاصطناعي، وليست صوراً فعلية لأطباق بابا سلطان.",
    footerText: "شكراً لزيارتكم.",
    itemCount: "صنف",
    itemsCountLabel: "أصناف",
    showingResults: "النتائج المعروضة",
    noResults: "لا توجد أصناف مطابقة لبحثك.",
    resetFilters: "عرض جميع الأصناف",
    pricePending: "السعر لم يُعتمد بعد",
    confirmation: "السعر بانتظار التأكيد",
    photoPlaceholder: "ستُضاف صورة مناسبة لاحقاً",
    illustrative: "صورة توضيحية",
    unavailable: "غير متوفر حالياً",
    small: "صغير",
    large: "كبير",
    loadError: "تعذر تحميل القائمة. تأكد من وجود جميع ملفات المشروع داخل مجلد واحد.",
    fileMode: "تم فتح HTML مباشرة. أغلق الصفحة ثم انقر مرتين على START-MENU.bat لتشغيل الموقع.",
    offersTitle: "العروض الخاصة",
    regularPrice: "السعر العادي",
    offerPrice: "سعر العرض",
    offerIncluded: "محتويات العرض",
    orderNow: "اطلب الآن",
    addToOrder: "أضف إلى الطلب",
    saveChanges: "حفظ التعديلات",
    reviewOrder: "مراجعة وإرسال الطلب",
    whatsappFab: "طلبات واتساب",
    whatsappFooterPrefix: "للطلب عبر واتساب",
    quantityLabel: "الكمية",
    orderSummaryTitle: "ملخص الطلب",
    emptyOrderTitle: "قائمة طلبك فارغة",
    emptyOrderCopy: "اختر أصنافك من القائمة لتجهيز رسالة الطلب وإرسالها عبر واتساب.",
    browseMenu: "تصفح القائمة",
    chatDirectly: "تواصل مع المطعم عبر واتساب",
    customerNoteLabel: "ملاحظة إضافية للطلب (اختياري)",
    customerNotePlaceholder: "مثال: بدون شطة أو ملاحظة خاصة…",
    totalLabel: "الإجمالي",
    noExtraFeesNote: "الأسعار مطابقة للقائمة دون أي رسوم إضافية.",
    whatsappConfirmNote: "عند الضغط على إرسال، سيُفتح تطبيق واتساب برسالتك الجاهزة لمراجعتها وتأكيد الإرسال.",
    emptyOrderError: "يرجى إضافة صنف واحد على الأقل قبل فتح واتساب.",
    clearOrder: "إفراغ الطلب",
    sendViaWhatsApp: "إرسال عبر واتساب",
    removeItem: "حذف الصنف",
    close: "إغلاق",
    decreaseQty: "إنقاص الكمية",
    increaseQty: "زيادة الكمية",
    qrPrintLink: "صفحة طباعة رمز QR",
    imageCreditsLink: "مصادر الصور",
    customizeItem: "تخصيص الخيارات",
    freeOptionsHint: "خيارات تحضير مجانية (اختياري)",
    editOptions: "تعديل الخيارات"
  },
  en: {
    skip: "Skip to menu",
    tagline: "Great taste, all in one place.",
    welcome: "Welcome",
    menuTitle: "Our Menu",
    heroCopy: "Food and drinks at Baba Sultan.",
    priceAlert: "Menu prices have been confirmed.",
    heroOrderCta: "Build Your WhatsApp Order",
    searchPlaceholder: "Search dishes or drinks…",
    searchLabel: "Search menu",
    clearSearch: "Clear search",
    allCategories: "All",
    loading: "Loading the menu…",
    translationNote: "All menu items, translations, and prices have been confirmed.",
    photoNote: "These are AI-generated illustrative images, not actual photographs of Baba Sultan meals.",
    footerText: "Thank you for visiting.",
    itemCount: "items",
    itemsCountLabel: "items",
    showingResults: "Showing",
    noResults: "No menu items match your search.",
    resetFilters: "Show all items",
    pricePending: "Price not confirmed yet",
    confirmation: "Price pending confirmation",
    photoPlaceholder: "A suitable photo will be added here",
    illustrative: "Illustrative image",
    unavailable: "Currently unavailable",
    small: "Small",
    large: "Large",
    loadError: "The menu could not be loaded. Make sure all project files are in the same folder.",
    fileMode: "You opened the HTML file directly. Close this tab, then double-click START-MENU.bat.",
    offersTitle: "Special Offers",
    regularPrice: "Regular price",
    offerPrice: "Offer price",
    offerIncluded: "Offer includes",
    orderNow: "Order Now",
    addToOrder: "Add to Order",
    saveChanges: "Save Changes",
    reviewOrder: "Review & Send Order",
    whatsappFab: "WhatsApp Orders",
    whatsappFooterPrefix: "WhatsApp Orders",
    quantityLabel: "Quantity",
    orderSummaryTitle: "Order Summary",
    emptyOrderTitle: "Your order is empty",
    emptyOrderCopy: "Choose items from the menu to prepare your WhatsApp order message.",
    browseMenu: "Browse Menu",
    chatDirectly: "Message Restaurant on WhatsApp",
    customerNoteLabel: "Customer note (optional)",
    customerNotePlaceholder: "Example: less spice or special request…",
    totalLabel: "Total",
    noExtraFeesNote: "Prices match the menu directly with no extra charges.",
    whatsappConfirmNote: "Pressing Send opens WhatsApp with your prepared order so you can review and send it.",
    emptyOrderError: "Please add at least one item before opening WhatsApp.",
    clearOrder: "Clear Order",
    sendViaWhatsApp: "Send via WhatsApp",
    removeItem: "Remove item",
    close: "Close",
    decreaseQty: "Decrease quantity",
    increaseQty: "Increase quantity",
    qrPrintLink: "QR Print Page",
    imageCreditsLink: "Image credits",
    customizeItem: "Customize Options",
    freeOptionsHint: "Free preparation options (optional)",
    editOptions: "Edit Options"
  }
};

const IMAGE_PLACEHOLDER = `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="7" width="30" height="26" rx="3"/><circle cx="14" cy="15" r="3"/><path d="m7 29 9-8 5 4 5-6 7 8"/></svg>`;
const LANG_KEY = "baba-sultan-menu-language";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function getSafeStorage() {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch (_) {
    return null;
  }
}

export function createMenuController(doc = document, win = window) {
  const storage = getSafeStorage();
  const state = {
    data: null,
    lang: safeInitialLanguage(),
    categoryFilter: "all",
    searchQuery: "",
    selectedSizes: new Map(),
    order: createEmptyOrder(),
    modalEntryId: null,
    modalSizeId: null,
    modalQty: 1,
    modalCustomizations: {},
    editingLineKey: null
  };

  function safeInitialLanguage() {
    try {
      const saved = storage?.getItem(LANG_KEY);
      return ["ar", "so", "en"].includes(saved) ? saved : "so";
    } catch (_) {
      return "so";
    }
  }

  function getSelectedSizeId(item) {
    if (item.pricing?.type !== "sizes" || !Array.isArray(item.pricing.sizes) || !item.pricing.sizes.length) {
      return null;
    }
    return state.selectedSizes.get(item.id) || item.pricing.sizes[0].id;
  }

  function getLineQty(itemId, sizeId = null) {
    const key = makeOrderLineKey(itemId, sizeId);
    const match = state.order.lines.find((line) => line.key === key);
    return match ? match.quantity : 0;
  }

  function applyStaticTranslations() {
    const lang = state.lang;
    const labels = UI_TEXT[lang];
    doc.documentElement.lang = lang;
    doc.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

    doc.querySelectorAll("[data-lang]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
    });

    doc.querySelectorAll("[data-i18n]").forEach((node) => {
      const value = labels[node.dataset.i18n];
      if (value) node.textContent = value;
    });

    doc.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
      const value = labels[node.dataset.i18nPlaceholder];
      if (value) node.setAttribute("placeholder", value);
    });

    const searchInput = doc.getElementById("menu-search");
    if (searchInput) searchInput.setAttribute("aria-label", labels.searchLabel);
    const clearSearchBtn = doc.getElementById("clear-search");
    if (clearSearchBtn) clearSearchBtn.setAttribute("aria-label", labels.clearSearch);
    const modalClose = doc.getElementById("modal-close");
    if (modalClose) modalClose.setAttribute("aria-label", labels.close);
    const drawerClose = doc.getElementById("drawer-close");
    if (drawerClose) drawerClose.setAttribute("aria-label", labels.close);
    const decBtn = doc.getElementById("modal-qty-dec");
    if (decBtn) decBtn.setAttribute("aria-label", labels.decreaseQty);
    const incBtn = doc.getElementById("modal-qty-inc");
    if (incBtn) incBtn.setAttribute("aria-label", labels.increaseQty);
    const fab = doc.getElementById("whatsapp-fab");
    if (fab) fab.setAttribute("aria-label", labels.whatsappFab);

    renderContactPoints();
  }

  function renderContactPoints() {
    const labels = UI_TEXT[state.lang];
    const contact = resolveContact(state.data);
    const footerLink = doc.getElementById("footer-whatsapp-link");
    if (footerLink) {
      if (contact.whatsappUrl && contact.whatsappDisplay) {
        footerLink.textContent = `${labels.whatsappFooterPrefix}: ${contact.whatsappDisplay}`;
        footerLink.setAttribute("href", contact.whatsappUrl);
        footerLink.setAttribute("target", "_blank");
        footerLink.setAttribute("rel", "noopener noreferrer");
      } else {
        footerLink.textContent = labels.whatsappFooterPrefix;
      }
    }

    const drawerContactLine = doc.getElementById("drawer-contact-line");
    if (drawerContactLine) {
      drawerContactLine.textContent = contact.whatsappDisplay
        ? `${labels.whatsappFooterPrefix}: ${contact.whatsappDisplay}`
        : "";
    }
  }

  function setLanguage(lang) {
    if (!UI_TEXT[lang]) return;
    state.lang = lang;
    try {
      storage?.setItem(LANG_KEY, lang);
    } catch (_) {
      /* ignore */
    }
    applyStaticTranslations();
    if (state.data) {
      renderMenu();
      renderOrderBar();
      if (!doc.getElementById("order-drawer")?.hidden) renderOrderDrawer();
      if (!doc.getElementById("item-modal")?.hidden && state.modalEntryId) {
        openItemModal(
          state.modalEntryId,
          state.modalSizeId,
          state.modalQty,
          state.modalCustomizations,
          state.editingLineKey
        );
      }
    }
  }

  function renderMedia(image, alt, lang, className = "item-media", gallery = []) {
    const labels = UI_TEXT[lang];
    const images = [
      image,
      ...(Array.isArray(gallery) ? gallery.map((entry) => entry?.url).filter(Boolean) : [])
    ].filter(Boolean);

    if (images.length) {
      const imageMarkup = images
        .map((src, index) => {
          const altText =
            index === 0
              ? alt
              : gallery[index - 1]?.alt
                ? localizedText(gallery[index - 1].alt, lang)
                : alt;
          return `<img src="${escapeHtml(src)}" alt="${escapeHtml(altText)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
        })
        .join("");
      return `<div class="${className}${images.length > 1 ? ` media-gallery media-gallery-${Math.min(images.length, 3)}` : ""}">${imageMarkup}<span class="image-disclaimer">${escapeHtml(labels.illustrative)}</span><div class="photo-placeholder" hidden>${IMAGE_PLACEHOLDER}<span>${escapeHtml(labels.photoPlaceholder)}</span></div></div>`;
    }
    return `<div class="${className}"><div class="photo-placeholder">${IMAGE_PLACEHOLDER}<span>${escapeHtml(labels.photoPlaceholder)}</span></div></div>`;
  }

  function renderPriceBlock(item, lang) {
    const labels = UI_TEXT[lang];
    const pricing = item.pricing;
    if (!pricing || pricing.type === "pending") {
      return `<div class="pending-price">${escapeHtml(labels.pricePending)}</div>`;
    }
    if (pricing.type === "sizes") {
      const selectedSizeId = getSelectedSizeId(item);
      const buttons = (pricing.sizes || [])
        .map((size) => {
          const sizeName = localizedText(size.label, lang);
          const pressed = size.id === selectedSizeId;
          return `<button type="button" class="size-choice-btn" data-action="select-size" data-id="${escapeHtml(item.id)}" data-size="${escapeHtml(size.id)}" aria-pressed="${pressed}"><span>${escapeHtml(sizeName)}</span><strong>${formatMoney(size.amount, pricing.currency)}</strong></button>`;
        })
        .join("");
      return `<div class="size-selector-group" role="group" aria-label="${escapeHtml(localizedText(item.name, lang))}">${buttons}</div>`;
    }
    return `<div class="price-list"><div class="price-option"><strong>${formatMoney(pricing.amount, pricing.currency)}</strong></div></div>`;
  }

  function renderCardOrderControl(entryId, sizeId, available = true) {
    const labels = UI_TEXT[state.lang];
    if (!available) {
      return `<span class="availability-note">${escapeHtml(labels.unavailable)}</span>`;
    }
    const qty = getLineQty(entryId, sizeId);
    const key = makeOrderLineKey(entryId, sizeId);
    if (qty > 0) {
      return `<div class="card-stepper" data-line-key="${escapeHtml(key)}">
        <button type="button" class="qty-btn" data-action="card-dec" data-id="${escapeHtml(entryId)}" data-size="${escapeHtml(sizeId || "")}" aria-label="${escapeHtml(labels.decreaseQty)}">−</button>
        <span class="qty-val">${qty}</span>
        <button type="button" class="qty-btn" data-action="card-inc" data-id="${escapeHtml(entryId)}" data-size="${escapeHtml(sizeId || "")}" aria-label="${escapeHtml(labels.increaseQty)}">+</button>
      </div>`;
    }
    return `<button type="button" class="order-add-btn" data-action="card-add" data-id="${escapeHtml(entryId)}" data-size="${escapeHtml(sizeId || "")}">${escapeHtml(labels.orderNow)}</button>`;
  }

  function renderItem(item) {
    const lang = state.lang;
    const labels = UI_TEXT[lang];
    const name = localizedText(item.name, lang);
    const description = localizedText(item.description, lang);
    const selectedSizeId = getSelectedSizeId(item);
    const groups = getCustomizationGroups({ kind: "item", entry: item });
    const subtitleMarkup =
      item.sourceName && item.sourceName !== name
        ? `<p class="item-source-sub">${escapeHtml(item.sourceName)}</p>`
        : "";
    const descriptionMarkup = description ? `<p class="item-description">${escapeHtml(description)}</p>` : "";
    const customizeMarkup =
      groups.length > 0 && item.available !== false
        ? `<button type="button" class="card-customize-btn" data-action="open-modal" data-id="${escapeHtml(item.id)}">+ ${escapeHtml(labels.customizeItem)}</button>`
        : "";

    return `<article class="menu-card" data-item-id="${escapeHtml(item.id)}">
      <button type="button" class="card-media-trigger" data-action="open-modal" data-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(name)}">
        ${renderMedia(item.image, name, lang)}
      </button>
      <div class="card-body">
        <div class="card-topline">
          <h4><button type="button" class="card-title-trigger" data-action="open-modal" data-id="${escapeHtml(item.id)}">${escapeHtml(name)}</button></h4>
        </div>
        ${subtitleMarkup}
        ${descriptionMarkup}
        ${renderPriceBlock(item, lang)}
        <div class="card-order-slot">
          ${renderCardOrderControl(item.id, selectedSizeId, item.available !== false)}
        </div>
        ${customizeMarkup}
      </div>
    </article>`;
  }

  function renderPromotion(offer) {
    const lang = state.lang;
    const labels = UI_TEXT[lang];
    const name = localizedText(offer.name, lang);
    const included = (offer.includes || []).map((line) => localizedText(line, lang)).filter(Boolean);
    const groups = getCustomizationGroups({ kind: "offer", entry: offer });
    const normalPrice =
      offer.regularPrice && Number.isFinite(offer.regularPrice.amount)
        ? `<div class="offer-regular"><span>${escapeHtml(labels.regularPrice)}</span><s>${formatMoney(offer.regularPrice.amount, offer.regularPrice.currency)}</s></div>`
        : "";
    const offerPrice =
      offer.offerPrice && Number.isFinite(offer.offerPrice.amount)
        ? `<div class="offer-sale"><span>${escapeHtml(labels.offerPrice)}</span><strong>${formatMoney(offer.offerPrice.amount, offer.offerPrice.currency)}</strong></div>`
        : "";
    const includedMarkup = included.length
      ? `<div class="offer-includes"><h5>${escapeHtml(labels.offerIncluded)}</h5><ul>${included.map((text) => `<li>${escapeHtml(text)}</li>`).join("")}</ul></div>`
      : "";
    const description = localizedText(offer.description, lang);
    const customizeMarkup =
      groups.length > 0
        ? `<button type="button" class="card-customize-btn" data-action="open-modal" data-id="${escapeHtml(offer.id)}">+ ${escapeHtml(labels.customizeItem)}</button>`
        : "";

    return `<article class="offer-card" data-item-id="${escapeHtml(offer.id)}">
      <button type="button" class="card-media-trigger" data-action="open-modal" data-id="${escapeHtml(offer.id)}" aria-label="${escapeHtml(name)}">
        ${renderMedia(offer.image, name, lang, "offer-media", offer.imageGallery || [])}
      </button>
      <div class="card-body">
        <h4><button type="button" class="card-title-trigger" data-action="open-modal" data-id="${escapeHtml(offer.id)}">${escapeHtml(name)}</button></h4>
        ${description ? `<p class="item-description">${escapeHtml(description)}</p>` : ""}
        <div class="offer-prices">${normalPrice}${offerPrice}</div>
        ${includedMarkup}
        <div class="card-order-slot">
          ${renderCardOrderControl(offer.id, null, true)}
        </div>
        ${customizeMarkup}
      </div>
    </article>`;
  }

  function renderMenu() {
    if (!state.data) return;
    const lang = state.lang;
    const labels = UI_TEXT[lang];
    const data = state.data;
    const nav = doc.getElementById("category-nav");
    const content = doc.getElementById("menu-content");
    const statusLine = doc.getElementById("menu-status-line");
    const clearSearchBtn = doc.getElementById("clear-search");

    if (clearSearchBtn) clearSearchBtn.hidden = !state.searchQuery;

    if (data.meta?.pricesApproved === true) {
      const alert = doc.getElementById("price-alert");
      if (alert) alert.hidden = true;
    }

    const categories = [...data.categories].sort((a, b) => a.sortOrder - b.sortOrder);
    const allItems = [...data.items].sort((a, b) => a.sortOrder - b.sortOrder);
    const offersEnabled = data.promotions?.enabled === true;
    const offers = offersEnabled
      ? [...(data.promotions.items || [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      : [];

    if (!offersEnabled && state.categoryFilter === "special-offers") {
      state.categoryFilter = "all";
    }

    const filterTabs = [
      `<button type="button" class="category-link" data-action="filter-cat" data-cat="all" aria-pressed="${state.categoryFilter === "all"}">${escapeHtml(labels.allCategories)}</button>`,
      ...categories.map((category) => {
        const name = localizedText(category.name, lang);
        const pressed = state.categoryFilter === category.id;
        return `<button type="button" class="category-link" data-action="filter-cat" data-cat="${escapeHtml(category.id)}" aria-pressed="${pressed}">${escapeHtml(name)}</button>`;
      })
    ];

    if (offersEnabled && offers.length) {
      filterTabs.push(
        `<button type="button" class="category-link category-link-offer" data-action="filter-cat" data-cat="special-offers" aria-pressed="${state.categoryFilter === "special-offers"}">${escapeHtml(labels.offersTitle)}</button>`
      );
    }

    nav.innerHTML = filterTabs.join("");

    const sections = [];
    let visibleCount = 0;

    if (state.categoryFilter !== "special-offers") {
      const filteredItems = filterMenuItems(allItems, {
        categoryId: state.categoryFilter,
        query: state.searchQuery
      });
      visibleCount += filteredItems.length;

      categories.forEach((category) => {
        if (state.categoryFilter !== "all" && state.categoryFilter !== category.id) return;
        const group = filteredItems.filter((entry) => entry.categoryId === category.id);
        if (!group.length) return;
        const categoryName = localizedText(category.name, lang);
        sections.push(`<section class="menu-section" id="${escapeHtml(category.id)}">
          <div class="section-heading">
            <h3>${escapeHtml(categoryName)}</h3>
            <span class="section-count">${group.length} ${escapeHtml(labels.itemCount)}</span>
          </div>
          <div class="item-grid">${group.map((entry) => renderItem(entry)).join("")}</div>
        </section>`);
      });
    }

    if (offersEnabled && offers.length && (state.categoryFilter === "all" || state.categoryFilter === "special-offers")) {
      const matchingOffers = filterMenuItems(offers, { categoryId: "all", query: state.searchQuery });
      if (matchingOffers.length) {
        visibleCount += matchingOffers.length;
        sections.push(`<section class="menu-section promotions-section" id="special-offers">
          <div class="section-heading">
            <h3>${escapeHtml(labels.offersTitle)}</h3>
            <span class="section-count">${matchingOffers.length} ${escapeHtml(labels.itemCount)}</span>
          </div>
          <div class="offer-grid">${matchingOffers.map((offer) => renderPromotion(offer)).join("")}</div>
        </section>`);
      }
    }

    if (statusLine) {
      statusLine.textContent = `${labels.showingResults}: ${visibleCount} ${labels.itemsCountLabel}`;
    }

    if (!sections.length) {
      content.innerHTML = `<div class="empty-results">
        <p>${escapeHtml(labels.noResults)}</p>
        <button type="button" class="reset-filters-btn" data-action="reset-filters">${escapeHtml(labels.resetFilters)}</button>
      </div>`;
    } else {
      content.innerHTML = sections.join("");
    }

    content.querySelectorAll(".item-media img, .offer-media img").forEach((img) => {
      img.addEventListener(
        "error",
        () => {
          img.hidden = true;
          const fallback = img.parentElement?.querySelector(".photo-placeholder");
          if (fallback) fallback.hidden = false;
        },
        { once: true }
      );
    });
  }

  function renderOrderBar() {
    if (!state.data) return;
    const labels = UI_TEXT[state.lang];
    const summary = calculateOrderSummary(state.order, state.data, state.lang);
    const bar = doc.getElementById("order-bar");
    const fab = doc.getElementById("whatsapp-fab");
    const countNode = doc.getElementById("order-bar-count");
    const totalNode = doc.getElementById("order-bar-total");

    if (summary.totalCount > 0) {
      if (countNode) countNode.textContent = `${summary.totalCount} ${labels.itemsCountLabel}`;
      if (totalNode) totalNode.textContent = formatMoney(summary.totalAmount, summary.currency);
      if (bar) bar.hidden = false;
      if (fab) fab.hidden = true;
    } else {
      if (bar) bar.hidden = true;
      if (fab) fab.hidden = false;
    }
  }

  function renderOrderDrawer() {
    if (!state.data) return;
    const labels = UI_TEXT[state.lang];
    const summary = calculateOrderSummary(state.order, state.data, state.lang);
    const body = doc.getElementById("drawer-body");
    const totalNode = doc.getElementById("drawer-total");
    const noteInput = doc.getElementById("order-note");
    const sendLink = doc.getElementById("whatsapp-send-link");
    const clearBtn = doc.getElementById("clear-order-btn");
    const errorNode = doc.getElementById("drawer-error");

    renderContactPoints();
    if (errorNode) {
      errorNode.hidden = true;
      errorNode.textContent = "";
    }

    if (noteInput && noteInput.value !== state.order.note) {
      noteInput.value = state.order.note;
    }

    if (!summary.lines.length) {
      const directUrl = buildDirectWhatsAppUrl(state.data);
      body.innerHTML = `<div class="drawer-empty">
        <h4>${escapeHtml(labels.emptyOrderTitle)}</h4>
        <p>${escapeHtml(labels.emptyOrderCopy)}</p>
        <div class="drawer-empty-actions">
          <button type="button" class="drawer-browse-btn" data-action="close-drawer">${escapeHtml(labels.browseMenu)}</button>
          ${directUrl ? `<a class="drawer-direct-wa" href="${escapeHtml(directUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(labels.chatDirectly)}</a>` : ""}
        </div>
      </div>`;
      if (totalNode) totalNode.textContent = formatMoney(0, "USD");
      if (clearBtn) clearBtn.disabled = true;
      if (sendLink) {
        sendLink.setAttribute("href", "#order-drawer");
        sendLink.setAttribute("aria-disabled", "true");
        sendLink.classList.add("is-disabled");
      }
      return;
    }

    body.innerHTML = `<ul class="drawer-line-list">
      ${summary.lines
        .map((line) => {
          const sizeTag = line.sizeLabel ? `<span class="drawer-line-size">${escapeHtml(line.sizeLabel)}</span>` : "";
          const thumbMarkup = line.image
            ? `<img class="drawer-line-thumb" src="${escapeHtml(line.image)}" alt="${escapeHtml(line.name)}" width="52" height="52" loading="lazy" decoding="async">`
            : "";
          const detailsMarkup = line.customizationDetails.length
            ? `<ul class="drawer-line-customizations">${line.customizationDetails
                .map((d) => `<li><span>${escapeHtml(d.groupLabel)}:</span> <strong>${escapeHtml(d.valueText)}</strong></li>`)
                .join("")}</ul>`
            : "";
          const editBtnMarkup = line.supportsCustomization
            ? `<button type="button" class="drawer-edit-btn" data-action="drawer-edit" data-key="${escapeHtml(line.key)}">${escapeHtml(labels.editOptions)}</button>`
            : "";

          return `<li class="drawer-line" data-line-key="${escapeHtml(line.key)}">
            <div class="drawer-line-main">
              <div class="drawer-line-head">
                <div class="drawer-line-ident">
                  ${thumbMarkup}
                  <div>
                    <strong>${escapeHtml(line.name)}</strong>
                    <div class="drawer-line-meta">
                      ${sizeTag ? `${sizeTag}<span aria-hidden="true"> · </span>` : ""}
                      <span>${formatMoney(line.unitPrice, line.currency)}</span>
                    </div>
                  </div>
                </div>
                <button type="button" class="drawer-remove-btn" data-action="drawer-remove" data-key="${escapeHtml(line.key)}" aria-label="${escapeHtml(labels.removeItem)}">×</button>
              </div>
              ${detailsMarkup}
              <div class="drawer-line-controls">
                <div class="qty-stepper">
                  <button type="button" class="qty-btn" data-action="drawer-dec" data-key="${escapeHtml(line.key)}" aria-label="${escapeHtml(labels.decreaseQty)}">−</button>
                  <span class="qty-val">${line.quantity}</span>
                  <button type="button" class="qty-btn" data-action="drawer-inc" data-key="${escapeHtml(line.key)}" aria-label="${escapeHtml(labels.increaseQty)}">+</button>
                </div>
                ${editBtnMarkup}
                <strong class="drawer-line-subtotal">${formatMoney(line.subtotal, line.currency)}</strong>
              </div>
            </div>
          </li>`;
        })
        .join("")}
    </ul>`;

    if (totalNode) totalNode.textContent = formatMoney(summary.totalAmount, summary.currency);
    if (clearBtn) clearBtn.disabled = false;

    const waUrl = buildWhatsAppOrderUrl(state.order, state.data, state.lang);
    if (sendLink) {
      if (waUrl) {
        sendLink.setAttribute("href", waUrl);
        sendLink.removeAttribute("aria-disabled");
        sendLink.classList.remove("is-disabled");
      } else {
        sendLink.setAttribute("href", "#order-drawer");
        sendLink.setAttribute("aria-disabled", "true");
        sendLink.classList.add("is-disabled");
      }
    }
  }

  function updateModalSubtotal() {
    if (!state.data || !state.modalEntryId) return;
    const match = getCatalogEntry(state.data, state.modalEntryId);
    const priceInfo = resolveEntryUnitPrice(match, state.modalSizeId);
    const unitPriceNode = doc.getElementById("modal-unit-price");
    const subtotalNode = doc.getElementById("modal-subtotal");
    const qtyNode = doc.getElementById("modal-qty-val");
    if (qtyNode) qtyNode.textContent = String(state.modalQty);
    if (unitPriceNode) {
      unitPriceNode.textContent = priceInfo ? formatMoney(priceInfo.amount, priceInfo.currency) : "";
    }
    if (subtotalNode) {
      subtotalNode.textContent = priceInfo
        ? formatMoney(priceInfo.amount * state.modalQty, priceInfo.currency)
        : "";
    }
  }

  function openItemModal(
    entryId,
    presetSizeId = null,
    presetQty = 1,
    presetCustomizations = null,
    editingLineKey = null
  ) {
    if (!state.data) return;
    const match = getCatalogEntry(state.data, entryId);
    if (!match) return;
    const entry = match.entry;
    const lang = state.lang;
    const labels = UI_TEXT[lang];
    const modal = doc.getElementById("item-modal");
    const media = doc.getElementById("modal-media");
    const sourceNode = doc.getElementById("modal-source");
    const titleNode = doc.getElementById("modal-title");
    const descNode = doc.getElementById("modal-description");
    const includesNode = doc.getElementById("modal-includes");
    const sizesNode = doc.getElementById("modal-sizes");
    const addonsNode = doc.getElementById("modal-addons");
    const addBtn = doc.getElementById("modal-add-btn");

    const sameSessionReRender = state.modalEntryId === entryId && state.editingLineKey === editingLineKey && presetCustomizations === null;
    state.modalEntryId = entryId;
    state.editingLineKey = editingLineKey;
    state.modalQty = Math.max(1, presetQty);

    if (presetCustomizations && typeof presetCustomizations === "object") {
      state.modalCustomizations = structuredClone(presetCustomizations);
    } else if (!sameSessionReRender) {
      // Do not pre-select unnecessary defaults (§7)
      state.modalCustomizations = {};
    }

    const name = localizedText(entry.name, lang);
    if (media) {
      media.innerHTML = renderMedia(
        entry.image,
        name,
        lang,
        "item-media",
        match.kind === "offer" ? entry.imageGallery || [] : []
      );
      media.querySelectorAll("img").forEach((img) => {
        img.addEventListener(
          "error",
          () => {
            img.hidden = true;
            const fallback = img.parentElement?.querySelector(".photo-placeholder");
            if (fallback) fallback.hidden = false;
          },
          { once: true }
        );
      });
    }

    if (sourceNode) {
      sourceNode.textContent = entry.sourceName && entry.sourceName !== name ? entry.sourceName : "";
      sourceNode.hidden = !sourceNode.textContent;
    }
    if (titleNode) titleNode.textContent = name;
    if (descNode) {
      const desc = localizedText(entry.description, lang);
      descNode.textContent = desc;
      descNode.hidden = !desc;
    }

    if (includesNode) {
      const lines = (entry.includes || []).map((line) => localizedText(line, lang)).filter(Boolean);
      if (lines.length) {
        includesNode.innerHTML = `<h4>${escapeHtml(labels.offerIncluded)}</h4><ul>${lines.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`;
        includesNode.hidden = false;
      } else {
        includesNode.innerHTML = "";
        includesNode.hidden = true;
      }
    }

    if (match.kind === "item" && entry.pricing?.type === "sizes") {
      const sizes = entry.pricing.sizes || [];
      state.modalSizeId = presetSizeId || getSelectedSizeId(entry) || sizes[0]?.id || null;
      sizesNode.innerHTML = sizes
        .map((s) => {
          const pressed = s.id === state.modalSizeId;
          return `<button type="button" class="size-choice-btn" data-action="modal-size" data-size="${escapeHtml(s.id)}" aria-pressed="${pressed}"><span>${escapeHtml(localizedText(s.label, lang))}</span><strong>${formatMoney(s.amount, entry.pricing.currency)}</strong></button>`;
        })
        .join("");
      sizesNode.hidden = false;
    } else {
      state.modalSizeId = null;
      sizesNode.innerHTML = "";
      sizesNode.hidden = true;
    }

    const groups = getCustomizationGroups(match);
    if (addonsNode) {
      if (groups.length && (match.kind === "offer" || entry.available !== false)) {
        addonsNode.innerHTML = `
          <div class="modal-addons-head">
            <p>${escapeHtml(labels.freeOptionsHint)}</p>
          </div>
          ${groups
            .map((group) => {
              const isMulti = group.type === "multi";
              const inputType = isMulti ? "checkbox" : "radio";
              const currentSelection = state.modalCustomizations[group.id];
              const optionsHtml = group.options
                .map((opt) => {
                  const checked = isMulti
                    ? Array.isArray(currentSelection) && currentSelection.includes(opt.id)
                    : currentSelection === opt.id;
                  return `<label class="custom-option${checked ? " is-selected" : ""}">
                    <input
                      type="${inputType}"
                      name="custom-${escapeHtml(group.id)}"
                      value="${escapeHtml(opt.id)}"
                      data-group-id="${escapeHtml(group.id)}"
                      data-group-type="${escapeHtml(group.type || "single")}"
                      ${checked ? "checked" : ""}
                    >
                    <span>${escapeHtml(localizedText(opt.label, lang))}</span>
                  </label>`;
                })
                .join("");

              return `<fieldset class="custom-group" data-group="${escapeHtml(group.id)}">
                <legend class="custom-group-title">${escapeHtml(localizedText(group.label, lang))}</legend>
                <div class="custom-options-grid">${optionsHtml}</div>
              </fieldset>`;
            })
            .join("")}`;
        addonsNode.hidden = false;
      } else {
        addonsNode.innerHTML = "";
        addonsNode.hidden = true;
      }
    }

    if (addBtn) {
      const available = match.kind === "offer" || entry.available !== false;
      addBtn.disabled = !available;
      if (!available) {
        addBtn.textContent = labels.unavailable;
      } else {
        addBtn.textContent = state.editingLineKey ? labels.saveChanges : labels.addToOrder;
      }
    }

    updateModalSubtotal();
    const wasHidden = modal.hidden;
    modal.hidden = false;
    if (wasHidden) {
      modalOpener = doc.activeElement;
      focusDialog("item-modal", "modal-close");
    }
  }

  let modalOpener = null;
  let drawerOpener = null;

  function getDialogFocusable(dialogId) {
    const dialog = doc.getElementById(dialogId);
    if (!dialog) return [];
    return [...dialog.querySelectorAll(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )].filter((node) => !node.closest("[hidden]") && node.getAttribute("aria-hidden") !== "true");
  }

  function focusDialog(dialogId, fallbackId) {
    const first = getDialogFocusable(dialogId)[0] || doc.getElementById(fallbackId);
    first?.focus();
  }

  function restoreDialogFocus(opener, fallbackId) {
    if (opener?.isConnected && !opener.closest("[hidden]") && typeof opener.focus === "function") {
      opener.focus();
      return;
    }
    doc.getElementById(fallbackId)?.focus();
  }

  function closeItemModal() {
    const modal = doc.getElementById("item-modal");
    if (modal) modal.hidden = true;
    state.modalEntryId = null;
    state.editingLineKey = null;
    state.modalCustomizations = {};
    const opener = modalOpener;
    modalOpener = null;
    if (!doc.getElementById("order-drawer")?.hidden) {
      restoreDialogFocus(opener, "drawer-close");
    } else {
      restoreDialogFocus(opener, "open-order-drawer");
    }
  }

  function openOrderDrawer() {
    const drawer = doc.getElementById("order-drawer");
    const wasHidden = !drawer || drawer.hidden;
    if (wasHidden) drawerOpener = doc.activeElement;
    renderOrderDrawer();
    if (drawer) {
      drawer.hidden = false;
      if (wasHidden) focusDialog("order-drawer", "drawer-close");
    }
  }

  function closeOrderDrawer() {
    const drawer = doc.getElementById("order-drawer");
    if (drawer) drawer.hidden = true;
    const opener = drawerOpener;
    drawerOpener = null;
    restoreDialogFocus(opener, "open-order-drawer");
  }

  function syncCardOrderSlots() {
    if (!state.data) return;
    doc.querySelectorAll(".menu-card[data-item-id]").forEach((card) => {
      const id = card.dataset.itemId;
      const item = (state.data.items || []).find((entry) => entry.id === id);
      const slot = card.querySelector(".card-order-slot");
      if (!item || !slot) return;
      const selectedSizeId = getSelectedSizeId(item);
      const nextHtml = renderCardOrderControl(item.id, selectedSizeId, item.available !== false);
      if (slot.innerHTML !== nextHtml) slot.innerHTML = nextHtml;
    });
    doc.querySelectorAll(".offer-card[data-item-id]").forEach((card) => {
      const id = card.dataset.itemId;
      const slot = card.querySelector(".card-order-slot");
      if (!id || !slot) return;
      const nextHtml = renderCardOrderControl(id, null, true);
      if (slot.innerHTML !== nextHtml) slot.innerHTML = nextHtml;
    });
  }

  function commitOrder(nextOrder) {
    state.order = nextOrder;
    safeSaveOrderDraft(storage, state.order);
    syncCardOrderSlots();
    renderOrderBar();
    if (!doc.getElementById("order-drawer")?.hidden) {
      renderOrderDrawer();
    }
  }

  let eventsBound = false;

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;

    if (doc.__babaSultanListenerAbort) {
      try {
        doc.__babaSultanListenerAbort.abort();
      } catch (_) {
        /* ignore */
      }
    }
    const AbortCtor = typeof win?.AbortController === "function" ? win.AbortController : null;
    const listenerAbort = AbortCtor ? new AbortCtor() : null;
    if (listenerAbort) doc.__babaSultanListenerAbort = listenerAbort;
    const listenerOpts = listenerAbort ? { signal: listenerAbort.signal } : undefined;
    const handledClicks = new WeakSet();

    doc.querySelectorAll("[data-lang]").forEach((button) => {
      button.addEventListener("click", () => setLanguage(button.dataset.lang), listenerOpts);
    });

    const searchInput = doc.getElementById("menu-search");
    if (searchInput) {
      searchInput.addEventListener("input", (event) => {
        state.searchQuery = event.target.value;
        renderMenu();
      }, listenerOpts);
    }

    const clearSearchBtn = doc.getElementById("clear-search");
    if (clearSearchBtn) {
      clearSearchBtn.addEventListener("click", () => {
        state.searchQuery = "";
        if (searchInput) searchInput.value = "";
        renderMenu();
        searchInput?.focus();
      }, listenerOpts);
    }

    const heroOrderBtn = doc.getElementById("hero-order-btn");
    if (heroOrderBtn) heroOrderBtn.addEventListener("click", openOrderDrawer, listenerOpts);
    const openDrawerBtn = doc.getElementById("open-order-drawer");
    if (openDrawerBtn) openDrawerBtn.addEventListener("click", openOrderDrawer, listenerOpts);
    const fabBtn = doc.getElementById("whatsapp-fab");
    if (fabBtn) fabBtn.addEventListener("click", openOrderDrawer, listenerOpts);
    const drawerCloseBtn = doc.getElementById("drawer-close");
    if (drawerCloseBtn) drawerCloseBtn.addEventListener("click", closeOrderDrawer, listenerOpts);
    const modalCloseBtn = doc.getElementById("modal-close");
    if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeItemModal, listenerOpts);

    const itemModal = doc.getElementById("item-modal");
    if (itemModal) {
      itemModal.addEventListener("click", (event) => {
        if (event.target === itemModal) closeItemModal();
        const sizeBtn = event.target.closest("[data-action='modal-size']");
        if (sizeBtn) {
          state.modalSizeId = sizeBtn.dataset.size;
          itemModal.querySelectorAll("[data-action='modal-size']").forEach((btn) => {
            btn.setAttribute("aria-pressed", String(btn.dataset.size === state.modalSizeId));
          });
          updateModalSubtotal();
        }
      }, listenerOpts);

      itemModal.addEventListener("change", (event) => {
        const input = event.target.closest("input[data-group-id]");
        if (!input) return;
        const groupId = input.dataset.groupId;
        const groupType = input.dataset.groupType || "single";
        const optionValue = input.value;

        if (groupType === "multi") {
          const prev = Array.isArray(state.modalCustomizations[groupId]) ? state.modalCustomizations[groupId] : [];
          const next = input.checked
            ? [...new Set([...prev, optionValue])]
            : prev.filter((id) => id !== optionValue);
          if (next.length) {
            state.modalCustomizations[groupId] = next;
          } else {
            delete state.modalCustomizations[groupId];
          }
        } else {
          if (input.checked) {
            state.modalCustomizations[groupId] = optionValue;
          }
        }

        const fieldset = input.closest(".custom-group");
        if (fieldset) {
          fieldset.querySelectorAll(".custom-option").forEach((labelEl) => {
            const box = labelEl.querySelector("input");
            labelEl.classList.toggle("is-selected", Boolean(box?.checked));
          });
        }
      }, listenerOpts);
    }

    const decBtn = doc.getElementById("modal-qty-dec");
    if (decBtn) {
      decBtn.addEventListener("click", () => {
        state.modalQty = Math.max(1, state.modalQty - 1);
        updateModalSubtotal();
      }, listenerOpts);
    }

    const incBtn = doc.getElementById("modal-qty-inc");
    if (incBtn) {
      incBtn.addEventListener("click", () => {
        state.modalQty = Math.min(99, state.modalQty + 1);
        updateModalSubtotal();
      }, listenerOpts);
    }

    const modalAddBtn = doc.getElementById("modal-add-btn");
    if (modalAddBtn) {
      modalAddBtn.addEventListener("click", () => {
        if (!state.data || !state.modalEntryId) return;
        if (state.modalSizeId) {
          state.selectedSizes.set(state.modalEntryId, state.modalSizeId);
        }
        const next = state.editingLineKey
          ? updateOrderLineDetails(state.order, state.data, state.editingLineKey, {
              sizeId: state.modalSizeId,
              quantity: state.modalQty,
              customizations: state.modalCustomizations
            })
          : addOrderLine(
              state.order,
              state.data,
              state.modalEntryId,
              state.modalSizeId,
              state.modalQty,
              state.modalCustomizations
            );
        commitOrder(next);
        closeItemModal();
      }, listenerOpts);
    }

    const orderDrawer = doc.getElementById("order-drawer");
    if (orderDrawer) {
      orderDrawer.addEventListener("click", (event) => {
        if (event.target === orderDrawer) closeOrderDrawer();
        const actionEl = event.target.closest("[data-action]");
        if (!actionEl) return;
        const action = actionEl.dataset.action;
        const key = actionEl.dataset.key;
        if (action === "close-drawer") {
          closeOrderDrawer();
        } else if (action === "drawer-inc" && key) {
          const current = state.order.lines.find((l) => l.key === key)?.quantity || 0;
          commitOrder(updateOrderLineQuantity(state.order, key, current + 1));
        } else if (action === "drawer-dec" && key) {
          const current = state.order.lines.find((l) => l.key === key)?.quantity || 0;
          commitOrder(updateOrderLineQuantity(state.order, key, current - 1));
        } else if (action === "drawer-remove" && key) {
          commitOrder(removeOrderLine(state.order, key));
        } else if (action === "drawer-edit" && key) {
          const targetLine = state.order.lines.find((l) => l.key === key);
          if (targetLine) {
            openItemModal(
              targetLine.id,
              targetLine.sizeId || null,
              targetLine.quantity,
              targetLine.customizations || {},
              targetLine.key
            );
          }
        }
      }, listenerOpts);
    }

    const noteInput = doc.getElementById("order-note");
    if (noteInput) {
      noteInput.addEventListener("input", (event) => {
        state.order = setOrderNote(state.order, event.target.value);
        safeSaveOrderDraft(storage, state.order);
        const sendLink = doc.getElementById("whatsapp-send-link");
        const waUrl = buildWhatsAppOrderUrl(state.order, state.data, state.lang);
        if (sendLink && waUrl) sendLink.setAttribute("href", waUrl);
      }, listenerOpts);
    }

    const clearOrderBtn = doc.getElementById("clear-order-btn");
    if (clearOrderBtn) {
      clearOrderBtn.addEventListener("click", () => {
        safeClearOrderDraft(storage);
        commitOrder(createEmptyOrder());
      }, listenerOpts);
    }

    const sendLink = doc.getElementById("whatsapp-send-link");
    if (sendLink) {
      sendLink.addEventListener("click", (event) => {
        const waUrl = buildWhatsAppOrderUrl(state.order, state.data, state.lang);
        if (!waUrl) {
          event.preventDefault();
          const errorNode = doc.getElementById("drawer-error");
          if (errorNode) {
            errorNode.textContent = UI_TEXT[state.lang].emptyOrderError;
            errorNode.hidden = false;
          }
          return;
        }
        sendLink.setAttribute("href", waUrl);
      }, listenerOpts);
    }

    doc.addEventListener("click", (event) => {
      if (handledClicks.has(event)) return;
      handledClicks.add(event);

      const actionEl = event.target.closest("[data-action]");
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === "filter-cat") {
        state.categoryFilter = actionEl.dataset.cat || "all";
        renderMenu();
      } else if (action === "reset-filters") {
        state.categoryFilter = "all";
        state.searchQuery = "";
        if (searchInput) searchInput.value = "";
        renderMenu();
      } else if (action === "select-size") {
        const id = actionEl.dataset.id;
        const sizeId = actionEl.dataset.size;
        if (id && sizeId) {
          state.selectedSizes.set(id, sizeId);
          renderMenu();
        }
      } else if (action === "open-modal") {
        const id = actionEl.dataset.id;
        if (id) openItemModal(id);
      } else if (action === "card-add") {
        const id = actionEl.dataset.id;
        const sizeId = actionEl.dataset.size || null;
        if (id && state.data) {
          commitOrder(addOrderLine(state.order, state.data, id, sizeId, 1));
        }
      } else if (action === "card-inc") {
        const id = actionEl.dataset.id;
        const sizeId = actionEl.dataset.size || null;
        const key = makeOrderLineKey(id, sizeId);
        const current = state.order.lines.find((l) => l.key === key)?.quantity || 0;
        commitOrder(updateOrderLineQuantity(state.order, key, current + 1));
      } else if (action === "card-dec") {
        const id = actionEl.dataset.id;
        const sizeId = actionEl.dataset.size || null;
        const key = makeOrderLineKey(id, sizeId);
        const current = state.order.lines.find((l) => l.key === key)?.quantity || 0;
        commitOrder(updateOrderLineQuantity(state.order, key, current - 1));
      }
    }, listenerOpts);

    doc.addEventListener("keydown", (event) => {
      const modalOpen = !doc.getElementById("item-modal")?.hidden;
      const drawerOpen = !doc.getElementById("order-drawer")?.hidden;
      const activeDialogId = modalOpen ? "item-modal" : drawerOpen ? "order-drawer" : null;

      if (event.key === "Escape") {
        if (modalOpen) closeItemModal();
        else if (drawerOpen) closeOrderDrawer();
        return;
      }

      if (event.key !== "Tab" || !activeDialogId) return;
      const focusable = getDialogFocusable(activeDialogId);
      if (!focusable.length) {
        event.preventDefault();
        focusDialog(activeDialogId, activeDialogId === "item-modal" ? "modal-close" : "drawer-close");
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (doc.activeElement === first || !doc.getElementById(activeDialogId)?.contains(doc.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (doc.activeElement === last || !doc.getElementById(activeDialogId)?.contains(doc.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }, listenerOpts);
  }

  function loadDataObject(data) {
    if (!Array.isArray(data?.categories) || !Array.isArray(data?.items)) {
      throw new Error("Invalid menu data format");
    }
    bindEvents();
    state.data = data;
    state.order = safeLoadOrderDraft(storage, data);
    applyStaticTranslations();
    renderMenu();
    renderOrderBar();
  }

  async function start() {
    const yearNode = doc.getElementById("current-year");
    if (yearNode) yearNode.textContent = String(new Date().getFullYear());
    bindEvents();
    applyStaticTranslations();

    try {
      const embeddedData = doc.getElementById("menu-data");
      if (embeddedData) {
        const data = JSON.parse(embeddedData.textContent || "null");
        if (!Array.isArray(data?.categories) || !Array.isArray(data?.items)) {
          throw new Error("Invalid embedded menu data format");
        }

        const content = doc.getElementById("menu-content");
        if (content?.querySelector(".menu-card")) {
          const preRenderedLanguage = doc.documentElement.lang;
          state.data = data;
          state.order = safeLoadOrderDraft(storage, data);
          if (preRenderedLanguage !== state.lang) renderMenu();
          applyStaticTranslations();
          renderOrderBar();
        } else {
          loadDataObject(data);
        }
        return;
      }

      const response = await win.fetch("./menu-data.json");
      if (!response.ok) throw new Error(`Menu data request failed: ${response.status}`);
      const data = await response.json();
      loadDataObject(data);
    } catch (error) {
      console.error(error);
      const message =
        win.location?.protocol === "file:" ? UI_TEXT[state.lang].fileMode : UI_TEXT[state.lang].loadError;
      const content = doc.getElementById("menu-content");
      if (content) content.innerHTML = `<div class="error-state">${escapeHtml(message)}</div>`;
    }
  }

  return {
    state,
    start,
    loadDataObject,
    setLanguage,
    renderMenu,
    renderOrderBar,
    renderOrderDrawer,
    openItemModal,
    closeItemModal,
    openOrderDrawer,
    closeOrderDrawer
  };
}

if (typeof window !== "undefined" && typeof document !== "undefined" && !window.__BABA_SULTAN_TEST__) {
  if (!window.__BABA_SULTAN_CONTROLLER__) {
    const controller = createMenuController(document, window);
    window.__BABA_SULTAN_CONTROLLER__ = controller;
    controller.start();
  }
}
