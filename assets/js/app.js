const UI_TEXT = {
  so: {
    skip: "U gudub liiska cuntada", tagline: "Dhadhan badan hal meel.", welcome: "Ku Soo Dhawoow",
    menuTitle: "Liiska Cuntada", heroCopy: "Cunto iyo cabitaannada Baba Sultan.",
    priceAlert: "Qiimayaasha menu-ga waa la xaqiijiyey.", loading: "Liiska cuntada ayaa la soo gelinayaa…",
    translationNote: "Magacyada asalka ah ee Soomaaliga, tarjumaadaha, iyo qiimayaasha waa la xaqiijiyey.",
    photoNote: "Sawirradu waa tusaalooyin AI ah; ma aha sawirro dhab ah oo cuntooyinka Baba Sultan.",
    footerText: "Mahadsanid booqashadaada.", itemCount: "shay", pricePending: "Qiimaha wali lama xaqiijin",
    confirmation: "Qiime sugaya xaqiijin", photoPlaceholder: "Sawir sax ah ayaa halkan lagu dari doonaa", illustrative: "Sawir tusaale ah",
    spellingReview: "Dib u eeg magaca", unavailable: "Hadda lama heli karo", small: "Yar", large: "Weyn",
    loadError: "Liiska lama soo gelin. Hubi in dhammaan faylasha mashruucu ku jiraan hal gal.",
    fileMode: "Waxaad furtay HTML si toos ah. Xir boggan, kadib laba jeer guji START-MENU.bat.",
    offersTitle: "Dalabyada Gaarka ah", regularPrice: "Qiimaha caadiga ah", offerPrice: "Qiimaha dalabka",
    offerIncluded: "Waxa ku jira", noImage: "Sawir dhab ah ayaa lagu dari doonaa",
    whatsappCta: "Dalbo WhatsApp · 0618717152", whatsappFab: "Dalabka WhatsApp", whatsappFooter: "Dalabyada WhatsApp: 0618717152"
  },
  ar: {
    skip: "انتقل إلى قائمة الطعام", tagline: "نكهة مميزة في مكان واحد.", welcome: "أهلاً وسهلاً",
    menuTitle: "قائمة الطعام", heroCopy: "أطعمة ومشروبات بابا سلطان.",
    priceAlert: "تم اعتماد أسعار قائمة الطعام.", loading: "يتم تحميل قائمة الطعام…",
    translationNote: "تم اعتماد جميع الأصناف واللغات والأسعار من إدارة بابا سلطان.",
    photoNote: "الصور المعروضة توضيحية مولّدة بالذكاء الاصطناعي، وليست صوراً فعلية لأطباق بابا سلطان.", footerText: "شكراً لزيارتكم.", itemCount: "صنف", pricePending: "السعر لم يُعتمد بعد",
    confirmation: "السعر بانتظار التأكيد", photoPlaceholder: "ستُضاف صورة مناسبة لاحقاً", illustrative: "صورة توضيحية",
    spellingReview: "يرجى مراجعة الاسم", unavailable: "غير متوفر حالياً", small: "صغير", large: "كبير",
    loadError: "تعذر تحميل القائمة. تأكد من وجود جميع ملفات المشروع داخل مجلد واحد.",
    fileMode: "تم فتح HTML مباشرة. أغلق الصفحة ثم انقر مرتين على START-MENU.bat لتشغيل الموقع.",
    offersTitle: "العروض الخاصة", regularPrice: "السعر العادي", offerPrice: "سعر العرض",
    offerIncluded: "محتويات العرض", noImage: "ستُضاف الصورة الفعلية لاحقاً",
    whatsappCta: "اطلب عبر واتساب · 0618717152", whatsappFab: "طلبات واتساب", whatsappFooter: "للطلب عبر واتساب: 0618717152"
  },
  en: {
    skip: "Skip to menu", tagline: "Great taste, all in one place.", welcome: "Welcome",
    menuTitle: "Our Menu", heroCopy: "Food and drinks at Baba Sultan.",
    priceAlert: "Menu prices have been confirmed.", loading: "Loading the menu…",
    translationNote: "All menu items, translations, and prices have been confirmed.",
    photoNote: "These are AI-generated illustrative images, not actual photographs of Baba Sultan meals.", footerText: "Thank you for visiting.", itemCount: "items", pricePending: "Price not confirmed yet",
    confirmation: "Price pending confirmation", photoPlaceholder: "A suitable photo will be added here", illustrative: "Illustrative image",
    spellingReview: "Please review the name", unavailable: "Currently unavailable", small: "Small", large: "Large",
    loadError: "The menu could not be loaded. Make sure all project files are in the same folder.",
    fileMode: "You opened the HTML file directly. Close this tab, then double-click START-MENU.bat.",
    offersTitle: "Special Offers", regularPrice: "Regular price", offerPrice: "Offer price",
    offerIncluded: "Offer includes", noImage: "Actual photo will be added later",
    whatsappCta: "Order via WhatsApp · 0618717152", whatsappFab: "WhatsApp Orders", whatsappFooter: "WhatsApp Orders: 0618717152"
  }
};

