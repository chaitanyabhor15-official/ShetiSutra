/* =========================================================
   ShetiSutra (शेतीसूत्र) - Stage 5D Interactive UI Logic
   Wires:
     1. Soil Health Analyzer (shetisutra_soil_records)
     2. Smart Water Requirement Calculator
     3. Crop Yield & Profit Estimator (shetisutra_yield_records)
   Full Marathi, English & Hindi dynamic translation support.
   ========================================================= */

(function () {
  "use strict";

  const SOIL_KEY = "shetisutra_soil_records";
  const YIELD_KEY = "shetisutra_yield_records";

  const S = function () { return window.ShetiSutra; };
  const Core = function () { return window.ShetiSutraSWCore; };
  const esc = function (v) { return S().escapeHtml(v); };

  function safeRead(key, fb) {
    try {
      const r = localStorage.getItem(key);
      return r ? JSON.parse(r) : fb;
    } catch (e) { return fb; }
  }
  function safeWrite(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function fmtNum(n, lang) {
    const num = Number(n);
    if (!Number.isFinite(num)) return "—";
    const loc = lang === "mr" ? "mr-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    try { return new Intl.NumberFormat(loc, { maximumFractionDigits: 2 }).format(num); } catch (e) { return String(num); }
  }
  function fmtINR(n, lang) {
    const num = Number(n);
    if (!Number.isFinite(num)) return "—";
    const loc = lang === "mr" ? "mr-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    try { return new Intl.NumberFormat(loc, { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(num); } catch (e) { return "₹" + Math.round(num); }
  }
  function genId(prefix) {
    return prefix + "-" + Date.now().toString(36).toUpperCase().slice(-5);
  }
  function getCropName(cropId, crops, lang) {
    const found = crops.find(function (c) { return c.id === cropId; });
    return found ? S().pickLang(found.name, lang) : cropId;
  }

  document.addEventListener("DOMContentLoaded", async function () {
    const soilForm = document.getElementById("swSoilForm");
    if (!soilForm) return;

    let crops = [];
    let refData = null;

    function populateDropdowns(lang) {
      const soilTypeIds = ["black", "red", "alluvial", "sandy", "clayey", "loamy"];
      const soilOpts = soilTypeIds.map(function (id) {
        return '<option value="' + id + '">' + esc(S().t("sw_soil_" + id, lang)) + '</option>';
      }).join("");
      ["swSoilType", "swWaterSoil"].forEach(function (elId) {
        const el = document.getElementById(elId);
        if (!el) return;
        const cur = el.value || "black";
        el.innerHTML = soilOpts;
        el.value = cur;
      });

      const cropOpts = crops.map(function (c) {
        return '<option value="' + esc(c.id) + '">' + esc(S().pickLang(c.name, lang)) + '</option>';
      }).join("");
      ["swWaterCrop", "swYieldCrop"].forEach(function (elId) {
        const el = document.getElementById(elId);
        if (!el) return;
        const cur = el.value || (crops[0] ? crops[0].id : "onion");
        el.innerHTML = cropOpts;
        el.value = cur;
      });

      ["swWaterUnit", "swYieldUnit"].forEach(function (elId) {
        const el = document.getElementById(elId);
        if (!el) return;
        const cur = el.value || "acre";
        el.innerHTML =
          '<option value="acre">' + esc(S().t("ft_unit_acre", lang)) + '</option>' +
          '<option value="hectare">' + esc(S().t("ft_unit_hectare", lang)) + '</option>';
        el.value = cur;
      });

      const methodEl = document.getElementById("swWaterMethod");
      if (methodEl) {
        const cur = methodEl.value || "drip";
        methodEl.innerHTML =
          '<option value="drip">' + esc(S().t("sw_irr_drip", lang)) + '</option>' +
          '<option value="sprinkler">' + esc(S().t("sw_irr_sprinkler", lang)) + '</option>' +
          '<option value="flood">' + esc(S().t("sw_irr_flood", lang)) + '</option>';
        methodEl.value = cur;
      }

      const stageEl = document.getElementById("swWaterStage");
      if (stageEl) {
        const cur = stageEl.value || "mid";
        stageEl.innerHTML =
          '<option value="initial">' + esc(S().t("sw_stage_initial", lang)) + '</option>' +
          '<option value="mid">' + esc(S().t("sw_stage_mid", lang)) + '</option>' +
          '<option value="late">' + esc(S().t("sw_stage_late", lang)) + '</option>';
        stageEl.value = cur;
      }
    }

    /* ---------------- 1. SOIL HEALTH ANALYZER ---------------- */
    function readSoilInputs() {
      return {
        soilType: document.getElementById("swSoilType").value || "black",
        testDate: document.getElementById("swSoilDate").value || "",
        ph: document.getElementById("swSoilPH").value,
        oc: document.getElementById("swSoilOC").value,
        ec: document.getElementById("swSoilEC").value,
        n: document.getElementById("swSoilN").value,
        p: document.getElementById("swSoilP").value,
        k: document.getElementById("swSoilK").value
      };
    }

    function renderSoilResult(lang) {
      const box = document.getElementById("swSoilResult");
      if (!box) return;
      const inp = readSoilInputs();
      const analysis = Core().analyzeSoil(inp, refData ? refData.soilThresholds : null);

      if (!analysis.ok) {
        box.innerHTML = '<div class="form-alert error">' + esc(S().t("sw_err_soil_invalid", lang)) + '</div>';
        return;
      }

      const statusMeta = function (st) {
        if (st === "untested") return { cls: "sw-status-na", icon: "○" };
        if (st === "optimal" || st === "normal" || st === "medium" || st === "high") return { cls: "sw-status-ok", icon: "✓" };
        if (st === "alkaline" || st === "saline") return { cls: "sw-status-bad", icon: "⚠" };
        return { cls: "sw-status-warn", icon: "!" };
      };

      const overallCls = analysis.testedCount === 0 ? "notice-info" : analysis.attentionCount === 0 ? "notice-info" : "";
      const cardsHtml = analysis.results.map(function (r) {
        const sm = statusMeta(r.status);
        const barCls = r.status === "untested" ? "na" : (sm.cls === "sw-status-bad" ? "bad" : sm.cls === "sw-status-warn" ? "warn" : "");
        const valText = r.value === null ? S().t("sw_not_tested", lang) : fmtNum(r.value, lang) + " " + r.unit;
        return (
          '<article class="sw-param-card">' +
            '<div class="sw-param-head">' +
              '<span class="sw-param-name">' + esc(S().t("sw_param_" + r.key, lang)) + '</span>' +
              '<span class="sw-status-pill ' + sm.cls + '">' + sm.icon + ' ' + esc(S().t("sw_st_" + r.status, lang)) + '</span>' +
            '</div>' +
            '<div class="sw-param-val">' + esc(valText) + '</div>' +
            '<div class="sw-meter-track"><div class="sw-meter-fill ' + barCls + '" style="width:' + r.barPct + '%;"></div></div>' +
            '<p class="sw-param-guide">' + esc(S().t(r.guidanceKey, lang)) + '</p>' +
          '</article>'
        );
      }).join("");

      box.innerHTML =
        '<div class="notice-banner ' + overallCls + '" style="margin-bottom:12px;">' +
          '<strong>' + esc(S().t("sw_soil_summary_lbl", lang)) + '</strong> ' +
          esc(S().t(analysis.overallKey, lang)) +
          (inp.testDate ? ' (' + esc(inp.testDate) + ')' : '') +
        '</div>' +
        '<div class="sw-soil-grid">' + cardsHtml + '</div>' +
        '<div class="sw-formula-box">' +
          '<strong>' + esc(S().t("sw_measured_vs_est_t", lang)) + '</strong> ' +
          esc(S().t("sw_measured_vs_est_d", lang)) +
          ' <a href="https://soilhealth.dac.gov.in/" target="_blank" rel="noopener noreferrer">soilhealth.dac.gov.in ↗</a>' +
        '</div>';
    }

    function renderSoilRecords(lang) {
      const listEl = document.getElementById("swSoilSavedList");
      if (!listEl) return;
      const list = safeRead(SOIL_KEY, []);
      if (!Array.isArray(list) || !list.length) {
        listEl.innerHTML = '<p class="form-help">' + esc(S().t("sw_no_saved_soil", lang)) + '</p>';
        return;
      }
      listEl.innerHTML = list.map(function (rec) {
        const info = [
          S().t("sw_soil_" + rec.soilType, lang),
          rec.ph !== "" ? "pH " + rec.ph : "",
          rec.oc !== "" ? "OC " + rec.oc + "%" : "",
          rec.n !== "" ? "N " + rec.n : "",
          rec.testDate || ""
        ].filter(Boolean).join(" • ");
        return (
          '<div class="sw-saved-item">' +
            '<span><strong>' + esc(rec.id) + '</strong> — ' + esc(info) + '</span>' +
            '<button type="button" class="btn btn-danger-outline btn-sm" data-sw-del-soil="' + esc(rec.id) + '">' + esc(S().t("ft_btn_delete", lang)) + '</button>' +
          '</div>'
        );
      }).join("");
    }

    /* ---------------- 2. WATER REQUIREMENT CALCULATOR ---------------- */
    function renderWaterResult(lang) {
      const box = document.getElementById("swWaterResult");
      if (!box || !refData) return;
      const inp = {
        cropId: document.getElementById("swWaterCrop").value,
        area: document.getElementById("swWaterArea").value,
        areaUnit: document.getElementById("swWaterUnit").value,
        soilType: document.getElementById("swWaterSoil").value,
        method: document.getElementById("swWaterMethod").value,
        stage: document.getElementById("swWaterStage").value,
        rainfallMm: document.getElementById("swWaterRain").value
      };
      const res = Core().calculateWater(inp, refData);
      if (!res.ok) {
        box.innerHTML = '<div class="form-alert error">' + esc(S().t(res.errorKey, lang)) + '</div>';
        return;
      }

      const maxComp = Math.max(1, res.comparison.flood, res.comparison.sprinkler, res.comparison.drip);
      const effPct = Math.round(res.efficiency * 100);

      box.innerHTML =
        '<div class="sw-water-hero-kpi">' +
          '<div class="sw-water-stat"><span>' + esc(S().t("sw_water_daily", lang)) + '</span><strong>' + fmtNum(res.dailyLitres, lang) + ' L</strong></div>' +
          '<div class="sw-water-stat"><span>' + esc(S().t("sw_water_weekly", lang)) + '</span><strong>' + fmtNum(res.weeklyLitres, lang) + ' L</strong></div>' +
        '</div>' +
        '<div class="mb-2"><span class="badge">' + esc(S().t("sw_water_eff_lbl", lang)) + ': ' + effPct + '%</span> ' +
        (res.savedVsFloodPct > 0 ? '<span class="badge badge-gold">' + esc(S().t("sw_water_saved", lang).replace("{n}", String(res.savedVsFloodPct))) + '</span>' : '') + '</div>' +
        '<h3 style="font-size:0.93rem;font-weight:800;color:var(--color-forest-deep);margin:12px 0 6px;">' + esc(S().t("sw_water_compare_t", lang)) + '</h3>' +
        '<div class="sw-bar-chart">' +
          '<div class="sw-bar-row"><span class="sw-bar-label">' + esc(S().t("sw_irr_drip_short", lang)) + '</span><div class="sw-bar-track"><div class="sw-bar-fill drip" style="width:' + Math.round((res.comparison.drip / maxComp) * 100) + '%;"></div></div><span class="sw-bar-val">' + fmtNum(res.comparison.drip, lang) + ' L</span></div>' +
          '<div class="sw-bar-row"><span class="sw-bar-label">' + esc(S().t("sw_irr_sprinkler_short", lang)) + '</span><div class="sw-bar-track"><div class="sw-bar-fill sprinkler" style="width:' + Math.round((res.comparison.sprinkler / maxComp) * 100) + '%;"></div></div><span class="sw-bar-val">' + fmtNum(res.comparison.sprinkler, lang) + ' L</span></div>' +
          '<div class="sw-bar-row"><span class="sw-bar-label">' + esc(S().t("sw_irr_flood_short", lang)) + '</span><div class="sw-bar-track"><div class="sw-bar-fill flood" style="width:' + Math.round((res.comparison.flood / maxComp) * 100) + '%;"></div></div><span class="sw-bar-val">' + fmtNum(res.comparison.flood, lang) + ' L</span></div>' +
        '</div>' +
        '<div class="sw-formula-box">' +
          '<strong>' + esc(S().t("sw_formula_lbl", lang)) + '</strong> ' +
          esc(res.baseRefMm + ' mm × ' + res.soilFactor + ' − ' + res.rainfallMm + ' mm = ' + res.netMmDay + ' mm/day ÷ ' + res.efficiency + ' = ' + res.grossMmDay + ' mm/day × ' + fmtNum(res.areaSqM, lang) + ' m²') +
          '<br><em>' + esc(S().t("sw_water_disclaimer", lang)) + '</em>' +
        '</div>';
    }

    /* ---------------- 3. YIELD & PROFIT ESTIMATOR ---------------- */
    function readYieldInputs() {
      return {
        cropId: document.getElementById("swYieldCrop").value,
        area: document.getElementById("swYieldArea").value,
        areaUnit: document.getElementById("swYieldUnit").value,
        yieldPerUnit: document.getElementById("swYieldPerUnit").value,
        pricePerQuintal: document.getElementById("swYieldPrice").value,
        expenses: {
          seeds: document.getElementById("swExpSeeds").value,
          fertilizers: document.getElementById("swExpFert").value,
          pesticides: document.getElementById("swExpPest").value,
          irrigation: document.getElementById("swExpIrr").value,
          labour: document.getElementById("swExpLabour").value,
          transport: document.getElementById("swExpTrans").value,
          other: document.getElementById("swExpOther").value
        }
      };
    }

    function renderYieldResult(lang) {
      const box = document.getElementById("swYieldResult");
      if (!box) return;
      const inp = readYieldInputs();
      const res = Core().calculateYield(inp);
      if (!res.ok) {
        box.innerHTML = '<div class="form-alert error">' + esc(S().t(res.errorKey, lang)) + '</div>';
        return;
      }

      const profitCls = res.netProfit >= 0 ? "profit" : "loss";
      const maxBar = Math.max(1, res.grossRevenue, res.totalExpenses, Math.abs(res.netProfit));
      const beText = res.breakEvenPrice === null ? S().t("ft_not_available_zero_prod", lang) : fmtINR(res.breakEvenPrice, lang) + " / " + S().t("ft_unit_quintal", lang);

      box.innerHTML =
        '<div class="sw-yield-kpis">' +
          '<div class="sw-yield-tile"><span>' + esc(S().t("sw_res_prod", lang)) + '</span><strong>' + fmtNum(res.totalProduction, lang) + ' ' + esc(S().t("ft_unit_quintal", lang)) + '</strong></div>' +
          '<div class="sw-yield-tile rev"><span>' + esc(S().t("sw_res_rev", lang)) + '</span><strong>' + fmtINR(res.grossRevenue, lang) + '</strong></div>' +
          '<div class="sw-yield-tile exp"><span>' + esc(S().t("sw_res_exp", lang)) + '</span><strong>' + fmtINR(res.totalExpenses, lang) + '</strong></div>' +
          '<div class="sw-yield-tile ' + profitCls + '"><span>' + esc(S().t("sw_res_net", lang)) + '</span><strong>' + fmtINR(res.netProfit, lang) + '</strong></div>' +
          '<div class="sw-yield-tile"><span>' + esc(S().t("sw_res_breakeven", lang)) + '</span><strong>' + esc(beText) + '</strong></div>' +
          '<div class="sw-yield-tile"><span>' + esc(S().t("sw_res_per_area", lang)) + '</span><strong>' + fmtINR(res.profitPerUnitArea, lang) + '</strong></div>' +
        '</div>' +
        '<div class="sw-bar-chart">' +
          '<div class="sw-bar-row"><span class="sw-bar-label">' + esc(S().t("sw_res_rev", lang)) + '</span><div class="sw-bar-track"><div class="sw-bar-fill rev" style="width:' + Math.round((res.grossRevenue / maxBar) * 100) + '%;"></div></div><span class="sw-bar-val">' + fmtINR(res.grossRevenue, lang) + '</span></div>' +
          '<div class="sw-bar-row"><span class="sw-bar-label">' + esc(S().t("sw_res_exp", lang)) + '</span><div class="sw-bar-track"><div class="sw-bar-fill exp" style="width:' + Math.round((res.totalExpenses / maxBar) * 100) + '%;"></div></div><span class="sw-bar-val">' + fmtINR(res.totalExpenses, lang) + '</span></div>' +
          '<div class="sw-bar-row"><span class="sw-bar-label">' + esc(S().t("sw_res_net", lang)) + '</span><div class="sw-bar-track"><div class="sw-bar-fill ' + (res.netProfit >= 0 ? "rev" : "loss") + '" style="width:' + Math.round((Math.abs(res.netProfit) / maxBar) * 100) + '%;"></div></div><span class="sw-bar-val">' + fmtINR(res.netProfit, lang) + '</span></div>' +
        '</div>' +
        '<div class="sw-formula-box"><em>' + esc(S().t("sw_yield_disclaimer", lang)) + '</em></div>';
    }

    function renderYieldRecords(lang) {
      const listEl = document.getElementById("swYieldSavedList");
      if (!listEl) return;
      const list = safeRead(YIELD_KEY, []);
      if (!Array.isArray(list) || !list.length) {
        listEl.innerHTML = '<p class="form-help">' + esc(S().t("sw_no_saved_yield", lang)) + '</p>';
        return;
      }
      listEl.innerHTML = list.map(function (rec) {
        return (
          '<div class="sw-saved-item">' +
            '<span><strong>' + esc(getCropName(rec.cropId, crops, lang)) + '</strong> (' + rec.area + ' ' + esc(S().t("ft_unit_" + rec.areaUnit, lang)) + ') • ' + fmtNum(rec.totalProduction, lang) + ' q • <strong>' + fmtINR(rec.netProfit, lang) + '</strong></span>' +
            '<button type="button" class="btn btn-danger-outline btn-sm" data-sw-del-yield="' + esc(rec.id) + '">' + esc(S().t("ft_btn_delete", lang)) + '</button>' +
          '</div>'
        );
      }).join("");
    }

    function renderAll() {
      const lang = S().getCurrentLang();
      populateDropdowns(lang);
      renderSoilResult(lang);
      renderSoilRecords(lang);
      renderWaterResult(lang);
      renderYieldResult(lang);
      renderYieldRecords(lang);
    }

    // Bind live events
    soilForm.addEventListener("input", function () { renderSoilResult(S().getCurrentLang()); });
    soilForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const lang = S().getCurrentLang();
      const inp = readSoilInputs();
      const res = Core().analyzeSoil(inp, refData ? refData.soilThresholds : null);
      if (!res.ok || res.testedCount === 0) {
        renderSoilResult(lang);
        return;
      }
      const list = safeRead(SOIL_KEY, []);
      list.unshift(Object.assign({ id: genId("SOIL") }, inp));
      safeWrite(SOIL_KEY, list);
      renderSoilRecords(lang);
    });

    const soilSavedEl = document.getElementById("swSoilSavedList");
    if (soilSavedEl) {
      soilSavedEl.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-sw-del-soil]");
        if (!btn) return;
        const id = btn.getAttribute("data-sw-del-soil");
        safeWrite(SOIL_KEY, safeRead(SOIL_KEY, []).filter(function (r) { return r.id !== id; }));
        renderSoilRecords(S().getCurrentLang());
      });
    }

    const waterForm = document.getElementById("swWaterForm");
    if (waterForm) waterForm.addEventListener("input", function () { renderWaterResult(S().getCurrentLang()); });

    const yieldForm = document.getElementById("swYieldForm");
    if (yieldForm) {
      yieldForm.addEventListener("input", function () { renderYieldResult(S().getCurrentLang()); });
      yieldForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const lang = S().getCurrentLang();
        const res = Core().calculateYield(readYieldInputs());
        if (!res.ok) { renderYieldResult(lang); return; }
        const list = safeRead(YIELD_KEY, []);
        list.unshift(Object.assign({ id: genId("YLD") }, res));
        safeWrite(YIELD_KEY, list);
        renderYieldRecords(lang);
      });
    }

    const yieldSavedEl = document.getElementById("swYieldSavedList");
    if (yieldSavedEl) {
      yieldSavedEl.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-sw-del-yield]");
        if (!btn) return;
        const id = btn.getAttribute("data-sw-del-yield");
        safeWrite(YIELD_KEY, safeRead(YIELD_KEY, []).filter(function (r) { return r.id !== id; }));
        renderYieldRecords(S().getCurrentLang());
      });
    }

    document.addEventListener("shetisutra:langchange", renderAll);

    // Load authoritative datasets
    try {
      const loaded = await Promise.all([
        S().loadJSON("data/crops.json"),
        S().loadJSON("data/soil-water-reference.json")
      ]);
      crops = Array.isArray(loaded[0]) ? loaded[0] : [];
      refData = loaded[1];
      renderAll();
    } catch (err) {
      const msg = '<div class="form-alert error">' + esc(S().t("sw_load_error", S().getCurrentLang())) + '</div>';
      ["swSoilResult", "swWaterResult", "swYieldResult"].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.innerHTML = msg;
      });
    }
  });
})();
