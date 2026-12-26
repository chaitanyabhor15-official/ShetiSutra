# Prompt & Development Log — ShetiSutra

This file documents the development process and key design/content decisions for the **ShetiSutra** SYBCA student competition project.

## Project Identity
- **Name:** ShetiSutra
- **Exact Tagline:** शेतीला ज्ञानाची जोड, प्रगतीचा नवा शोध.
- **Default Language:** Marathi (`mr`)
- **Supported Languages:** Marathi (`mr`), English (`en`), Hindi (`hi`)
- **Target Audience:** Indian farmers, especially farmers in Maharashtra.

## Development Milestones

1. **Research & Verification**
   - Verified 5 real, documented Indian farmer success stories (Padma Shri awardees & institutional references: Smt. Rahibai Soma Popere, Shri Subhash Khetulal Sharma, Hiware Bazar / Shri Popatrao Pawar, Shri Vallabhbhai Vasrambhai Marvaniya, Shri Chintala Venkat Reddy).
   - Verified official Indian & Maharashtra government agricultural schemes (`PM-KISAN`, `PMFBY`, `PM-KUSUM`, `PMKSY`, `Soil Health Card`, `KCC`, `e-NAM`, `PoCRA / NDKSP`).
   - Sourced 22 free-licensed Wikimedia Commons agricultural photographs and saved them locally under `assets/images/`.

2. **Architecture & Folder Structure**
   - Created organized static structure with 8 HTML5 pages, 3 modular CSS files, 4 beginner-friendly Vanilla JS modules, and 4 multilingual JSON data files.

3. **Design System & Typography**
   - Applied exact brand palette: Forest Green (`#245C35`), Leaf Green (`#6E9B45`), Warm Cream (`#F5F2E8`), Harvest Gold (`#E7B84B`), and Dark Text (`#26352C`).
   - Loaded `Noto Sans Devanagari` + `Plus Jakarta Sans` with clean system fallbacks for sharp Marathi and Hindi readability.
   - Created original `assets/icons/logo.svg` emblem and `assets/images/fallback-farm.svg` fallback image.

4. **Multilingual System**
   - Centralized all static UI translations inside `js/translations.js`.
   - Stored user language preference in `localStorage` (`shetisutra_lang`) with Marathi (`mr`) as default.
   - Re-rendered dynamic JSON content seamlessly via a custom `shetisutra:langchange` event.

5. **Content Integrity & Transparency**
   - Clearly labeled `weather-market.html` figures as **SAMPLE / DEMO DATA** with links to official live portals (`IMD`, `Agmarknet`, `e-NAM`).
   - Clearly labeled `stories.html` photographs as illustrative agricultural photos (never misrepresented as portraits of named farmers).
   - Avoided invented personal contact details on `about.html`.

6. **Responsive Fix (Mobile Hero Padding & Nav Breakpoint)**
   - Fixed `.hero-content` shorthand `padding` colliding with `.container` horizontal padding by separating `<div class="container">` and `<div class="hero-content">` inside `index.html`.
   - Raised horizontal navigation breakpoint to `1140px` so all 8 multilingual links collapse cleanly to the mobile drawer before crowding.

7. **Stage 4 — Professional UI/UX Enhancement & Technofest Competition Readiness**
   - Prompt summary: Inspect the existing ShetiSutra project and elevate visual polish, UX, accessibility, responsive layout, and documentation without recreating from scratch or altering verified content.
   - Strengthened brand identity as **ShetiSutra – शेतीसूत्र** across header, hero, and footer across all 8 HTML pages.
   - Refined visual hierarchy in `css/style.css`, `css/pages.css`, and `css/responsive.css`: stronger hero contrast veil, concise hero trust highlights, subtle CSS radial accents on `.page-hero` and `.cta-banner`, refined borders/shadows, alternating table rows, sticky header scroll elevation, anchor `scroll-margin-top`, and `prefers-reduced-motion` support.
   - Upgraded accessibility & interactivity in `js/main.js`, `js/search.js`, and `js/crops.js`: visible `:focus-visible` outlines, accessible Crop Detail Modal (focus trap, `aria-labelledby`, focus restore), `Escape` / outside-click close for mobile drawer, `aria-live="polite"` crop result count, localized `aria-label` on modal close and back-to-top controls, one-click **Reset Filters** button inside empty states, quick-jump bar on `techniques.html`, and mobile horizontal scroll hint on `weather-market.html`.
   - Added all new UI translation keys in Marathi (`mr`), English (`en`), and Hindi (`hi`) inside `js/translations.js`.