const IMAGE_PLACEHOLDER = `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="7" width="30" height="26" rx="3"/><circle cx="14" cy="15" r="3"/><path d="m7 29 9-8 5 4 5-6 7 8"/></svg>`;
const LANG_KEY = "baba-sultan-menu-language";
const state = { data: null, lang: safeInitialLanguage() };

function safeInitialLanguage() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    return ["ar", "so", "en"].includes(saved) ? saved : "so";
  } catch (_) { return "so"; }
}
function localized(value, lang) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  return value[lang] || value.so || value.en || value.ar || "";
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function money(value, currency = "USD") {
  const prefix = currency === "USD" ? "$" : `${escapeHtml(currency)} `;
  return `${prefix}${Number(value).toFixed(2)}`;
}
function setLanguage(lang) {
  if (!UI_TEXT[lang]) return;
  state.lang = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch (_) { /* storage may be disabled */ }
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
  });
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const value = UI_TEXT[lang][node.dataset.i18n];
    if (value) node.textContent = value;
  });
  if (state.data) renderMenu(state.data);
}
function renderPrice(pricing, lang) {
  const labels = UI_TEXT[lang];
  if (!pricing || pricing.type === "pending") {
    return `<div class="pending-price">${escapeHtml(labels.pricePending)}</div>`;
  }
  const needsConfirmation = pricing.needsConfirmation === true;
  const status = needsConfirmation ? `<span class="price-status">${escapeHtml(labels.confirmation)}</span>` : "";
  if (pricing.type === "sizes") {
    const options = (pricing.sizes || []).map((size) => {
      const sizeName = localized(size.label, lang);
      return `<div class="price-option"><strong>${money(size.amount, pricing.currency)}</strong><span>${escapeHtml(sizeName)}</span></div>`;
    }).join("");
    return `<div class="price-list">${options}</div>${status}`;
  }
  return `<div class="price-list"><div class="price-option"><strong>${money(pricing.amount, pricing.currency)}</strong></div></div>${status}`;
}
function renderMedia(image, alt, lang, className = "item-media", gallery = []) {
  const labels = UI_TEXT[lang];
  const images = [image, ...(Array.isArray(gallery) ? gallery.map(entry => entry?.url).filter(Boolean) : [])].filter(Boolean);
  if (images.length) {
    const imageMarkup = images.map((src, index) => {
      const altText = index === 0 ? alt : (gallery[index - 1]?.alt ? localized(gallery[index - 1].alt, lang) : alt);
      return `<img src="${escapeHtml(src)}" alt="${escapeHtml(altText)}" loading="lazy" referrerpolicy="no-referrer">`;
    }).join("");
    return `<div class="${className}${images.length > 1 ? ` media-gallery media-gallery-${Math.min(images.length, 3)}` : ""}">${imageMarkup}<span class="image-disclaimer">${escapeHtml(labels.illustrative)}</span><div class="photo-placeholder" hidden>${IMAGE_PLACEHOLDER}<span>${escapeHtml(labels.photoPlaceholder)}</span></div></div>`;
  }
  return `<div class="${className}"><div class="photo-placeholder">${IMAGE_PLACEHOLDER}<span>${escapeHtml(labels.photoPlaceholder)}</span></div></div>`;
}
function renderItem(item, lang) {
  const labels = UI_TEXT[lang];
  const name = localized(item.name, lang);
  const description = localized(item.description, lang);
  const availability = item.available ? "" : `<span class="availability-note">${escapeHtml(labels.unavailable)}</span>`;
  const descriptionMarkup = description ? `<p class="item-description">${escapeHtml(description)}</p>` : "";
  return `<article class="menu-card">
    ${renderMedia(item.image, name, lang)}
    <div class="card-body">
      <div class="card-topline"><h4>${escapeHtml(name)}</h4></div>
      ${descriptionMarkup}
      ${renderPrice(item.pricing, lang)}
      ${availability}
    </div>
  </article>`;
}
function renderPromotion(offer, lang) {
  const labels = UI_TEXT[lang];
  const name = localized(offer.name, lang);
  const included = (offer.includes || []).map((line) => localized(line, lang)).filter(Boolean);
  const normalPrice = offer.regularPrice && Number.isFinite(offer.regularPrice.amount)
    ? `<div class="offer-regular"><span>${escapeHtml(labels.regularPrice)}</span><s>${money(offer.regularPrice.amount, offer.regularPrice.currency)}</s></div>` : "";
  const offerPrice = offer.offerPrice && Number.isFinite(offer.offerPrice.amount)
    ? `<div class="offer-sale"><span>${escapeHtml(labels.offerPrice)}</span><strong>${money(offer.offerPrice.amount, offer.offerPrice.currency)}</strong></div>` : "";
  const includedMarkup = included.length
    ? `<div class="offer-includes"><h5>${escapeHtml(labels.offerIncluded)}</h5><ul>${included.map((text) => `<li>${escapeHtml(text)}</li>`).join("")}</ul></div>` : "";
  const description = localized(offer.description, lang);
  return `<article class="offer-card">
    ${renderMedia(offer.image, name, lang, "offer-media", offer.imageGallery || [])}
    <div class="card-body">
      <h4>${escapeHtml(name)}</h4>
      ${description ? `<p class="item-description">${escapeHtml(description)}</p>` : ""}
      <div class="offer-prices">${normalPrice}${offerPrice}</div>
      ${includedMarkup}
    </div>
  </article>`;
}
function renderMenu(data) {
  const lang = state.lang;
  const nav = document.getElementById("category-nav");
  const content = document.getElementById("menu-content");
  const categories = [...data.categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const items = [...data.items].sort((a, b) => a.sortOrder - b.sortOrder);
  const offersEnabled = data.promotions?.enabled === true;
  if (data.meta?.pricesApproved === true) {
    const alert = document.getElementById("price-alert");
    if (alert) alert.hidden = true;
  }
  const navLinks = categories.map((category) => {
    const name = localized(category.name, lang);
    return `<a class="category-link" href="#${escapeHtml(category.id)}">${escapeHtml(name)}</a>`;
  });
  if (offersEnabled) navLinks.push(`<a class="category-link category-link-offer" href="#special-offers">${escapeHtml(UI_TEXT[lang].offersTitle)}</a>`);
  nav.innerHTML = navLinks.join("");
  const sections = categories.map((category) => {
    const group = items.filter((entry) => entry.categoryId === category.id);
    if (!group.length) return "";
    const categoryName = localized(category.name, lang);
    return `<section class="menu-section" id="${escapeHtml(category.id)}">
      <div class="section-heading"><h3>${escapeHtml(categoryName)}</h3><span class="section-count">${group.length} ${escapeHtml(UI_TEXT[lang].itemCount)}</span></div>
      <div class="item-grid">${group.map((entry) => renderItem(entry, lang)).join("")}</div>
    </section>`;
  });
  if (offersEnabled) {
    const offers = [...(data.promotions.items || [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    if (offers.length) {
      sections.push(`<section class="menu-section promotions-section" id="special-offers">
        <div class="section-heading"><h3>${escapeHtml(UI_TEXT[lang].offersTitle)}</h3><span class="section-count">${offers.length} ${escapeHtml(UI_TEXT[lang].itemCount)}</span></div>
        <div class="offer-grid">${offers.map((offer) => renderPromotion(offer, lang)).join("")}</div>
      </section>`);
    }
  }
  content.innerHTML = sections.join("");
  content.querySelectorAll(".item-media img, .offer-media img").forEach((img) => {
    img.addEventListener("error", () => {
      img.hidden = true;
      const fallback = img.parentElement?.querySelector(".photo-placeholder");
      if (fallback) fallback.hidden = false;
    }, { once: true });
  });
}
async function start() {
  document.getElementById("current-year").textContent = String(new Date().getFullYear());
  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.addEventListener("click", () => setLanguage(button.dataset.lang));
  });
  setLanguage(state.lang);
  try {
    const response = await fetch("./menu-data.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`Menu data request failed: ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.categories) || !Array.isArray(data.items)) throw new Error("Invalid menu data format");
    state.data = data;
    renderMenu(data);
  } catch (error) {
    console.error(error);
    const message = location.protocol === "file:" ? UI_TEXT[state.lang].fileMode : UI_TEXT[state.lang].loadError;
    document.getElementById("menu-content").innerHTML = `<div class="error-state">${escapeHtml(message)}</div>`;
  }
}

start();
