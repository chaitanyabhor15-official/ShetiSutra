# ShetiSutra (शेतीसूत्र) — Multilingual Indian Agriculture Information Portal

**Tagline:** शेतीला ज्ञानाची जोड, प्रगतीचा नवा शोध.  
**Competition:** Technofest AI Web Design Challenge (Individual SYBCA Student Project)

ShetiSutra (शेतीसूत्र) is a responsive, static, 20-page multilingual agricultural information website built specifically for Indian farmers, with a primary focus on Maharashtra. It supports **Marathi (default)**, **English**, and **Hindi** using pure HTML5, CSS3, Vanilla JavaScript, JSON datasets, and browser `localStorage` — **zero backend, zero paid APIs, and instant deployment on GitHub Pages**.

---

## Complete Feature Overview (Stages 1–5D)

- **Stages 1–4 — Core Portal (8 Pages):**
  1. `index.html` — Home (hero, introduction, stats, quick nav, featured crops/techniques/stories/schemes, photographic dividers, info highlights)
  2. `crops.html` — Crop Guide (9 crops: onion, grapes, sugarcane, cotton, soybean, wheat, rice, pomegranate, turmeric — live search, category filters, accessible modal)
  3. `techniques.html` — Farming Techniques (7 sustainable methods with quick-jump pills)
  4. `stories.html` — Farmer Stories (5 verified real Padma Shri / documented Indian farmer stories with source links & honestly labeled illustrative photos)
  5. `schemes.html` — Government Schemes (8 central & Maharashtra schemes with search, filters, eligibility, benefits, documents & official `.gov.in` links)
  6. `weather-market.html` — Weather & Market Information (clearly labeled **SAMPLE / DEMO DATA** layout + official live IMD, Agmarknet & e-NAM links)
  7. `resources.html` — Agricultural Resources (official portals, Maharashtra agricultural universities, ICAR, Vikaspedia, KVK & DD Kisan)
  8. `about.html` — About Us (project overview, objectives, audience, technology stack, sources & competition badge)

- **Stage 5A — Smart Farmer Assistance (4 Pages):**
  9. `farmer-tools.html` — Farmer Tools Hub (overview of 5A–5D tools with visual cards)
  10. `farmer-login.html` — Demo Farmer Login & Profile Editor (**browser-local demo only — NO passwords, OTP, or Aadhaar**)
  11. `farmer-dashboard.html` — Farmer Dashboard (real-time KPIs & charts computed from saved `localStorage` records)
  12. `farming-calculator.html` — Cost, Revenue & Profit Calculator (all 9 crops, 10 expense categories, edit/delete records, print-to-PDF financial report)

- **Stage 5B — Crop Health & Protection Guide (4 Pages):**
  13. `crop-health.html` — Crop Health Hub (4-pillar IPM guide, pesticide safety warnings & official advisory portals)
  14. `disease-guide.html` — Searchable Disease & Pest Library (18 verified records across all 9 crops; **zero invented pesticide dosages**)
  15. `disease-details.html` — Detailed Disease/Pest View (`?id=<recordId>`)
  16. `field-observation.html` — Guided Field Observation & Symptom Matcher (cautious possible matches only; not AI diagnosis)

- **Stage 5C — Smart Crop Maintenance Calendar (3 Pages):**
  17. `crop-maintenance.html` — Maintenance Dashboard (4 status tiles, Today/Upcoming boards, 9-crop visual selector)
  18. `crop-calendar.html` — Sowing-Date Calendar & Activity Tracker (add/edit/delete/toggle completion, filters, notes stored locally)
  19. `crop-maintenance-details.html` — Detailed Crop Stages & Guidance (`?crop=<id>` — irrigation, soil-test nutrient care, weeding & harvest)

- **Stage 5D — Soil Health, Water Requirement & Yield Estimator (1 Page):**
  20. `soil-water-yield.html` — Three interactive Agritech tools in one page:
      - **Soil Health Analyzer** (pH, OC, EC, N, P, K against ICAR Soil Health Card thresholds; measured vs. reference distinction; zero invented fertilizer doses)
      - **Smart Water Requirement Calculator** (FAO-56/ICAR indicative water estimate, Drip vs. Sprinkler vs. Flood comparison chart, transparent formula)
      - **Crop Yield & Profit Estimator** (live revenue, expenses, net profit/loss & break-even calculations)

---

## Architecture & Hosting Recommendation

- **Architecture:** **100% Static Frontend** (`HTML5` + `CSS3` + `Vanilla JS` + `JSON` + `localStorage`). No `package.json`, no Express server, no MongoDB/backend required.
- **Primary Deployment Platform:** **GitHub Pages** (free, HTTPS, zero build step, serves all 20 pages + `css/` + `js/` + `data/` + `assets/` directly from repository root). Includes `.nojekyll` and `.gitignore`.
- **No Environment Variables Required.**

### Deploy on GitHub Pages (Recommended)
1. Create a public GitHub repository (e.g., `ShetiSutra`).
2. Upload the **contents** of the `ShetiSutra/` folder so `index.html`, `.nojekyll`, `css/`, `js/`, `data/`, and `assets/` are at the repository root (via Git/GitHub Desktop or GitHub Web **Add file → Upload files**).
3. Go to **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **Deploy from a branch** → Branch: `main` → Folder: `/ (root)` → click **Save**.
5. Your live site URL will be published at `https://<your-username>.github.io/<repo-name>/` within ~1 minute.

### Run Locally
Because dynamic pages fetch JSON from `data/*.json`, open via a local HTTP server (not `file://`):
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` (or use VS Code **Live Server**).

---

## Data Integrity & Credits

- **728 translation keys** per language (`mr` default, `en`, `hi`) in `js/translations.js`.
- **24 verified free-licensed Wikimedia Commons photographs** credited in [`docs/IMAGE-CREDITS.md`](docs/IMAGE-CREDITS.md), plus 3 original SVGs (`logo.svg`, `fallback-farm.svg`, `crop-health-placeholder.svg`).
- **Demo Notice:** Demo login, calculator estimates, saved soil/yield/activity records stay strictly inside the user's browser `localStorage`. Weather/APMC figures on `weather-market.html` are clearly labeled sample data. No personal credentials, bank details, or fake statistics are collected or displayed.

---

*Individual SYBCA Student Competition Project — Technofest AI Web Design Challenge.*
