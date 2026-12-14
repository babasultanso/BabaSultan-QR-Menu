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
  results.push({ profile, initial, final: final.snapshot, shifts: final.shifts, mutations: final.mutations, consoleErrors });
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
    consoleErrors: result.consoleErrors
  }, null, 2));
}
