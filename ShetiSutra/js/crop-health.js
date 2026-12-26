/* =========================================================
   ShetiSutra (शेतीसूत्र) - Crop Health & Protection Module
   Supports:
     1. crop-health.html (Hub, stats, IPM & safety overview)
     2. disease-guide.html (Search, crop/category/symptom filters)
     3. disease-details.html?id=<id> (Detailed educational view)
     4. field-observation.html (Guided symptom matcher — NOT AI diagnosis)
   Also exports pure matchDiseases() for Node.js unit testing.
   ========================================================= */

(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = factory();
  } else {
    root.ShetiSutraHealth = factory();
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const PLACEHOLDER_IMG = "assets/images/crop-health-placeholder.svg";

  /**
   * Pure symptom-matching helper (reusable & unit testable).
   * Returns cautiously ranked POSSIBLE matches sorted by matching symptom count.
   */
  function matchDiseases(diseases, options) {
    const opts = options || {};
    const cropId = opts.cropId || "";
    const plantPart = opts.plantPart || "";
    const selectedSymptoms = Array.isArray(opts.symptoms) ? opts.symptoms : [];

    if (!Array.isArray(diseases) || !cropId) return [];

    return diseases
      .filter(function (rec) {
        if (rec.cropId !== cropId) return false;
        if (plantPart && Array.isArray(rec.affectedPlantParts)) {
          return rec.affectedPlantParts.includes(plantPart);
        }
        return true;
      })
      .map(function (rec) {
        const tags = Array.isArray(rec.symptomTags) ? rec.symptomTags : [];
        const matched = selectedSymptoms.filter(function (s) { return tags.includes(s); });
        const unmatched = tags.filter(function (s) { return !selectedSymptoms.includes(s); });
        const partMatched = !plantPart || (Array.isArray(rec.affectedPlantParts) && rec.affectedPlantParts.includes(plantPart));
        return {
          record: rec,
          matchedSymptoms: matched,
          unmatchedSymptoms: unmatched,
          matchCount: matched.length,
          totalSymptoms: tags.length,
          partMatched: partMatched
        };
      })
      .filter(function (item) {
        // If user checked symptoms, show only records sharing at least 1 symptom.
        if (selectedSymptoms.length > 0) return item.matchCount > 0;
        return item.partMatched;
      })
      .sort(function (a, b) {
        if (b.matchCount !== a.matchCount) return b.matchCount - a.matchCount;
        return a.unmatchedSymptoms.length - b.unmatchedSymptoms.length;
      });
  }

  /**
   * Collect unique symptom tags available for a given crop & optional plant part.
   */
  function getAvailableSymptoms(diseases, cropId, plantPart) {
    const set = new Set();
    if (!Array.isArray(diseases) || !cropId) return [];
    diseases.forEach(function (rec) {
      if (rec.cropId !== cropId) return;
      if (plantPart && Array.isArray(rec.affectedPlantParts) && !rec.affectedPlantParts.includes(plantPart)) return;
      (rec.symptomTags || []).forEach(function (t) { set.add(t); });
    });
    return Array.from(set);
  }

  // Only bind DOM logic inside browser environments
  if (typeof document !== "undefined") {
    const S = function () { return window.ShetiSutra; };

    function typeLabel(type, lang) {
      return S().t("ch_type_" + type, lang);
    }

    function partLabel(part, lang) {
      return S().t("ch_part_" + part, lang);
    }

    function symptomLabel(tag, lang) {
      return S().t("ch_sym_" + tag, lang);
    }

    function showLoadError(container) {
      const lang = S().getCurrentLang();
      container.innerHTML =
        '<div class="empty-state"><p><strong>' +
        S().escapeHtml(S().t("ch_load_error", lang)) +
        "</strong></p></div>";
    }

    async function loadData() {
      const results = await Promise.all([
        S().loadJSON("data/diseases.json"),
        S().loadJSON("data/crops.json").catch(function () { return []; })
      ]);
      return {
        diseases: Array.isArray(results[0]) ? results[0] : [],
        crops: Array.isArray(results[1]) ? results[1] : []
      };
    }

    /* -------------------------------------------------------
       1. Crop Health Hub (crop-health.html)
       ------------------------------------------------------- */
    async function initHub() {
      const statsEl = document.getElementById("chHubStats");
      if (!statsEl) return;

      let diseases = [];
      let loadFailed = false;

      function render() {
        if (loadFailed) return;
        const lang = S().getCurrentLang();
        const uniqueCrops = new Set(diseases.map(function (r) { return r.cropId; })).size;
        const fungalCount = diseases.filter(function (r) { return r.type === "fungal"; }).length;
        const pestCount = diseases.filter(function (r) { return r.type === "insect_pest"; }).length;

        statsEl.innerHTML =
          '<div class="highlight-stat"><strong>' + diseases.length + "</strong><span>" + S().escapeHtml(S().t("ch_stat_records", lang)) + "</span></div>" +
          '<div class="highlight-stat"><strong>' + uniqueCrops + "</strong><span>" + S().escapeHtml(S().t("ch_stat_crops", lang)) + "</span></div>" +
          '<div class="highlight-stat"><strong>' + fungalCount + "</strong><span>" + S().escapeHtml(S().t("ch_type_fungal", lang)) + "</span></div>" +
          '<div class="highlight-stat"><strong>' + pestCount + "</strong><span>" + S().escapeHtml(S().t("ch_type_insect_pest", lang)) + "</span></div>";
      }

      document.addEventListener("shetisutra:langchange", render);

      try {
        const d = await loadData();
        diseases = d.diseases;
        render();
      } catch (err) {
        loadFailed = true;
      }
    }

    /* -------------------------------------------------------
       2. Disease Guide Page (disease-guide.html)
       ------------------------------------------------------- */
    async function initGuide() {
      const grid = document.getElementById("diseaseGuideGrid");
      if (!grid) return;

      const searchInput = document.getElementById("diseaseSearch");
      const cropSel = document.getElementById("diseaseCropFilter");
      const typeSel = document.getElementById("diseaseTypeFilter");
      const clearBtn = document.getElementById("diseaseClearBtn");
      const countEl = document.getElementById("diseaseResultCount");

      let diseases = [];
      let crops = [];

      function populateFilters() {
        const lang = S().getCurrentLang();
        const prevCrop = cropSel.value;
        cropSel.innerHTML =
          '<option value="all">' + S().escapeHtml(S().t("ch_filter_all_crops", lang)) + "</option>" +
          crops
            .map(function (c) {
              return '<option value="' + S().escapeHtml(c.id) + '">' + S().escapeHtml(S().pickLang(c.name, lang)) + "</option>";
            })
            .join("");
        if (prevCrop) cropSel.value = prevCrop;

        const prevType = typeSel.value || "all";
        const types = ["fungal", "bacterial", "viral", "insect_pest"];
        typeSel.innerHTML =
          '<option value="all">' + S().escapeHtml(S().t("ch_filter_all_types", lang)) + "</option>" +
          types
            .map(function (t) {
              return '<option value="' + t + '">' + S().escapeHtml(typeLabel(t, lang)) + "</option>";
            })
            .join("");
        typeSel.value = prevType;
      }

      function renderCards() {
        const lang = S().getCurrentLang();
        const query = (searchInput.value || "").trim().toLowerCase();
        const cropFilter = cropSel.value || "all";
        const typeFilter = typeSel.value || "all";

        const filtered = diseases.filter(function (rec) {
          if (cropFilter !== "all" && rec.cropId !== cropFilter) return false;
          if (typeFilter !== "all" && rec.type !== typeFilter) return false;
          if (!query) return true;

          const haystack = [
            rec.name.mr, rec.name.en, rec.name.hi,
            rec.cropName.mr, rec.cropName.en, rec.cropName.hi,
            rec.scientificName,
            rec.summary.mr, rec.summary.en, rec.summary.hi,
            (rec.symptoms.mr || []).join(" "),
            (rec.symptoms.en || []).join(" "),
            (rec.symptoms.hi || []).join(" ")
          ].join(" ").toLowerCase();
          return haystack.indexOf(query) !== -1;
        });

        if (countEl) {
          countEl.textContent = S().t("ch_showing_count", lang).replace("{n}", filtered.length);
        }

        if (filtered.length === 0) {
          grid.innerHTML =
            '<div class="empty-state"><p>' +
            S().escapeHtml(S().t("ch_empty_guide", lang)) +
            '</p><button type="button" class="btn btn-outline btn-sm" id="guideEmptyReset">' +
            S().escapeHtml(S().t("ch_btn_clear_filters", lang)) +
            "</button></div>";
          const resetBtn = document.getElementById("guideEmptyReset");
          if (resetBtn) resetBtn.addEventListener("click", clearFilters);
          return;
        }

        grid.innerHTML = filtered
          .map(function (rec) {
            const parts = (rec.affectedPlantParts || [])
              .map(function (p) {
                return '<span class="part-chip">' + S().escapeHtml(partLabel(p, lang)) + "</span>";
              })
              .join("");
            return (
              '<article class="disease-card ' + S().escapeHtml(rec.type) + '">' +
              '<div class="disease-card-meta">' +
              '<span class="badge">' + S().escapeHtml(S().pickLang(rec.cropName, lang)) + "</span>" +
              '<span class="type-badge ' + S().escapeHtml(rec.type) + '">' + S().escapeHtml(typeLabel(rec.type, lang)) + "</span>" +
              "</div>" +
              '<h2 class="disease-card-title">' + S().escapeHtml(S().pickLang(rec.name, lang)) + "</h2>" +
              (rec.scientificName ? '<p class="scientific-name">' + S().escapeHtml(rec.scientificName) + "</p>" : "") +
              '<p class="disease-card-text">' + S().escapeHtml(S().pickLang(rec.summary, lang)) + "</p>" +
              '<div class="disease-card-parts">' + parts + "</div>" +
              '<div class="card-footer">' +
              '<a class="btn btn-primary btn-sm" href="disease-details.html?id=' + encodeURIComponent(rec.id) + '">' +
              S().escapeHtml(S().t("btn_view_details", lang)) +
              "</a></div></article>"
            );
          })
          .join("");
      }

      function clearFilters() {
        searchInput.value = "";
        cropSel.value = "all";
        typeSel.value = "all";
        renderCards();
        searchInput.focus();
      }

      let loadFailed = false;

      document.addEventListener("shetisutra:langchange", function () {
        if (loadFailed) {
          showLoadError(grid);
          return;
        }
        populateFilters();
        renderCards();
      });

      try {
        const d = await loadData();
        diseases = d.diseases;
        crops = d.crops;
        populateFilters();

        // Pre-select crop if passed via URL ?crop=onion
        const params = new URLSearchParams(window.location.search);
        const qCrop = params.get("crop");
        if (qCrop && crops.some(function (c) { return c.id === qCrop; })) {
          cropSel.value = qCrop;
        }
        renderCards();
      } catch (err) {
        loadFailed = true;
        showLoadError(grid);
        return;
      }

      searchInput.addEventListener("input", renderCards);
      cropSel.addEventListener("change", renderCards);
      typeSel.addEventListener("change", renderCards);
      if (clearBtn) clearBtn.addEventListener("click", clearFilters);
    }

    /* -------------------------------------------------------
       3. Disease Details Page (disease-details.html?id=...)
       ------------------------------------------------------- */
    async function initDetails() {
      const rootEl = document.getElementById("diseaseDetailsRoot");
      if (!rootEl) return;

      const params = new URLSearchParams(window.location.search);
      const id = params.get("id");
      let diseases = [];
      let loadFailed = false;
      let rec = null;

      let loaded = false;

      document.addEventListener("shetisutra:langchange", function () {
        if (loadFailed) {
          showLoadError(rootEl);
          return;
        }
        if (loaded) render();
      });

      try {
        const d = await loadData();
        diseases = d.diseases;
        rec = diseases.find(function (item) { return item.id === id; });
        loaded = true;
      } catch (err) {
        loadFailed = true;
        showLoadError(rootEl);
        return;
      }

      function render() {
        const lang = S().getCurrentLang();
        if (!rec) {
          rootEl.innerHTML =
            '<div class="empty-state">' +
            '<h2 class="section-title">' + S().escapeHtml(S().t("ch_not_found_t", lang)) + "</h2>" +
            "<p>" + S().escapeHtml(S().t("ch_not_found_d", lang)) + "</p>" +
            '<a href="disease-guide.html" class="btn btn-primary btn-sm">' +
            S().escapeHtml(S().t("ch_nav_guide", lang)) +
            "</a></div>";
          return;
        }

        const symptomsHtml = (rec.symptoms[lang] || rec.symptoms.mr || [])
          .map(function (s) { return "<li>" + S().escapeHtml(s) + "</li>"; })
          .join("");
        const partsHtml = (rec.affectedPlantParts || [])
          .map(function (p) { return '<span class="part-chip">' + S().escapeHtml(partLabel(p, lang)) + "</span>"; })
          .join("");

        rootEl.innerHTML =
          '<article class="detail-hero-card">' +
          '<img src="' + PLACEHOLDER_IMG + '" alt="' + S().escapeHtml(S().t("ch_placeholder_alt", lang)) + '" class="detail-placeholder-img">' +
          "<div>" +
          '<div class="disease-card-meta mb-2">' +
          '<span class="badge">' + S().escapeHtml(S().pickLang(rec.cropName, lang)) + "</span>" +
          '<span class="type-badge ' + S().escapeHtml(rec.type) + '">' + S().escapeHtml(typeLabel(rec.type, lang)) + "</span>" +
          "</div>" +
          '<h2 class="section-title">' + S().escapeHtml(S().pickLang(rec.name, lang)) + "</h2>" +
          (rec.scientificName ? '<p class="scientific-name mb-1">' + S().escapeHtml(S().t("ch_lbl_scientific", lang)) + ": " + S().escapeHtml(rec.scientificName) + "</p>" : "") +
          '<p class="section-subtitle">' + S().escapeHtml(S().pickLang(rec.summary, lang)) + "</p>" +
          '<div class="mt-2"><strong style="font-size:0.86rem;color:#183E24;">' + S().escapeHtml(S().t("ch_lbl_affected_parts", lang)) + ":</strong> " +
          '<div class="disease-card-parts mt-1">' + partsHtml + "</div></div>" +
          "</div></article>" +

          '<div class="advisory-banner"><strong>' + S().escapeHtml(S().t("ch_diff_warning_t", lang)) + "</strong> " +
          S().escapeHtml(S().t("ch_diff_warning_d", lang)) + "</div>" +

          '<div class="detail-section-grid">' +
          '<section class="detail-panel"><h2>' + S().escapeHtml(S().t("ch_sec_symptoms", lang)) + "</h2><ul>" + symptomsHtml + "</ul></section>" +
          '<section class="detail-panel"><h2>' + S().escapeHtml(S().t("ch_sec_conditions", lang)) + "</h2><p>" + S().escapeHtml(S().pickLang(rec.favourableConditions, lang)) + "</p>" +
          '<h2 class="mt-3">' + S().escapeHtml(S().t("ch_sec_severity", lang)) + "</h2><p>" + S().escapeHtml(S().pickLang(rec.severityInformation, lang)) + "</p></section>" +

          '<section class="detail-panel"><span class="detail-stage-label">' + S().escapeHtml(S().t("ch_stage_prevention", lang)) + "</span>" +
          "<h2>" + S().escapeHtml(S().t("ch_sec_prevention", lang)) + "</h2><p>" + S().escapeHtml(S().pickLang(rec.preventionMethods, lang)) + "</p></section>" +
          '<section class="detail-panel"><span class="detail-stage-label">' + S().escapeHtml(S().t("ch_stage_early", lang)) + "</span>" +
          "<h2>" + S().escapeHtml(S().t("ch_sec_cultural", lang)) + "</h2><p>" + S().escapeHtml(S().pickLang(rec.culturalManagement, lang)) + "</p></section>" +
          '<section class="detail-panel"><span class="detail-stage-label">' + S().escapeHtml(S().t("ch_stage_early", lang)) + "</span>" +
          "<h2>" + S().escapeHtml(S().t("ch_sec_mechanical", lang)) + "</h2><p>" + S().escapeHtml(S().pickLang(rec.mechanicalManagement, lang)) + "</p></section>" +
          '<section class="detail-panel"><span class="detail-stage-label">' + S().escapeHtml(S().t("ch_stage_early", lang)) + "</span>" +
          "<h2>" + S().escapeHtml(S().t("ch_sec_biological", lang)) + "</h2><p>" + S().escapeHtml(S().pickLang(rec.biologicalManagement, lang)) + "</p></section>" +

          '<section class="detail-panel full"><span class="detail-stage-label severe">' + S().escapeHtml(S().t("ch_stage_ipm", lang)) + "</span>" +
          "<h2>" + S().escapeHtml(S().t("ch_sec_ipm", lang)) + "</h2><p>" + S().escapeHtml(S().pickLang(rec.integratedManagement, lang)) + "</p></section>" +

          '<section class="detail-panel safety-panel full"><span class="detail-stage-label expert">' + S().escapeHtml(S().t("ch_stage_expert", lang)) + "</span>" +
          "<h2>" + S().escapeHtml(S().t("ch_sec_chemical_ref", lang)) + "</h2>" +
          "<p><strong>" + S().escapeHtml(S().pickLang(rec.chemicalManagementReference, lang)) + "</strong></p>" +
          '<p class="mt-2">' + S().escapeHtml(S().t("ch_safety_short", lang)) + "</p></section>" +
          "</div>" +

          '<div class="detail-source-bar">' +
          "<div><strong>" + S().escapeHtml(S().t("label_source", lang)) + ":</strong> " + S().escapeHtml(rec.sourceName) +
          " • <strong>" + S().escapeHtml(S().t("ch_lbl_reviewed", lang)) + ":</strong> " + S().escapeHtml(rec.reviewedDate) + "</div>" +
          '<div class="form-actions" style="margin:0;">' +
          '<a class="btn btn-outline btn-sm" href="disease-guide.html">' + S().escapeHtml(S().t("ch_btn_back_guide", lang)) + "</a>" +
          '<a class="btn btn-primary btn-sm" href="' + S().escapeHtml(rec.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' +
          S().escapeHtml(S().t("btn_verify_source", lang)) + " ↗</a></div></div>";
      }

      render();
    }

    /* -------------------------------------------------------
       4. Field Observation Guide (field-observation.html)
       ------------------------------------------------------- */
    async function initObservation() {
      const form = document.getElementById("observationForm");
      if (!form) return;

      const cropSel = document.getElementById("obsCrop");
      const partSel = document.getElementById("obsPart");
      const spreadSel = document.getElementById("obsSpread");
      const severitySel = document.getElementById("obsSeverity");
      const symptomsWrap = document.getElementById("obsSymptomsWrap");
      const resultsEl = document.getElementById("obsResults");
      const resetBtn = document.getElementById("obsResetBtn");

      let diseases = [];
      let crops = [];
      let selectedSymptoms = [];

      const ALL_PARTS = ["leaves", "stem", "roots", "flowers", "fruits", "seeds", "whole_plant"];

      function populateControls() {
        const lang = S().getCurrentLang();
        const prevCrop = cropSel.value;
        cropSel.innerHTML =
          '<option value="">' + S().escapeHtml(S().t("ft_select_crop", lang)) + "</option>" +
          crops
            .map(function (c) {
              return '<option value="' + S().escapeHtml(c.id) + '">' + S().escapeHtml(S().pickLang(c.name, lang)) + "</option>";
            })
            .join("");
        if (prevCrop) cropSel.value = prevCrop;

        const prevPart = partSel.value || "";
        partSel.innerHTML =
          '<option value="">' + S().escapeHtml(S().t("ch_obs_all_parts", lang)) + "</option>" +
          ALL_PARTS.map(function (p) {
            return '<option value="' + p + '">' + S().escapeHtml(partLabel(p, lang)) + "</option>";
          }).join("");
        partSel.value = prevPart;

        const prevSpread = spreadSel.value || "unknown";
        spreadSel.innerHTML =
          '<option value="unknown">' + S().escapeHtml(S().t("ch_spread_unknown", lang)) + "</option>" +
          '<option value="yes">' + S().escapeHtml(S().t("ch_spread_yes", lang)) + "</option>" +
          '<option value="no">' + S().escapeHtml(S().t("ch_spread_no", lang)) + "</option>";
        spreadSel.value = prevSpread;

        const prevSev = severitySel.value || "unknown";
        severitySel.innerHTML =
          '<option value="unknown">' + S().escapeHtml(S().t("ch_sev_unknown", lang)) + "</option>" +
          '<option value="low">' + S().escapeHtml(S().t("ch_sev_low", lang)) + "</option>" +
          '<option value="moderate">' + S().escapeHtml(S().t("ch_sev_moderate", lang)) + "</option>" +
          '<option value="high">' + S().escapeHtml(S().t("ch_sev_high", lang)) + "</option>";
        severitySel.value = prevSev;
      }

      function renderSymptomChoices() {
        const lang = S().getCurrentLang();
        const cropId = cropSel.value;
        const part = partSel.value;

        if (!cropId) {
          symptomsWrap.innerHTML =
            '<p class="form-help">' + S().escapeHtml(S().t("ch_obs_pick_crop_first", lang)) + "</p>";
          return;
        }

        const tags = getAvailableSymptoms(diseases, cropId, part);
        // Drop previously selected symptoms that no longer apply to this crop/part
        selectedSymptoms = selectedSymptoms.filter(function (s) { return tags.includes(s); });

        if (tags.length === 0) {
          symptomsWrap.innerHTML =
            '<p class="form-help">' + S().escapeHtml(S().t("ch_obs_no_sym_for_part", lang)) + "</p>";
          return;
        }

        symptomsWrap.innerHTML =
          '<div class="symptom-grid">' +
          tags
            .map(function (tag) {
              const checked = selectedSymptoms.includes(tag);
              return (
                '<label class="symptom-check' + (checked ? " checked" : "") + '">' +
                '<input type="checkbox" value="' + S().escapeHtml(tag) + '"' + (checked ? " checked" : "") + ">" +
                "<span>" + S().escapeHtml(symptomLabel(tag, lang)) + "</span></label>"
              );
            })
            .join("") +
          "</div>";

        symptomsWrap.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
          cb.addEventListener("change", function () {
            const val = cb.value;
            if (cb.checked && !selectedSymptoms.includes(val)) {
              selectedSymptoms.push(val);
            } else if (!cb.checked) {
              selectedSymptoms = selectedSymptoms.filter(function (s) { return s !== val; });
            }
            cb.closest(".symptom-check").classList.toggle("checked", cb.checked);
          });
        });
      }

      function renderMatches() {
        const lang = S().getCurrentLang();
        const cropId = cropSel.value;
        if (!cropId) {
          resultsEl.innerHTML =
            '<div class="empty-state"><p>' + S().escapeHtml(S().t("ch_obs_pick_crop_first", lang)) + "</p></div>";
          return;
        }

        const matches = matchDiseases(diseases, {
          cropId: cropId,
          plantPart: partSel.value,
          symptoms: selectedSymptoms
        });

        const urgentNote =
          spreadSel.value === "yes" || severitySel.value === "high"
            ? '<div class="safety-banner"><strong>' + S().escapeHtml(S().t("ch_obs_urgent_t", lang)) + "</strong> " +
              S().escapeHtml(S().t("ch_obs_urgent_d", lang)) + "</div>"
            : "";

        if (matches.length === 0) {
          resultsEl.innerHTML =
            urgentNote +
            '<div class="empty-state">' +
            "<h3>" + S().escapeHtml(S().t("ch_obs_no_match_t", lang)) + "</h3>" +
            "<p>" + S().escapeHtml(S().t("ch_obs_no_match_d", lang)) + "</p>" +
            '<a href="https://kvk.icar.gov.in/" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">' +
            S().escapeHtml(S().t("ch_btn_find_kvk", lang)) + " ↗</a></div>";
          return;
        }

        resultsEl.innerHTML =
          urgentNote +
          '<div class="advisory-banner"><strong>' + S().escapeHtml(S().t("ch_obs_caution_t", lang)) + "</strong> " +
          S().escapeHtml(S().t("ch_obs_caution_d", lang)) + "</div>" +
          matches
            .map(function (m) {
              const r = m.record;
              const matchedTags = m.matchedSymptoms
                .map(function (t) { return '<span class="tag-match">✓ ' + S().escapeHtml(symptomLabel(t, lang)) + "</span>"; })
                .join("");
              const unknownTags = m.unmatchedSymptoms
                .map(function (t) { return '<span class="tag-unknown">? ' + S().escapeHtml(symptomLabel(t, lang)) + "</span>"; })
                .join("");
              const scoreLabel =
                selectedSymptoms.length > 0
                  ? S().t("ch_obs_match_score", lang).replace("{m}", m.matchCount).replace("{t}", m.totalSymptoms)
                  : S().t("ch_obs_possible_label", lang);

              return (
                '<article class="match-card">' +
                '<div class="match-card-head">' +
                "<div>" +
                '<span class="type-badge ' + S().escapeHtml(r.type) + ' mb-1">' + S().escapeHtml(typeLabel(r.type, lang)) + "</span>" +
                '<h3 class="disease-card-title">' + S().escapeHtml(S().pickLang(r.name, lang)) + "</h3>" +
                '<p class="scientific-name">' + S().escapeHtml(r.scientificName || "") + "</p></div>" +
                '<span class="match-score-pill">' + S().escapeHtml(scoreLabel) + "</span></div>" +
                '<p class="disease-card-text">' + S().escapeHtml(S().pickLang(r.summary, lang)) + "</p>" +
                '<div class="match-list-group">' +
                (matchedTags ? '<div><strong style="font-size:0.84rem;">' + S().escapeHtml(S().t("ch_obs_matched_lbl", lang)) + '</strong><div class="match-tag-row">' + matchedTags + "</div></div>" : "") +
                (unknownTags ? '<div><strong style="font-size:0.84rem;">' + S().escapeHtml(S().t("ch_obs_unknown_lbl", lang)) + '</strong><div class="match-tag-row">' + unknownTags + "</div></div>" : "") +
                "</div>" +
                '<p style="font-size:0.89rem;margin-bottom:12px;"><strong>' + S().escapeHtml(S().t("ch_sec_prevention", lang)) + ":</strong> " +
                S().escapeHtml(S().pickLang(r.preventionMethods, lang)) + "</p>" +
                '<div class="card-footer">' +
                '<a class="btn btn-primary btn-sm" href="disease-details.html?id=' + encodeURIComponent(r.id) + '">' +
                S().escapeHtml(S().t("btn_view_details", lang)) + "</a>" +
                '<span class="form-help">' + S().escapeHtml(S().t("ch_obs_inspect_note", lang)) + "</span>" +
                "</div></article>"
              );
            })
            .join("");
      }

      let loadFailed = false;

      document.addEventListener("shetisutra:langchange", function () {
        if (loadFailed) {
          showLoadError(resultsEl);
          return;
        }
        populateControls();
        renderSymptomChoices();
        if (resultsEl.innerHTML.trim() !== "") renderMatches();
      });

      try {
        const d = await loadData();
        diseases = d.diseases;
        crops = d.crops;
        populateControls();
        renderSymptomChoices();
      } catch (err) {
        loadFailed = true;
        showLoadError(resultsEl);
        return;
      }

      cropSel.addEventListener("change", function () {
        selectedSymptoms = [];
        renderSymptomChoices();
      });
      partSel.addEventListener("change", renderSymptomChoices);

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        renderMatches();
      });

      if (resetBtn) {
        resetBtn.addEventListener("click", function () {
          cropSel.value = "";
          partSel.value = "";
          spreadSel.value = "unknown";
          severitySel.value = "unknown";
          selectedSymptoms = [];
          renderSymptomChoices();
          resultsEl.innerHTML = "";
        });
      }
    }

    document.addEventListener("DOMContentLoaded", function () {
      initHub();
      initGuide();
      initDetails();
      initObservation();
    });
  }

  return {
    matchDiseases: matchDiseases,
    getAvailableSymptoms: getAvailableSymptoms
  };
});
