# Menu Layout Shift Diagnostic — 2026-12-14

## Scope

Diagnostic-only investigation against the current `main` production source (baseline commit `5287f9a4460f2532e5ac4b85adff363f1929b5ea`). Browser measurements were collected at the mobile (390 × 844) and desktop (1350 × 940) Lighthouse profiles. No production source, menu content, prices, assets, ordering behavior, or runtime code was changed.

## Measured geometry

| Profile | Menu section before data render | Menu section after render | Height delta |
|---|---:|---:|---:|
| Mobile | 20,362.1 px | 23,106.6 px | +2,744.5 px |
| Desktop | 13,943.9 px | 6,176.0 px | −7,767.8 px |

The menu section's top coordinate also moved from 558.1 px to 619.9 px on mobile (+61.8 px), and from 679.9 px to 713.7 px on desktop (+33.8 px).

Both phases contained six menu sections. Lighthouse attributed the remaining shift to the entire `#menu-content` section:
`body > main#menu-main > section#menu-content`.

Observed layout-shift scores in the repeated Lighthouse reports were approximately 0.02455 mobile and 0.01048 desktop.

## Root cause isolated

The skeleton grid does not follow the live product grid's responsive column breakpoints:

- Skeleton: two columns by default; one column below 520 px.
- Live product grid: two columns by default, three columns from 700 px, and four columns from 1020 px.

At desktop width, the skeleton therefore lays out the 47 product placeholders in two columns while the real menu uses four columns. The measured menu section contracts by about 7,768 px when the real catalog replaces the skeleton. This is the dominant, directly evidenced desktop geometry mismatch.

At mobile width, both skeleton and live grid are single-column, but the rendered menu is 2,744.5 px taller. The current evidence points to per-card media/body geometry and content-dependent card heights as the remaining mobile mismatch; the section-level Lighthouse attribution does not identify one individual card as the source. Do not assume a single media aspect-ratio change fixes it: the prior 4:3 experiment did not measurably change CLS.

## Recommended next experiment

Create a separate, narrowly scoped implementation PR that makes skeleton grid breakpoints mirror the live grid exactly (2 / 3 / 4 columns at the same widths). Re-run the existing three-run mobile and desktop Lighthouse audits and compare medians against the current baseline. Do not merge unless desktop CLS improves without unacceptable mobile CLS, LCP, or FCP regression.

For mobile, continue with measured per-card placeholder geometry before changing heights or media ratios. No speculative mobile CSS adjustment is approved by this report.

## Safety and release status

- This report is documentation only.
- No runtime or production behavior changed.
- No deployment is required for this diagnostic PR.
- Production remains at `5287f9a4460f2532e5ac4b85adff363f1929b5ea`.

## Follow-up experiment — responsive column parity

A separate candidate PR changed only the skeleton breakpoints to match the live grid (two columns by default, three at 700px, four at 1020px). All three mobile and desktop Lighthouse runs completed successfully, and the quality-gates workflow passed.

However, CLS did not change at all:
- Mobile: 0.0245477724 in all three runs.
- Desktop: 0.0104779914 in all three runs.

The responsive column mismatch explains the large difference in total section height on desktop, but it is **not the cause of the measured CLS score**. The candidate also did not produce a clear performance improvement. It was therefore closed without merging. Keep the live/skeleton responsive parity insight as a geometry finding, but do not treat it as a CLS fix.

Next investigation must isolate why the top edge of the entire `#menu-content` section moves (about +61.8px mobile and +33.8px desktop) during initialization. Do not merge the responsive-column-only change.
