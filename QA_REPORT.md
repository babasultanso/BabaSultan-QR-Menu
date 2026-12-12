# Baba Sultan QR Menu — Phase 2.1 QA Report

## 1. Automated Verification Summary

- `node scripts/validate-menu.mjs` — **PASSED** (zero external dependencies; GitHub Pages workflow compatible).
- `node scripts/test-phase2.mjs` (`npm test`) — **PASSED** (15/15 Phase 2.1 acceptance tests in `jsdom` + real QR pixel decode via `jsQR`).
- `npm run build` — **PASSED** (`validate-menu.mjs`, `test-phase2.mjs`, and `node --check` syntax verification across all JS modules).

## 2. Owner-Approved Configuration (Phase 2.1)

- **Official Active WhatsApp Number**: `0618717152` (`252618717152`, `https://wa.me/252618717152`) stored centrally in `menu-data.json -> meta.contact` with `whatsappNeedsOwnerConfirmation: false`. Historical number `0614891115` is excluded from all customer links and UI elements.
- **Approved Promotions**: `promotions.enabled` is set to `true`, keeping all 5 promotions (`offer-macsoub`, `offer-macsoub-malaki`, `offer-cudka-malawax-caano-macan`, `offer-sausage-sawayad`, `offer-falafel`), images, and prices active while preserving full boolean toggle support (`true` / `false`).

## 3. Per-Item Free Customization System (`additionalPrice: 0`)

- Removed the generic food add-ons list (`FOOD_ADDON_OPTIONS`) in favor of item-specific `customization` schemas inside `menu-data.json`.
- **Customized Menu Items (32)** + **Savory Offers (2)**:
  - Charcoal Grill (`rubac-digaag`, `haf-digaag`, `hal-digaag`): `spice-level` (no-spice / mild / regular / hot) + `sauce-choice` (normal / hot / no-sauce).
  - Broasted (`lug-broast`: `sauce-choice` + `spice-level`; `chicken-broast`: `sauce-choice` + `spice-level` + `fries-choice`).
  - Savory Breakfast (`shakshuuko-2-sawayad`, `fool-2-sawayad`, `beer-2-sawayad`): `spice-level` only.
  - Light Bites (`shawarma`, `shawarma-gumbala`, `burger`, `burger-carabi`, `falafel`, `falafel-ukun`, `chicken-shibisi`, `shibisi`, `sausage-sandwich`, `sausage-sawayad`): distinct preparation groups aligned strictly with each dish (`shibisi` uses `salt-level` + `spice-level` while `chicken-shibisi` uses `sauce-choice` + `spice-level`; `falafel` uses `sauce-choice` + `spice-level` while `falafel-ukun` uses `spice-level`; `burger` includes multi-checkbox `no-onion`).
  - Natural Drinks (`8` items): `sugar-level` + `ice-level`.
  - Sultan Cheek (`6` items): `sugar-level` only.
  - Savory Offers (`offer-sausage-sawayad`, `offer-falafel`): `spice-level` only.
- **Uncustomized Items (`customization.enabled: false`) — 15 items + 3 breakfast/sweet offers**:
  - `bariis`, `baasto`, `bariis-digaag-issaar`, `bariis-hilib-issaar`, `haf-saxan-kabaab`, `saxan-kabaab`, `sawayad`, `malawax`, `canjeero`, `sambuus-2-xabbo`, `buur-2-xabbo`, `ukun`, `macsoub`, `macsoub-malaki`, `cudka-malawax-caano-macan`, `offer-macsoub`, `offer-macsoub-malaki`, `offer-cudka-malawax-caano-macan`.
  - Kept without invented toppings until confirmed by owner.

## 4. Data, Pricing, UX, & Language Testing

- **Zero Price Modification**: Catalog item prices, drink size prices, and promo prices remain identical to owner-confirmed Menu V2; every customization option enforces `additionalPrice: 0` and order totals compute exclusively from JSON catalog item/size prices.
- **Modal & Cart Behavior**: Radio/checkbox inputs start unselected (`checked === false`), identical dishes with distinct customizations create separate cart lines, `Edit Options` updates existing cart lines cleanly, `localStorage` draft persistence strips forged or mismatched group IDs, and trilingual WhatsApp formatting works cleanly across `ar` (RTL), `so` (LTR), and `en` (LTR).
- **Standalone & QR Integrity**: Zero Firebase/Firestore, POS, ERP, payment, or fee logic; QR PNG pixel-decodes cleanly via `jsQR` to `https://babasultanso.github.io/BabaSultan-QR-Menu/`.

## 5. GitHub Branch Status

- The sandbox workspace has no `.git` repository or GitHub remote credentials.
- Push changes from the repository directory into feature branch `phase-2.1-item-customizations` and open a Pull Request to `main` (do not push directly to `main` before final review).