8. **Stage 5A — Smart Farmer Assistance, Demo Login & Cost/Profit Calculator**
   - Prompt summary: Extend ShetiSutra with Farmer Tools navigation, non-sensitive demo farmer login, dashboard with real computed KPIs, full 9-crop & 10-category farming cost/profit calculator, safe `localStorage` persistence, printable reports, and complete `mr`/`en`/`hi` translations.
   - Created 4 new pages (`farmer-tools.html`, `farmer-login.html`, `farmer-dashboard.html`, `farming-calculator.html`), `css/farmer-tools.css` (modern airy layout matching ShetiSutra palette + `@media print` report rules), `js/calculator-core.js` (pure reusable formula & validation module), `js/farmer-storage.js` (safe `localStorage` wrapper handling corrupted/missing JSON gracefully), and `js/farmer-tools.js` (page controllers).
   - Updated navigation on all 8 existing HTML pages to include **Farmer Tools (`शेतकरी साधने` / `Farmer Tools` / `किसान उपकरण`)**, highlighted the parent tab when visiting any of the 4 Farmer Tools pages, and added `css/responsive.css` nav breakpoint tuning (`1240px`) for all 9 links.
   - Added complete Marathi, English, and Hindi translation coverage for every new Stage 5A label, category, unit, validation message, report section, and demo disclosure notice.
   - Verified with Node.js unit tests of calculator formulas (`computeSummary`, edge cases for zero production/revenue, negative inputs, decimals, area conversions) plus full HTML/CSS/JS/JSON/i18n/HTTP checks.

9. **Calculator Edit Bug Fix**
   - Fixed edited expense values being silently dropped when submitting `#calcForm` without clicking **Update Expense** first (now auto-commits active/pending expense edits and prevents `Enter` inside expense fields from submitting the outer form).
   - Fixed blank optional `expectedProduction` / `sellingPrice` blocking estimate edits (blank safely treated as `0`, negatives still rejected), added `.editing-row` visual highlight, live summary preview during expense edit, `?edit=` URL cleanup on **Start New**, and localized update/not-found feedback messages (`mr`/`en`/`hi`).

10. **Stage 5B — Crop Disease Identification & Crop Protection Guide**
    - Prompt summary: Build a scientifically grounded, pesticide-safe Crop Health & Protection section linked under Farmer Tools (without adding top-level navbar clutter) covering all 9 existing crops in Marathi, English, and Hindi while preserving Stage 5A and all original 8 pages.
    - Created `data/diseases.json` (18 verified common disease/pest records — 2 per crop — with scientific names, symptoms, affected parts, favourable conditions, prevention, cultural/mechanical/biological/IPM guidance, zero invented pesticide dosages, official sources, and `reviewedDate: "2026-12-24"`).
    - Created `css/crop-health.css`, `js/crop-health.js` (also exporting pure `matchDiseases()` and `getAvailableSymptoms()` for unit testing), `assets/images/crop-health-placeholder.svg` (neutral botanical illustration placeholder), and 4 new HTML pages: `crop-health.html`, `disease-guide.html`, `disease-details.html`, `field-observation.html`.
    - Wired Crop Health inside Farmer Tools Hub (`farmer-tools.html`), Dashboard sidebar (`farmer-dashboard.html`), footers across all pages, and `highlightActiveNav()` inside `js/main.js`.
    - Verified official portals: NPSS (`npss.dac.gov.in`), Maharashtra Agriculture Dept (`krishi.maharashtra.gov.in`), PPQS/CIB&RC (`ppqs.gov.in`), APEDA Farmer Connect (`farmerconnect.apeda.gov.in`), ICAR (`icar.org.in`), MPKV (`mpkv.ac.in` & `mpkv.ac.in/farmer/advisories`), and KVK (`kvk.icar.gov.in`).
    - Added complete `mr`, `en`, and `hi` translations for every new label, category, plant part, 36 symptom tags, IPM 4 pillars, pesticide safety warnings, and empty/error states.
