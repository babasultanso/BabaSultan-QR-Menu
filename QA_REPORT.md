# Baba Sultan QR Menu — Phase 2 QA Report

## 1. Automated Verification Summary

- `node scripts/validate-menu.mjs` — **PASSED** (zero external dependencies; GitHub Pages workflow compatible).
- `node scripts/test-phase2.mjs` (`npm test`) — **PASSED** (11/11 Phase 2 acceptance tests in `jsdom` + real QR pixel decode via `jsQR`).
- `npm run build` — **PASSED** (`validate-menu.mjs`, `test-phase2.mjs`, and `node --check` syntax verification across all JS modules).

## 2. Data & Asset Protection Audit

- **Structure preserved**: 6 categories, 47 menu items, 5 promotional offers, owner-approved USD prices, and distinct Somali/Arabic/English names.
- **Image integrity**: 47 unique local menu WebPs (`./assets/images/menu/*.webp`) + 5 local promo WebPs + 1 local falafel juice gallery WebP (`53` local food/promo assets total, `0` missing files, `0` duplicates).
- **Chicken disambiguation**: Verified distinct images and prices for `rubac-digaag` ($1.85), `haf-digaag` ($3.70), `hal-digaag` ($7.25), `lug-broast` ($1.00), and `chicken-broast` ($2.50).
- **Standalone boundaries**: Zero Firebase/Firestore, POS, ERP, payment gateway, checkout, tax, or invented delivery fee code.

## 3. WhatsApp Number Conflict Report (Owner Approval Required)

- **Active number preserved from latest codebase**: `0618717152` (`https://wa.me/252618717152`) stored centrally in `menu-data.json` under `meta.contact`.
- **Conflicting historical record found**: `0614891115`.
- **Action taken**: Centralized the contact configuration strictly inside `menu-data.json -> meta.contact` with zero hardcoded phone digits in `index.html`, `qr-print.html`, `assets/js/app.js`, `assets/js/order-utils.js`, or stylesheets, and flagged `whatsappNeedsOwnerConfirmation: true`.
- **Action required before commercial launch**: The owner must confirm whether `0618717152` or `0614891115` is the official live WhatsApp ordering number; updating `menu-data.json -> meta.contact` updates the entire website and print card immediately.

## 4. WhatsApp Ordering, UX, & Language Testing

- **Ordering**: Verified adding fixed items, drink size variants (`Small`/`Large`), multi-item combinations, quantity increment/decrement/removal, optional customer notes, empty-order validation, `Clear Order`, `localStorage` draft persistence with JSON-resolved unit prices, and `URLSearchParams` `https://wa.me/...` generation without automatic sending.
- **Languages (`ar` RTL, `so` LTR, `en` LTR)**: Verified `dir` and `lang` attributes, key parity across all UI labels, and WhatsApp order message formatting with zero English label leakage when `ar` or `so` is active.
- **Promotions toggle**: Verified both states in `jsdom` (`enabled: false` hides offers tab & section; `enabled: true` displays all 5 offers and falafel juice gallery and permits adding offers at `offerPrice`). Public release keeps `promotions.enabled: false`.

## 5. Official QR Code Verification

- Generated `assets/qr/baba-sultan-qr.svg` and `assets/qr/baba-sultan-qr.png` (`1200×1200px`, `#000000` on `#ffffff`, margin `4` modules, error correction `Q`).
- Pixel-decoded `assets/qr/baba-sultan-qr.png` via `jsQR` + `pngjs` — decoded output strictly equals `https://babasultanso.github.io/BabaSultan-QR-Menu/`.
- Created printable card page `qr-print.html` displaying the Baba Sultan logo above (never overlapping) the white-framed SVG QR code.

## 6. Deployment & GitHub Branch Status

- The sandbox workspace has no `.git` repository or GitHub remote credentials.
- Push changes from the repository folder into branch `phase-2-whatsapp-ordering` and open a Pull Request to `main` (never merge unreviewed code directly if branch review is desired).
