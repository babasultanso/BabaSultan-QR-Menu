import fs from "node:fs";
import { chromium } from "playwright";

const profiles = [
  { name: "mobile", width: 390, height: 844, deviceScaleFactor: 1, isMobile: true },
  { name: "desktop", width: 1350, height: 940, deviceScaleFactor: 1, isMobile: false }
];

const results = [];
for (const profile of profiles) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: profile.width, height: profile.height },
    deviceScaleFactor: profile.deviceScaleFactor,
    isMobile: profile.isMobile
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__layoutDiagnostics = { shifts: [], mutations: [] };
    const rect = (node) => {
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    const snapshot = (phase) => {
      const root = document.querySelector("#menu-content");
      if (!root) return null;
      const cards = [...root.querySelectorAll(".menu-card, .offer-card")];
      const sections = [...root.querySelectorAll(".menu-section")];
      return {
        phase,
        at: performance.now(),
        root: rect(root),
        topLevel: Object.fromEntries([".hero", ".menu-controls", ".search-wrap", "#category-nav", "#menu-status-line", "#menu-content"].map((selector) => {
          const node = document.querySelector(selector);
          return [selector, node ? {
            rect: rect(node),
            display: getComputedStyle(node).display,
            minHeight: getComputedStyle(node).minHeight,
            lineHeight: getComputedStyle(node).lineHeight
          } : null];
        })),
        skeletonSections: root.querySelectorAll(".menu-skeleton-section").length,
        skeleton: [...root.querySelectorAll(".menu-skeleton-section")].map((section, index) => ({
          index,
          rect: rect(section),
          heading: rect(section.querySelector(".menu-skeleton-heading")),
          grid: rect(section.querySelector(".menu-skeleton-grid")),
          gridColumns: getComputedStyle(section.querySelector(".menu-skeleton-grid")).gridTemplateColumns,
          totalCards: section.querySelectorAll(".menu-skeleton-card").length,
          cards: [...section.querySelectorAll(".menu-skeleton-card")].slice(0, 4).map((card) => ({
            rect: rect(card),
            media: rect(card.querySelector(".menu-skeleton-media")),
            body: rect(card.querySelector(".menu-skeleton-body"))
          }))
        })),
        renderedSections: sections.map((section) => ({
          id: section.id,
          rect: rect(section),
          heading: rect(section.querySelector(".section-heading")),
          grid: rect(section.querySelector(".item-grid, .offer-grid")),
          cards: [...section.querySelectorAll(".menu-card, .offer-card")].slice(0, 12).map((card) => ({
            id: card.dataset.itemId || null,
            rect: rect(card),
            media: rect(card.querySelector(".item-media, .offer-media")),
            body: rect(card.querySelector(".card-body"))
          }))
        })),
        cardCount: cards.length,
        imageCount: root.querySelectorAll("img").length
      };
    };
    window.__layoutSnapshot = snapshot;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__layoutDiagnostics.shifts.push({
              startTime: entry.startTime,
              value: entry.value,
              sources: (entry.sources || []).map((source) => ({
                node: source.node?.tagName || null,
                id: source.node?.id || null,
                className: typeof source.node?.className === "string" ? source.node.className : null,
                previousRect: source.previousRect,
                currentRect: source.currentRect
              }))
            });
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    } catch (_) {}
    document.addEventListener("DOMContentLoaded", () => {
      window.__layoutDiagnostics.initial = snapshot("dom-content-loaded");
      const target = document.querySelector("#menu-content");
      if (target) {
        new MutationObserver(() => {
          window.__layoutDiagnostics.mutations.push(snapshot(
            target.querySelector(".menu-section") ? "rendered" : "mutated"
          ));
        }).observe(target, { childList: true, subtree: false });
      }
    }, { once: true });
  });

  const consoleErrors = [];
  page.on("pageerror", (error) => consoleErrors.push(error.message));
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
  const initial = await page.evaluate(() => window.__layoutDiagnostics.initial || window.__layoutSnapshot("after-dom-content-loaded"));
  await page.waitForSelector("#menu-content .menu-section", { timeout: 15000 });
  await page.waitForTimeout(1800);
  const final = await page.evaluate(() => ({
    snapshot: window.__layoutSnapshot("settled"),
    shifts: window.__layoutDiagnostics.shifts,
    mutations: window.__layoutDiagnostics.mutations
  }));
  // Functional browser smoke checks run against the same built static site.
  const smoke = { checks: [], screenshots: [], errors: [] };
  const check = (name, passed, details = {}) => {
    smoke.checks.push({ name, passed: Boolean(passed), ...details });
    if (!passed) smoke.errors.push(name);
  };
  const screenshotDir = "layout-diagnostics/screenshots";
  fs.mkdirSync(screenshotDir, { recursive: true });
  const initialScreenshot = `${screenshotDir}/${profile.name}-somali.png`;
  await page.screenshot({ path: initialScreenshot, fullPage: true });
  smoke.screenshots.push(initialScreenshot);

  const menuCardCount = await page.locator("#menu-content .menu-card").count();
  check("menu cards render", menuCardCount > 0, { count: menuCardCount });
  const categoryCount = await page.locator("#category-nav button[data-action='filter-cat']").count();
  check("category filters render", categoryCount >= 6, { count: categoryCount });

  const overflow = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth
  }));
  check("no horizontal page overflow", overflow.document <= overflow.viewport && overflow.body <= overflow.viewport, overflow);

  const image = page.locator("#menu-content .menu-card img").first();
  await image.scrollIntoViewIfNeeded();
  await image.waitFor({ state: "visible" });
  await page.waitForFunction(() => {
    const img = document.querySelector("#menu-content .menu-card img");
    return Boolean(img && (img.complete || img.hidden));
  });
  const imageState = await image.evaluate((img) => ({
    src: img.currentSrc || img.src, complete: img.complete, naturalWidth: img.naturalWidth, hidden: img.hidden,
    fallbackVisible: Boolean(img.parentElement?.querySelector(".photo-placeholder") && !img.parentElement.querySelector(".photo-placeholder").hidden)
  }));
  check("first menu image loads or has visible fallback", imageState.naturalWidth > 0 || imageState.fallbackVisible, imageState);

  await page.locator("button[data-lang='ar']").click();
  const arabicState = await page.evaluate(() => ({
    lang: document.documentElement.lang, dir: document.documentElement.dir,
    pressed: document.querySelector("button[data-lang='ar']")?.getAttribute("aria-pressed"),
    title: document.querySelector("#menu-title")?.textContent
  }));
  check("Arabic language switches to RTL", arabicState.lang === "ar" && arabicState.dir === "rtl" && arabicState.pressed === "true", arabicState);
  const arabicScreenshot = `${screenshotDir}/${profile.name}-arabic.png`;
  await page.screenshot({ path: arabicScreenshot, fullPage: true });
  smoke.screenshots.push(arabicScreenshot);

  await page.locator("button[data-lang='en']").click();
  const englishState = await page.evaluate(() => ({
    lang: document.documentElement.lang, dir: document.documentElement.dir,
    pressed: document.querySelector("button[data-lang='en']")?.getAttribute("aria-pressed")
  }));
  check("English language switches to LTR", englishState.lang === "en" && englishState.dir === "ltr" && englishState.pressed === "true", englishState);

  const firstCategory = page.locator("#category-nav button[data-action='filter-cat']:not([data-cat='all'])").first();
  const categoryId = await firstCategory.getAttribute("data-cat");
  await firstCategory.click();
  const categoryResult = await page.evaluate((id) => ({
    sectionVisible: Boolean(document.querySelector("#menu-content .menu-section#" + CSS.escape(id))),
    cardCount: document.querySelectorAll("#menu-content .menu-card").length,
    pressed: document.querySelector("#category-nav [data-cat='" + CSS.escape(id) + "']")?.getAttribute("aria-pressed")
  }), categoryId);
  check("category filter shows its section", categoryResult.sectionVisible && categoryResult.cardCount > 0 && categoryResult.pressed === "true", { categoryId, ...categoryResult });
  await page.locator("#category-nav button[data-cat='all']").click();

  const firstItem = await page.evaluate(async () => {
    const data = await (await fetch("./menu-data.json")).json();
    const item = [...data.items].sort((a, b) => a.sortOrder - b.sortOrder).find((entry) => entry.available !== false);
    return item ? { id: item.id, name: item.name?.en || item.name?.so || "" } : null;
  });
  check("menu data provides an available item", Boolean(firstItem?.id), { item: firstItem });
  if (firstItem?.name) {
    await page.locator("#menu-search").fill(firstItem.name);
    const searchCount = await page.locator("#menu-content .menu-card").count();
    const matchingItem = await page.locator("#menu-content .menu-card[data-item-id=\"" + firstItem.id + "\"]").count();
    check("search finds the selected menu item", searchCount > 0 && matchingItem === 1, { query: firstItem.name, searchCount, matchingItem });
    await page.locator("#clear-search").click();
  }

  const modalOpener = page.locator("#menu-content .menu-card button[data-action='open-modal']").first();
  const modalOpenerCount = await modalOpener.count();
  check("menu item details action is available", modalOpenerCount > 0, { modalOpenerCount });
  if (modalOpenerCount) {
    await modalOpener.click();
    const modalState = await page.evaluate(() => ({
      visible: !document.querySelector("#item-modal")?.hidden,
      modal: document.querySelector("#item-modal")?.getAttribute("aria-modal"),
      focusedId: document.activeElement?.id
    }));
    check("item dialog opens with modal semantics and initial focus", modalState.visible && modalState.modal === "true" && modalState.focusedId === "modal-close", modalState);
    await page.keyboard.press("Shift+Tab");
    const modalShiftWrap = await page.evaluate(() => ({
      focusedId: document.activeElement?.id,
      visible: !document.querySelector("#item-modal")?.hidden
    }));
    check("Shift+Tab stays inside item dialog", modalShiftWrap.visible && modalShiftWrap.focusedId === "modal-add-btn", modalShiftWrap);
    await page.keyboard.press("Tab");
    const modalTabWrap = await page.evaluate(() => ({
      focusedId: document.activeElement?.id,
      visible: !document.querySelector("#item-modal")?.hidden
    }));
    check("Tab stays inside item dialog", modalTabWrap.visible && modalTabWrap.focusedId === "modal-close", modalTabWrap);
    await page.keyboard.press("Escape");
    const restoredFocus = await page.evaluate(() => ({
      hidden: document.querySelector("#item-modal")?.hidden,
      activeIsOpener: document.activeElement?.matches("button[data-action='open-modal']")
    }));
    check("Escape closes item dialog and restores focus to opener", restoredFocus.hidden && restoredFocus.activeIsOpener, restoredFocus);
  }
  const addButton = page.locator("#menu-content .menu-card button[data-action='card-add']").first();
  const addAvailable = await addButton.count();
  check("menu exposes an add-to-order action", addAvailable > 0);
  if (addAvailable) {
    await addButton.click();
    const orderBarVisible = await page.locator("#order-bar").isVisible();
    check("adding an item opens the order summary bar", orderBarVisible);
    await page.locator("#open-order-drawer").click();
    const drawerLineCount = await page.locator("#drawer-body .drawer-line").count();
    const waHref = await page.locator("#whatsapp-send-link").getAttribute("href");
    await page.locator("#drawer-close").focus();
    await page.keyboard.press("Shift+Tab");
    const drawerShiftWrap = await page.evaluate(() => document.activeElement?.id);
    check("Shift+Tab stays inside order drawer", drawerShiftWrap === "whatsapp-send-link", { focusedId: drawerShiftWrap });
    await page.keyboard.press("Tab");
    const drawerTabWrap = await page.evaluate(() => document.activeElement?.id);
    check("Tab stays inside order drawer", drawerTabWrap === "drawer-close", { focusedId: drawerTabWrap });
    check("order drawer contains the selected item", drawerLineCount > 0, { drawerLineCount });
    check("WhatsApp order link is generated for the approved contact", Boolean(waHref && waHref.includes("wa.me/252618717152") && waHref.includes("text=")), { href: waHref });
    await page.locator("#order-note").fill("Browser smoke test");
    const updatedWaHref = await page.locator("#whatsapp-send-link").getAttribute("href");
    check("customer note is reflected in the WhatsApp link", Boolean(updatedWaHref && new URL(updatedWaHref).searchParams.get("text")?.includes("Browser smoke test")), { hrefContainsNote: Boolean(updatedWaHref && decodeURIComponent(updatedWaHref).includes("Browser smoke test")) });
    await page.locator("#drawer-close").click();
  }

  check("browser has no uncaught page errors", consoleErrors.length === 0, { consoleErrors });
  smoke.overflow = overflow;
  smoke.menuCardCount = menuCardCount;
  smoke.categoryCount = categoryCount;
  results.push({ profile, initial, final: final.snapshot, shifts: final.shifts, mutations: final.mutations, consoleErrors, smoke });
  await browser.close();
}

fs.mkdirSync("layout-diagnostics", { recursive: true });
fs.writeFileSync("layout-diagnostics/report.json", JSON.stringify({
  generatedAt: new Date().toISOString(),
  note: "Diagnostic-only browser measurements; no production code or content changes.",
  results
}, null, 2));
for (const result of results) {
  console.log(JSON.stringify({
    profile: result.profile.name,
    initialRoot: result.initial?.root,
    initialSkeletonSections: result.initial?.skeletonSections,
    finalRoot: result.final?.root,
    renderedSections: result.final?.renderedSections?.map((section) => ({
      id: section.id,
      height: section.rect?.height,
      cards: section.cards.length,
      firstCardHeight: section.cards[0]?.rect?.height
    })),
    shifts: result.shifts,
    consoleErrors: result.consoleErrors,
    smoke: result.smoke
  }, null, 2));
}

const smokeFailures = results.flatMap((result) => result.smoke.errors.map((name) => `${result.profile.name}: ${name}`));
if (smokeFailures.length) {
  console.error("Browser smoke checks failed:", smokeFailures.join("; "));
  process.exitCode = 1;
} else {
  console.log("All mobile and desktop browser smoke checks passed.");
}
