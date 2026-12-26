/* =========================================================
   ShetiSutra - Dynamic Content Renderer (crops.js)
   Renders:
   - Featured crops on Home page (index.html)
   - Full searchable/filterable Crop Guide + detail modal (crops.html)
   - Farming Techniques (techniques.html)
   - Farmer Success Stories (stories.html)
   - Government Schemes (schemes.html)
   ========================================================= */

(function () {
  "use strict";

  const CATEGORY_LABELS = {
    vegetable: { mr: "भाजीपाला", en: "Vegetable", hi: "सब्जी" },
    fruit: { mr: "फळपीक", en: "Fruit", hi: "फल फसल" },
    cash: { mr: "नगदी पीक", en: "Cash Crop", hi: "नकदी फसल" },
    oilseed: { mr: "तेलबिया", en: "Oilseed", hi: "तिलहन" },
    cereal: { mr: "अन्नधान्य", en: "Cereal", hi: "अनाज" },
    spice: { mr: "मसाले पीक", en: "Spice", hi: "मसाला फसल" }
  };

  const SCHEME_CATEGORY_LABELS = {
    income: { mr: "थेट मदत", en: "Income Support", hi: "सीधी सहायता" },
    insurance: { mr: "पीक विमा", en: "Insurance", hi: "फसल बीमा" },
    energy: { mr: "सौर ऊर्जा", en: "Solar Energy", hi: "सौर ऊर्जा" },
    irrigation: { mr: "सिंचन", en: "Irrigation", hi: "सिंचाई" },
    soil: { mr: "मृदा आरोग्य", en: "Soil Health", hi: "मृदा स्वास्थ्य" },
    credit: { mr: "कृषी कर्ज", en: "Credit", hi: "कृषि ऋण" },
    market: { mr: "बाजारपेठ", en: "Market", hi: "बाजार" },
    maharashtra: { mr: "महाराष्ट्र विशेष", en: "Maharashtra", hi: "महाराष्ट्र विशेष" }
  };

  function showLoadError(container) {
    const lang = window.ShetiSutra.getCurrentLang();
    const messages = {
      mr: "माहिती लोड करता आली नाही. कृपया वेबसाइट स्थानिक सर्व्हर किंवा GitHub Pages वर उघडा.",
      en: "Unable to load data files. Please open this site via GitHub Pages or a local web server (HTTP).",
      hi: "डेटा लोड नहीं हो सका। कृपया वेबसाइट को GitHub Pages या स्थानीय वेब सर्वर (HTTP) पर खोलें।"
    };
    container.innerHTML =
      '<div class="empty-state"><p><strong>' +
      window.ShetiSutra.escapeHtml(messages[lang] || messages.en) +
      "</strong></p></div>";
  }

  /* -------------------------------------------------------
     1. Crops Card Renderer (used on index.html & crops.html)
     ------------------------------------------------------- */
  function buildCropCard(crop, lang, showDetailsBtn) {
    const S = window.ShetiSutra;
    const catLabel = S.pickLang(CATEGORY_LABELS[crop.category], lang);
    const name = S.escapeHtml(S.pickLang(crop.name, lang));
    const summary = S.escapeHtml(S.pickLang(crop.summary, lang));
    const season = S.escapeHtml(S.pickLang(crop.season, lang));
    const soil = S.escapeHtml(S.pickLang(crop.soil, lang));
    const region = S.escapeHtml(S.pickLang(crop.region, lang));

    const seasonLbl = S.escapeHtml(S.t("label_season", lang));
    const soilLbl = S.escapeHtml(S.t("label_soil", lang));
    const regionLbl = S.escapeHtml(S.t("label_region", lang));
    const btnLbl = S.escapeHtml(S.t("btn_view_details", lang));

    const actionHtml = showDetailsBtn
      ? '<button type="button" class="btn btn-primary btn-sm" data-open-crop="' +
        S.escapeHtml(crop.id) +
        '">' +
        btnLbl +
        "</button>"
      : '<a class="btn btn-outline btn-sm" href="crops.html#' +
        S.escapeHtml(crop.id) +
        '">' +
        btnLbl +
        "</a>";

    return (
      '<article class="card" id="' +
      S.escapeHtml(crop.id) +
      '">' +
      '<div class="card-img-wrap">' +
      '<img src="' +
      S.escapeHtml(crop.image) +
      '" alt="' +
      name +
      '" loading="lazy">' +
      '<span class="card-img-badge">' +
      S.escapeHtml(catLabel) +
      "</span>" +
      "</div>" +
      '<div class="card-body">' +
      '<h3 class="card-title">' +
      name +
      "</h3>" +
      '<p class="card-text">' +
      summary +
      "</p>" +
      '<div class="crop-meta">' +
      "<div><strong>" +
      seasonLbl +
      ":</strong> " +
      season +
      "</div>" +
      "<div><strong>" +
      soilLbl +
      ":</strong> " +
      soil +
      "</div>" +
      "<div><strong>" +
      regionLbl +
      ":</strong> " +
      region +
      "</div>" +
      "</div>" +
      '<div class="card-footer">' +
      actionHtml +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  let lastFocusedTrigger = null;

  function openCropModal(crop, triggerEl) {
    const S = window.ShetiSutra;
    const modal = document.getElementById("cropModal");
    const body = document.getElementById("cropModalBody");
    const img = document.getElementById("cropModalImg");
    const closeBtn = document.getElementById("cropModalClose");
    if (!modal || !body || !img || !crop) return;

    lastFocusedTrigger = triggerEl || document.activeElement;

    const lang = S.getCurrentLang();
    const catLabel = S.pickLang(CATEGORY_LABELS[crop.category], lang);
    img.src = crop.image;
    img.alt = S.pickLang(crop.name, lang);
    S.setupImageFallbacks(modal);

    body.innerHTML =
      '<span class="badge">' +
      S.escapeHtml(catLabel) +
      "</span>" +
      '<h2 id="cropModalTitle" class="section-title mt-1">' +
      S.escapeHtml(S.pickLang(crop.name, lang)) +
      "</h2>" +
      '<p class="section-subtitle">' +
      S.escapeHtml(S.pickLang(crop.summary, lang)) +
      "</p>" +
      '<div class="modal-detail-grid">' +
      '<div class="detail-row"><h4>' +
      S.escapeHtml(S.t("label_season", lang)) +
      "</h4><p>" +
      S.escapeHtml(S.pickLang(crop.season, lang)) +
      "</p></div>" +
      '<div class="detail-row"><h4>' +
      S.escapeHtml(S.t("label_soil", lang)) +
      "</h4><p>" +
      S.escapeHtml(S.pickLang(crop.soil, lang)) +
      "</p></div>" +
      '<div class="detail-row"><h4>' +
      S.escapeHtml(S.t("label_cultivation", lang)) +
      "</h4><p>" +
      S.escapeHtml(S.pickLang(crop.cultivation, lang)) +
      "</p></div>" +
      '<div class="detail-row"><h4>' +
      S.escapeHtml(S.t("label_irrigation", lang)) +
      "</h4><p>" +
      S.escapeHtml(S.pickLang(crop.irrigation, lang)) +
      "</p></div>" +
      '<div class="detail-row"><h4>' +
      S.escapeHtml(S.t("label_harvesting", lang)) +
      "</h4><p>" +
      S.escapeHtml(S.pickLang(crop.harvesting, lang)) +
      "</p></div>" +
      '<div class="detail-row"><h4>' +
      S.escapeHtml(S.t("label_region", lang)) +
      "</h4><p>" +
      S.escapeHtml(S.pickLang(crop.region, lang)) +
      "</p></div>" +
      "</div>";

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (closeBtn) closeBtn.focus();
  }

  function closeCropModal() {
    const modal = document.getElementById("cropModal");
    if (!modal || !modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
      lastFocusedTrigger.focus();
      lastFocusedTrigger = null;
    }
  }

  function setupCropModalEvents() {
    const modal = document.getElementById("cropModal");
    const closeBtn = document.getElementById("cropModalClose");
    if (!modal) return;

    if (closeBtn) {
      closeBtn.addEventListener("click", closeCropModal);
    }
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeCropModal();
    });
    document.addEventListener("keydown", function (e) {
      if (!modal.classList.contains("open")) return;
      if (e.key === "Escape") {
        closeCropModal();
        return;
      }
      // Keyboard focus trap inside open modal dialog
      if (e.key === "Tab") {
        const focusable = modal.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  async function initCropsPage() {
    const grid = document.getElementById("cropsGrid");
    const countEl = document.getElementById("cropsCount");
    if (!grid) return;

    let crops = [];
    setupCropModalEvents();

    const controls = window.ShetiSutraSearch.initFilterControls({
      searchInputId: "cropSearch",
      filterSelector: ".filter-btn[data-scope='crops']",
      onFilter: function (query, category) {
        renderFiltered(query, category);
      }
    });

    function renderFiltered(query, category) {
      const S = window.ShetiSutra;
      const lang = S.getCurrentLang();
      const filtered = crops.filter(function (crop) {
        const catOk = category === "all" || crop.category === category;
        const searchOk = window.ShetiSutraSearch.matchesQuery(query, [
          crop.name.mr,
          crop.name.en,
          crop.name.hi,
          crop.summary.mr,
          crop.summary.en,
          crop.summary.hi,
          crop.region.mr,
          crop.region.en,
          crop.region.hi,
          crop.season.mr,
          crop.season.en,
          crop.season.hi
        ]);
        return catOk && searchOk;
      });

      if (countEl) {
        countEl.textContent = S.t("crops_showing", lang).replace("{n}", filtered.length);
      }

      if (filtered.length === 0) {
        grid.innerHTML =
          '<div class="empty-state"><p>' +
          S.escapeHtml(S.t("no_results", lang)) +
          '</p><button type="button" class="btn btn-outline btn-sm" id="resetCropsBtn">' +
          S.escapeHtml(S.t("btn_reset_filters", lang)) +
          "</button></div>";
        const resetBtn = document.getElementById("resetCropsBtn");
        if (resetBtn) resetBtn.addEventListener("click", controls.reset);
        return;
      }

      grid.innerHTML = filtered
        .map(function (c) {
          return buildCropCard(c, lang, true);
        })
        .join("");

      S.setupImageFallbacks(grid);
      grid.querySelectorAll("[data-open-crop]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-open-crop");
          const crop = crops.find(function (c) {
            return c.id === id;
          });
          if (crop) openCropModal(crop, btn);
        });
      });
    }

    try {
      crops = await window.ShetiSutra.loadJSON("data/crops.json");
      const st = controls.getState();
      renderFiltered(st.query, st.category);

      // Open modal automatically if linked via hash e.g. crops.html#grapes
      const hashId = window.location.hash.replace("#", "");
      if (hashId) {
        const found = crops.find(function (c) {
          return c.id === hashId;
        });
        if (found) openCropModal(found);
      }
    } catch (err) {
      showLoadError(grid);
    }

    document.addEventListener("shetisutra:langchange", function () {
      if (crops.length > 0) {
        const st = controls.getState();
        renderFiltered(st.query, st.category);
      }
    });
  }

  /* -------------------------------------------------------
     2. Featured Crops on Homepage (index.html)
     ------------------------------------------------------- */
  async function initHomeFeatured() {
    const cropsEl = document.getElementById("homeFeaturedCrops");
    const techEl = document.getElementById("homeFeaturedTechniques");
    const storiesEl = document.getElementById("homeFeaturedStories");
    const schemesEl = document.getElementById("homeFeaturedSchemes");

    if (!cropsEl && !techEl && !storiesEl && !schemesEl) return;

    const S = window.ShetiSutra;
    let crops = [], techs = [], stories = [], schemes = [];

    function renderAll() {
      const lang = S.getCurrentLang();

      if (cropsEl && crops.length) {
        cropsEl.innerHTML = crops
          .slice(0, 3)
          .map(function (c) {
            return buildCropCard(c, lang, false);
          })
          .join("");
        S.setupImageFallbacks(cropsEl);
      }

      if (techEl && techs.length) {
        techEl.innerHTML = techs
          .slice(0, 3)
          .map(function (item) {
            return (
              '<article class="card">' +
              '<div class="card-img-wrap">' +
              '<img src="' + S.escapeHtml(item.image) + '" alt="' + S.escapeHtml(S.pickLang(item.name, lang)) + '" loading="lazy">' +
              "</div>" +
              '<div class="card-body">' +
              '<h3 class="card-title">' + S.escapeHtml(S.pickLang(item.name, lang)) + "</h3>" +
              '<p class="card-text">' + S.escapeHtml(S.pickLang(item.intro, lang)) + "</p>" +
              '<div class="card-footer">' +
              '<a class="btn btn-outline btn-sm" href="techniques.html#' + S.escapeHtml(item.id) + '">' +
              S.escapeHtml(S.t("btn_read_more", lang)) +
              "</a></div></div></article>"
            );
          })
          .join("");
        S.setupImageFallbacks(techEl);
      }

      if (storiesEl && stories.length) {
        storiesEl.innerHTML = stories
          .slice(0, 2)
          .map(function (st) {
            return (
              '<article class="card">' +
              '<div class="card-img-wrap">' +
              '<img src="' + S.escapeHtml(st.image) + '" alt="' + S.escapeHtml(S.pickLang(st.imageCaption, lang)) + '" loading="lazy">' +
              '<span class="card-img-badge">' + S.escapeHtml(S.pickLang(st.badge, lang)) + "</span>" +
              "</div>" +
              '<div class="card-body">' +
              '<h3 class="card-title">' + S.escapeHtml(S.pickLang(st.name, lang)) + "</h3>" +
              '<p class="card-text"><strong>' + S.escapeHtml(S.pickLang(st.location, lang)) + "</strong> — " +
              S.escapeHtml(S.pickLang(st.lessons, lang)) + "</p>" +
              '<p class="card-note-italic">' +
              S.escapeHtml(S.pickLang(st.imageCaption, lang)) + "</p>" +
              '<div class="card-footer">' +
              '<a class="btn btn-outline btn-sm" href="stories.html#' + S.escapeHtml(st.id) + '">' +
              S.escapeHtml(S.t("btn_read_story", lang)) +
              "</a></div></div></article>"
            );
          })
          .join("");
        S.setupImageFallbacks(storiesEl);
      }

      if (schemesEl && schemes.length) {
        schemesEl.innerHTML = schemes
          .slice(0, 3)
          .map(function (sc) {
            return (
              '<article class="scheme-card">' +
              '<div class="scheme-top">' +
              '<h3 class="card-title" style="margin:0;">' + S.escapeHtml(S.pickLang(sc.name, lang)) + "</h3>" +
              '<span class="badge badge-gold">' + S.escapeHtml(sc.code) + "</span>" +
              "</div>" +
              '<p class="card-text" style="margin:0;">' + S.escapeHtml(S.pickLang(sc.intro, lang)) + "</p>" +
              '<div class="scheme-footer">' +
              '<a class="btn btn-primary btn-sm" href="schemes.html#' + S.escapeHtml(sc.id) + '">' +
              S.escapeHtml(S.t("btn_view_details", lang)) +
              "</a>" +
              '<a href="' + S.escapeHtml(sc.officialUrl) + '" target="_blank" rel="noopener noreferrer">' +
              S.escapeHtml(S.t("btn_official_site", lang)) + " ↗</a>" +
              "</div></article>"
            );
          })
          .join("");
      }
    }

    try {
      const results = await Promise.all([
        cropsEl ? S.loadJSON("data/crops.json") : Promise.resolve([]),
        techEl ? S.loadJSON("data/techniques.json") : Promise.resolve([]),
        storiesEl ? S.loadJSON("data/stories.json") : Promise.resolve([]),
        schemesEl ? S.loadJSON("data/schemes.json") : Promise.resolve([])
      ]);
      crops = results[0];
      techs = results[1];
      stories = results[2];
      schemes = results[3];
      renderAll();
    } catch (err) {
      if (cropsEl) showLoadError(cropsEl);
    }

    document.addEventListener("shetisutra:langchange", renderAll);
  }

  /* -------------------------------------------------------
     3. Farming Techniques Page (techniques.html)
     ------------------------------------------------------- */
  async function initTechniquesPage() {
    const list = document.getElementById("techniquesList");
    const jumpBar = document.getElementById("techniquesJumpBar");
    if (!list) return;

    const S = window.ShetiSutra;
    let items = [];

    function render() {
      const lang = S.getCurrentLang();

      if (jumpBar && items.length) {
        jumpBar.innerHTML =
          '<div class="jump-bar-label">' +
          S.escapeHtml(S.t("tech_jump_label", lang)) +
          '</div><div class="jump-pills">' +
          items
            .map(function (item) {
              return (
                '<a class="jump-pill" href="#' +
                S.escapeHtml(item.id) +
                '">' +
                S.escapeHtml(S.pickLang(item.name, lang).replace(/\s*\([^)]*\)\s*/g, "")) +
                "</a>"
              );
            })
            .join("") +
          "</div>";
      }

      list.innerHTML = items
        .map(function (item) {
          const steps = (item.steps[lang] || item.steps.mr || [])
            .map(function (s) {
              return "<li>" + S.escapeHtml(s) + "</li>";
            })
            .join("");
          const advs = (item.advantages[lang] || item.advantages.mr || [])
            .map(function (a) {
              return "<li>" + S.escapeHtml(a) + "</li>";
            })
            .join("");

          return (
            '<article class="technique-card" id="' + S.escapeHtml(item.id) + '">' +
            '<div class="technique-media">' +
            '<img src="' + S.escapeHtml(item.image) + '" alt="' + S.escapeHtml(S.pickLang(item.name, lang)) + '" loading="lazy">' +
            "</div>" +
            '<div class="technique-content">' +
            '<h2 class="section-title" style="font-size:1.5rem;margin-bottom:8px;">' +
            S.escapeHtml(S.pickLang(item.name, lang)) + "</h2>" +
            '<p style="color:#45574C;margin-bottom:10px;">' +
            S.escapeHtml(S.pickLang(item.intro, lang)) + "</p>" +
            '<div class="technique-grid">' +
            '<div class="technique-box"><h4>' + S.escapeHtml(S.t("label_how_works", lang)) + "</h4><p>" +
            S.escapeHtml(S.pickLang(item.howItWorks, lang)) + "</p></div>" +
            '<div class="technique-box"><h4>' + S.escapeHtml(S.t("label_suitable", lang)) + "</h4><p>" +
            S.escapeHtml(S.pickLang(item.suitableFor, lang)) + "</p></div>" +
            '<div class="technique-box"><h4>' + S.escapeHtml(S.t("label_steps", lang)) + "</h4><ol>" +
            steps + "</ol></div>" +
            '<div class="technique-box"><h4>' + S.escapeHtml(S.t("label_advantages", lang)) + "</h4><ul>" +
            advs + "</ul></div>" +
            "</div></div></article>"
          );
        })
        .join("");
      S.setupImageFallbacks(list);
    }

    try {
      items = await S.loadJSON("data/techniques.json");
      render();
    } catch (err) {
      showLoadError(list);
    }

    document.addEventListener("shetisutra:langchange", function () {
      if (items.length) render();
    });
  }

  /* -------------------------------------------------------
     4. Farmer Stories Page (stories.html)
     ------------------------------------------------------- */
  async function initStoriesPage() {
    const list = document.getElementById("storiesList");
    if (!list) return;

    const S = window.ShetiSutra;
    let stories = [];

    function render() {
      const lang = S.getCurrentLang();
      list.innerHTML = stories
        .map(function (st) {
          return (
            '<article class="story-card" id="' + S.escapeHtml(st.id) + '">' +
            '<div class="story-media">' +
            '<img src="' + S.escapeHtml(st.image) + '" alt="' + S.escapeHtml(S.pickLang(st.imageCaption, lang)) + '" loading="lazy">' +
            '<div class="story-img-caption">' + S.escapeHtml(S.pickLang(st.imageCaption, lang)) + "</div>" +
            "</div>" +
            '<div class="story-content">' +
            '<span class="badge badge-gold mb-2">' + S.escapeHtml(S.pickLang(st.badge, lang)) + "</span>" +
            '<h2 class="section-title" style="font-size:1.45rem;margin-bottom:4px;">' +
            S.escapeHtml(S.pickLang(st.name, lang)) + "</h2>" +
            '<p class="story-location">📍 ' + S.escapeHtml(S.pickLang(st.location, lang)) + "</p>" +
            '<div class="story-sections">' +
            '<div class="story-item"><strong>' + S.escapeHtml(S.t("label_background", lang)) + "</strong>" +
            S.escapeHtml(S.pickLang(st.background, lang)) + "</div>" +
            '<div class="story-item"><strong>' + S.escapeHtml(S.t("label_techniques_adopted", lang)) + "</strong>" +
            S.escapeHtml(S.pickLang(st.techniques, lang)) + "</div>" +
            '<div class="story-item"><strong>' + S.escapeHtml(S.t("label_challenges", lang)) + "</strong>" +
            S.escapeHtml(S.pickLang(st.challenges, lang)) + "</div>" +
            '<div class="story-item"><strong>' + S.escapeHtml(S.t("label_results", lang)) + "</strong>" +
            S.escapeHtml(S.pickLang(st.results, lang)) + "</div>" +
            '<div class="story-item lesson full-span"><strong>' + S.escapeHtml(S.t("label_lessons", lang)) + "</strong>" +
            S.escapeHtml(S.pickLang(st.lessons, lang)) + "</div>" +
            "</div>" +
            '<div class="story-source">' +
            "<span><strong>" + S.escapeHtml(S.t("label_source", lang)) + ":</strong> " + S.escapeHtml(st.sourceName) + "</span>" +
            '<a class="btn btn-outline btn-sm" href="' + S.escapeHtml(st.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' +
            S.escapeHtml(S.t("btn_verify_source", lang)) + " ↗</a>" +
            "</div></div></article>"
          );
        })
        .join("");
      S.setupImageFallbacks(list);
    }

    try {
      stories = await S.loadJSON("data/stories.json");
      render();
    } catch (err) {
      showLoadError(list);
    }

    document.addEventListener("shetisutra:langchange", function () {
      if (stories.length) render();
    });
  }

  /* -------------------------------------------------------
     5. Government Schemes Page (schemes.html)
     ------------------------------------------------------- */
  async function initSchemesPage() {
    const grid = document.getElementById("schemesGrid");
    if (!grid) return;

    const S = window.ShetiSutra;
    let schemes = [];

    const controls = window.ShetiSutraSearch.initFilterControls({
      searchInputId: "schemeSearch",
      filterSelector: ".filter-btn[data-scope='schemes']",
      onFilter: function (query, category) {
        renderFiltered(query, category);
      }
    });

    function renderFiltered(query, category) {
      const lang = S.getCurrentLang();
      const filtered = schemes.filter(function (sc) {
        const catOk = category === "all" || sc.category === category;
        const searchOk = window.ShetiSutraSearch.matchesQuery(query, [
          sc.code,
          sc.name.mr,
          sc.name.en,
          sc.name.hi,
          sc.intro.mr,
          sc.intro.en,
          sc.intro.hi,
          sc.benefits.mr,
          sc.benefits.en,
          sc.benefits.hi
        ]);
        return catOk && searchOk;
      });

      if (filtered.length === 0) {
        grid.innerHTML =
          '<div class="empty-state"><p>' +
          S.escapeHtml(S.t("no_results", lang)) +
          '</p><button type="button" class="btn btn-outline btn-sm" id="resetSchemesBtn">' +
          S.escapeHtml(S.t("btn_reset_filters", lang)) +
          "</button></div>";
        const resetBtn = document.getElementById("resetSchemesBtn");
        if (resetBtn) resetBtn.addEventListener("click", controls.reset);
        return;
      }

      grid.innerHTML = filtered
        .map(function (sc) {
          const docs = (sc.documents[lang] || sc.documents.mr || [])
            .map(function (d) {
              return "<li>" + S.escapeHtml(d) + "</li>";
            })
            .join("");
          const catLbl = S.pickLang(SCHEME_CATEGORY_LABELS[sc.category], lang);

          return (
            '<article class="scheme-card" id="' + S.escapeHtml(sc.id) + '">' +
            '<div class="scheme-top">' +
            '<div><span class="badge mb-2">' + S.escapeHtml(catLbl) + "</span>" +
            '<h2 class="card-title" style="margin:4px 0 0;">' + S.escapeHtml(S.pickLang(sc.name, lang)) + "</h2></div>" +
            '<span class="badge badge-gold">' + S.escapeHtml(sc.code) + "</span>" +
            "</div>" +
            '<p style="color:#46574C;font-size:0.95rem;">' + S.escapeHtml(S.pickLang(sc.intro, lang)) + "</p>" +
            '<div class="scheme-block"><h4>' + S.escapeHtml(S.t("label_eligibility", lang)) + "</h4><p>" +
            S.escapeHtml(S.pickLang(sc.eligibility, lang)) + "</p></div>" +
            '<div class="scheme-block"><h4>' + S.escapeHtml(S.t("label_benefits", lang)) + "</h4><p>" +
            S.escapeHtml(S.pickLang(sc.benefits, lang)) + "</p></div>" +
            '<div class="scheme-block"><h4>' + S.escapeHtml(S.t("label_documents", lang)) + "</h4><ul>" +
            docs + "</ul></div>" +
            '<div class="scheme-footer">' +
            "<span>" + S.escapeHtml(S.pickLang(sc.sourceLabel, lang)) + "</span>" +
            '<a class="btn btn-primary btn-sm" href="' + S.escapeHtml(sc.officialUrl) + '" target="_blank" rel="noopener noreferrer">' +
            S.escapeHtml(S.t("btn_official_site", lang)) + " ↗</a>" +
            "</div></article>"
          );
        })
        .join("");
    }

    try {
      schemes = await S.loadJSON("data/schemes.json");
      const st = controls.getState();
      renderFiltered(st.query, st.category);
    } catch (err) {
      showLoadError(grid);
    }

    document.addEventListener("shetisutra:langchange", function () {
      if (schemes.length) {
        const st = controls.getState();
        renderFiltered(st.query, st.category);
      }
    });
  }

  /* -------------------------------------------------------
     6. Weather & Market Page (weather-market.html)
        Clearly labeled SAMPLE / DEMO data (no fake live feeds!)
     ------------------------------------------------------- */
  function initWeatherMarketPage() {
    const weatherGrid = document.getElementById("demoWeatherGrid");
    const marketBody = document.getElementById("demoMarketBody");
    if (!weatherGrid && !marketBody) return;

    const S = window.ShetiSutra;

    const SAMPLE_WEATHER = [
      {
        city: { mr: "नाशिक (उदाहरण)", en: "Nashik (Sample)", hi: "नासिक (नमूना)" },
        temp: "28°C",
        cond: { mr: "अंशतः ढगाळ (डेमो)", en: "Partly Cloudy (Demo)", hi: "आंशिक बादल (डेमो)" },
        humidity: "54%",
        wind: "12 km/h"
      },
      {
        city: { mr: "पुणे (उदाहरण)", en: "Pune (Sample)", hi: "पुणे (नमूना)" },
        temp: "29°C",
        cond: { mr: "स्वच्छ आकाश (डेमो)", en: "Clear Sky (Demo)", hi: "साफ आसमान (डेमो)" },
        humidity: "48%",
        wind: "10 km/h"
      },
      {
        city: { mr: "नागपूर (उदाहरण)", en: "Nagpur (Sample)", hi: "नागपुर (नमूना)" },
        temp: "31°C",
        cond: { mr: "उबदार व कोरडे (डेमो)", en: "Warm & Dry (Demo)", hi: "गर्म और शुष्क (डेमो)" },
        humidity: "38%",
        wind: "14 km/h"
      },
      {
        city: { mr: "कोल्हापूर (उदाहरण)", en: "Kolhapur (Sample)", hi: "कोल्हापुर (नमूना)" },
        temp: "27°C",
        cond: { mr: "सौम्य वारे (डेमो)", en: "Mild Breeze (Demo)", hi: "हल्की हवा (डेमो)" },
        humidity: "62%",
        wind: "15 km/h"
      }
    ];

    const SAMPLE_MARKET = [
      {
        crop: { mr: "कांदा (लाल) — डेमो", en: "Onion (Red) — Demo", hi: "प्याज (लाल) — डेमो" },
        market: { mr: "लासलगाव (नाशिक)", en: "Lasalgaon (Nashik)", hi: "लासलगाँव (नासिक)" },
        variety: { mr: "रब्बी / उन्हाळ", en: "Rabi / Unhal", hi: "रबी / ग्रीष्म" },
        min: "₹1,200",
        modal: "₹1,850",
        max: "₹2,300"
      },
      {
        crop: { mr: "सोयाबीन — डेमो", en: "Soybean — Demo", hi: "सोयाबीन — डेमो" },
        market: { mr: "लातूर एपीएमसी", en: "Latur APMC", hi: "लातूर एपीएमसी" },
        variety: { mr: "पिवळे", en: "Yellow", hi: "पीला" },
        min: "₹3,900",
        modal: "₹4,350",
        max: "₹4,650"
      },
      {
        crop: { mr: "द्राक्ष — डेमो", en: "Grapes — Demo", hi: "अंगूर — डेमो" },
        market: { mr: "पिंपळगाव बसवंत", en: "Pimpalgaon Baswant", hi: "पिंपलगाँव बसवंत" },
        variety: { mr: "थॉम्पसन सीडलेस", en: "Thompson Seedless", hi: "थॉम्पसन सीडलेस" },
        min: "₹4,000",
        modal: "₹5,400",
        max: "₹6,800"
      },
      {
        crop: { mr: "गहू — डेमो", en: "Wheat — Demo", hi: "गेहूँ — डेमो" },
        market: { mr: "पुणे गुलटेकडी", en: "Pune Gultekdi", hi: "पुणे गुलटेकड़ी" },
        variety: { mr: "लोकवन", en: "Lokwan", hi: "लोकवन" },
        min: "₹2,450",
        modal: "₹2,750",
        max: "₹3,100"
      },
      {
        crop: { mr: "कापूस — डेमो", en: "Cotton — Demo", hi: "कपास — डेमो" },
        market: { mr: "यवतमाळ", en: "Yavatmal", hi: "यवतमाल" },
        variety: { mr: "मध्यम लांब तंतू", en: "Medium Staple", hi: "मध्यम रेशा" },
        min: "₹6,500",
        modal: "₹7,050",
        max: "₹7,400"
      },
      {
        crop: { mr: "हळद — डेमो", en: "Turmeric — Demo", hi: "हल्दी — डेमो" },
        market: { mr: "सांगली", en: "Sangli", hi: "सांगली" },
        variety: { mr: "राजापुरी", en: "Rajapuri", hi: "राजापुरी" },
        min: "₹9,500",
        modal: "₹11,800",
        max: "₹13,200"
      }
    ];

    const controls = window.ShetiSutraSearch.initFilterControls({
      searchInputId: "marketSearch",
      onFilter: function (query) {
        renderMarket(query);
      }
    });

    function renderWeather() {
      if (!weatherGrid) return;
      const lang = S.getCurrentLang();
      weatherGrid.innerHTML = SAMPLE_WEATHER.map(function (w) {
        return (
          '<article class="weather-card">' +
          '<div class="weather-top">' +
          '<div><h3 class="weather-city">' + S.escapeHtml(S.pickLang(w.city, lang)) + "</h3>" +
          '<p style="font-size:0.86rem;color:#526358;">' + S.escapeHtml(S.pickLang(w.cond, lang)) + "</p></div>" +
          '<div class="weather-temp">' + S.escapeHtml(w.temp) + "</div>" +
          "</div>" +
          '<div class="weather-meta">' +
          "<span>💧 " + S.escapeHtml(S.t("wm_humidity", lang)) + ": " + S.escapeHtml(w.humidity) + "</span>" +
          "<span>🌬️ " + S.escapeHtml(S.t("wm_wind", lang)) + ": " + S.escapeHtml(w.wind) + "</span>" +
          "</div></article>"
        );
      }).join("");
    }

    function renderMarket(query) {
      if (!marketBody) return;
      const lang = S.getCurrentLang();
      const filtered = SAMPLE_MARKET.filter(function (row) {
        return window.ShetiSutraSearch.matchesQuery(query, [
          row.crop.mr, row.crop.en, row.crop.hi,
          row.market.mr, row.market.en, row.market.hi,
          row.variety.mr, row.variety.en, row.variety.hi
        ]);
      });

      if (filtered.length === 0) {
        marketBody.innerHTML =
          '<tr><td colspan="6" class="text-center" style="padding:24px;">' +
          '<p class="mb-2">' + S.escapeHtml(S.t("no_results", lang)) + "</p>" +
          '<button type="button" class="btn btn-outline btn-sm" id="resetMarketBtn">' +
          S.escapeHtml(S.t("btn_reset_filters", lang)) +
          "</button></td></tr>";
        const resetBtn = document.getElementById("resetMarketBtn");
        if (resetBtn) resetBtn.addEventListener("click", controls.reset);
        return;
      }

      marketBody.innerHTML = filtered
        .map(function (r) {
          return (
            "<tr>" +
            "<td><strong>" + S.escapeHtml(S.pickLang(r.crop, lang)) + "</strong></td>" +
            "<td>" + S.escapeHtml(S.pickLang(r.market, lang)) + "</td>" +
            "<td>" + S.escapeHtml(S.pickLang(r.variety, lang)) + "</td>" +
            "<td>" + S.escapeHtml(r.min) + "</td>" +
            '<td class="price-highlight">' + S.escapeHtml(r.modal) + "</td>" +
            "<td>" + S.escapeHtml(r.max) + "</td>" +
            "</tr>"
          );
        })
        .join("");
    }

    renderWeather();
    renderMarket("");

    document.addEventListener("shetisutra:langchange", function () {
      renderWeather();
      renderMarket(controls.getState().query);
    });
  }

  // Initialize whichever sections exist on the current page
  document.addEventListener("DOMContentLoaded", function () {
    initHomeFeatured();
    initCropsPage();
    initTechniquesPage();
    initStoriesPage();
    initSchemesPage();
    initWeatherMarketPage();
  });
})();
