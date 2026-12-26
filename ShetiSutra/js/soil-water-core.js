/* =========================================================
   ShetiSutra (शेतीसूत्र) - Stage 5D Pure Calculation Engine
   Zero DOM dependencies — cleanly unit testable in Node.js.
   Functions:
     1. analyzeSoil(input, thresholds)
     2. calculateWater(input, refData)
     3. calculateYield(input)
   All outputs are transparent estimates — NO invented doses.
   ========================================================= */

(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = factory();
  } else {
    root.ShetiSutraSWCore = factory();
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const SQM_PER_ACRE = 4046.86;
  const SQM_PER_HECTARE = 10000;

  function toNum(value) {
    if (value === "" || value === null || value === undefined) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : NaN;
  }

  /**
   * Interpret a single soil-test parameter against ICAR / SHC reference thresholds.
   * Returns { key, value, unit, status, barPct, guidanceKey }
   */
  function analyzeSoil(input, thresholds) {
    const inp = input || {};
    const th = thresholds || {
      ph: { acidicMax: 6.5, idealMax: 7.5, slightlyAlkalineMax: 8.2, unit: "pH" },
      oc: { lowMax: 0.5, mediumMax: 0.75, unit: "%" },
      ec: { normalMax: 1.0, criticalMax: 2.0, unit: "dS/m" },
      n: { lowMax: 280, mediumMax: 560, unit: "kg/ha" },
      p: { lowMax: 10, mediumMax: 25, unit: "kg/ha" },
      k: { lowMax: 108, mediumMax: 280, unit: "kg/ha" }
    };

    const errors = [];
    const results = [];
    let testedCount = 0;
    let attentionCount = 0;

    function pushParam(key, raw, unit, maxScale, evaluate) {
      const val = toNum(raw);
      if (val === null) {
        results.push({ key: key, value: null, unit: unit, status: "untested", barPct: 0, guidanceKey: "sw_g_untested" });
        return;
      }
      if (Number.isNaN(val) || val < 0) {
        errors.push(key);
        return;
      }
      if (key === "ph" && val > 14) {
        errors.push("ph_range");
        return;
      }
      testedCount++;
      const ev = evaluate(val);
      if (ev.attention) attentionCount++;
      const pct = Math.max(4, Math.min(100, Math.round((val / maxScale) * 100)));
      results.push({
        key: key,
        value: Number(val.toFixed(2)),
        unit: unit,
        status: ev.status,
        barPct: pct,
        attention: ev.attention,
        guidanceKey: ev.guidanceKey
      });
    }

    pushParam("ph", inp.ph, th.ph.unit, 14, function (v) {
      if (v < th.ph.acidicMax) return { status: "acidic", attention: true, guidanceKey: "sw_g_ph_acidic" };
      if (v <= th.ph.idealMax) return { status: "optimal", attention: false, guidanceKey: "sw_g_ph_optimal" };
      if (v <= th.ph.slightlyAlkalineMax) return { status: "slightly_alkaline", attention: true, guidanceKey: "sw_g_ph_slight" };
      return { status: "alkaline", attention: true, guidanceKey: "sw_g_ph_alkaline" };
    });

    pushParam("oc", inp.oc, th.oc.unit, 1.5, function (v) {
      if (v < th.oc.lowMax) return { status: "low", attention: true, guidanceKey: "sw_g_oc_low" };
      if (v <= th.oc.mediumMax) return { status: "medium", attention: false, guidanceKey: "sw_g_oc_med" };
      return { status: "high", attention: false, guidanceKey: "sw_g_oc_high" };
    });

    pushParam("ec", inp.ec, th.ec.unit, 4.0, function (v) {
      if (v <= th.ec.normalMax) return { status: "normal", attention: false, guidanceKey: "sw_g_ec_normal" };
      if (v <= th.ec.criticalMax) return { status: "critical", attention: true, guidanceKey: "sw_g_ec_crit" };
      return { status: "saline", attention: true, guidanceKey: "sw_g_ec_saline" };
    });

    pushParam("n", inp.n, th.n.unit, 800, function (v) {
      if (v < th.n.lowMax) return { status: "low", attention: true, guidanceKey: "sw_g_npk_low" };
      if (v <= th.n.mediumMax) return { status: "medium", attention: false, guidanceKey: "sw_g_npk_med" };
      return { status: "high", attention: false, guidanceKey: "sw_g_npk_high" };
    });

    pushParam("p", inp.p, th.p.unit, 50, function (v) {
      if (v < th.p.lowMax) return { status: "low", attention: true, guidanceKey: "sw_g_npk_low" };
      if (v <= th.p.mediumMax) return { status: "medium", attention: false, guidanceKey: "sw_g_npk_med" };
      return { status: "high", attention: false, guidanceKey: "sw_g_npk_high" };
    });

    pushParam("k", inp.k, th.k.unit, 450, function (v) {
      if (v < th.k.lowMax) return { status: "low", attention: true, guidanceKey: "sw_g_npk_low" };
      if (v <= th.k.mediumMax) return { status: "medium", attention: false, guidanceKey: "sw_g_npk_med" };
      return { status: "high", attention: false, guidanceKey: "sw_g_npk_high" };
    });

    let overallKey = "sw_overall_none";
    if (testedCount > 0) {
      overallKey = attentionCount === 0 ? "sw_overall_good" : attentionCount <= 2 ? "sw_overall_watch" : "sw_overall_attention";
    }

    return {
      ok: errors.length === 0,
      errors: errors,
      testedCount: testedCount,
      attentionCount: attentionCount,
      overallKey: overallKey,
      results: results
    };
  }

  /**
   * Calculate indicative daily & weekly irrigation water requirement.
   * Formula:
   *   netMmDay = max(0, baseRefMm * soilFactor - rainfallMm)
   *   grossMmDay = netMmDay / efficiency
   *   dailyLitres = grossMmDay * areaSqM
   */
  function calculateWater(input, refData) {
    const inp = input || {};
    const ref = refData || {};
    const cropId = inp.cropId || "";
    const areaVal = toNum(inp.area);
    const areaUnit = inp.areaUnit === "hectare" ? "hectare" : "acre";
    const soilType = inp.soilType || "loamy";
    const method = inp.method || "drip";
    const stage = inp.stage || "mid";
    const rainRaw = toNum(inp.rainfallMm);
    const rainfallMm = rainRaw === null ? 0 : rainRaw;

    if (!cropId || !ref.cropWaterRefMmPerDay || !ref.cropWaterRefMmPerDay[cropId]) {
      return { ok: false, errorKey: "sw_err_crop" };
    }
    if (areaVal === null || Number.isNaN(areaVal) || areaVal <= 0) {
      return { ok: false, errorKey: "sw_err_area" };
    }
    if (Number.isNaN(rainfallMm) || rainfallMm < 0) {
      return { ok: false, errorKey: "sw_err_negative" };
    }

    const baseRef = ref.cropWaterRefMmPerDay[cropId][stage];
    const soilFactor = (ref.soilFactors && ref.soilFactors[soilType]) || 1.0;
    const efficiency = (ref.irrigationEfficiency && ref.irrigationEfficiency[method]) || 0.75;
    if (!Number.isFinite(baseRef) || efficiency <= 0) {
      return { ok: false, errorKey: "sw_err_invalid" };
    }

    const areaSqM = areaVal * (areaUnit === "hectare" ? SQM_PER_HECTARE : SQM_PER_ACRE);
    const adjustedNeedMm = baseRef * soilFactor;
    const netMmDay = Math.max(0, adjustedNeedMm - rainfallMm);
    const grossMmDay = netMmDay / efficiency;
    const dailyLitres = Math.round(grossMmDay * areaSqM);
    const weeklyLitres = dailyLitres * 7;

    // Method comparison for visual chart
    const effs = ref.irrigationEfficiency || { drip: 0.9, sprinkler: 0.75, flood: 0.5 };
    const comparison = {
      drip: Math.round((netMmDay / effs.drip) * areaSqM),
      sprinkler: Math.round((netMmDay / effs.sprinkler) * areaSqM),
      flood: Math.round((netMmDay / effs.flood) * areaSqM)
    };
    const savedVsFloodPct = comparison.flood > 0
      ? Math.max(0, Math.round(((comparison.flood - Math.round(dailyLitres)) / comparison.flood) * 100))
      : 0;

    return {
      ok: true,
      cropId: cropId,
      areaVal: areaVal,
      areaUnit: areaUnit,
      areaSqM: Math.round(areaSqM),
      soilType: soilType,
      method: method,
      stage: stage,
      baseRefMm: baseRef,
      soilFactor: soilFactor,
      efficiency: efficiency,
      rainfallMm: rainfallMm,
      netMmDay: Number(netMmDay.toFixed(2)),
      grossMmDay: Number(grossMmDay.toFixed(2)),
      dailyLitres: Math.round(dailyLitres),
      weeklyLitres: Math.round(weeklyLitres),
      comparison: comparison,
      savedVsFloodPct: savedVsFloodPct
    };
  }

  /**
   * Calculate Crop Yield, Gross Revenue, Expenses, Net Profit/Loss & Break-even Price.
   */
  function calculateYield(input) {
    const inp = input || {};
    const areaVal = toNum(inp.area);
    const yieldVal = toNum(inp.yieldPerUnit);
    const priceVal = toNum(inp.pricePerQuintal);

    if (areaVal === null || Number.isNaN(areaVal) || areaVal <= 0) {
      return { ok: false, errorKey: "sw_err_area" };
    }
    if (yieldVal === null || Number.isNaN(yieldVal) || yieldVal < 0) {
      return { ok: false, errorKey: "sw_err_yield" };
    }
    if (priceVal === null || Number.isNaN(priceVal) || priceVal < 0) {
      return { ok: false, errorKey: "sw_err_price" };
    }

    const expKeys = ["seeds", "fertilizers", "pesticides", "irrigation", "labour", "transport", "other"];
    const expMap = inp.expenses || {};
    let totalExpenses = 0;
    const breakdown = {};
    for (let i = 0; i < expKeys.length; i++) {
      const k = expKeys[i];
      const raw = toNum(expMap[k]);
      const v = raw === null ? 0 : raw;
      if (Number.isNaN(v) || v < 0) {
        return { ok: false, errorKey: "sw_err_negative" };
      }
      breakdown[k] = v;
      totalExpenses += v;
    }

    const totalProduction = areaVal * yieldVal;
    const grossRevenue = totalProduction * priceVal;
    const netProfit = grossRevenue - totalExpenses;
    const breakEvenPrice = totalProduction > 0 ? totalExpenses / totalProduction : null;
    const profitPerUnitArea = netProfit / areaVal;
    const marginPct = grossRevenue > 0 ? (netProfit / grossRevenue) * 100 : null;

    return {
      ok: true,
      cropId: inp.cropId || "",
      area: areaVal,
      areaUnit: inp.areaUnit === "hectare" ? "hectare" : "acre",
      yieldPerUnit: yieldVal,
      pricePerQuintal: priceVal,
      totalProduction: Number(totalProduction.toFixed(2)),
      grossRevenue: Number(grossRevenue.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      netProfit: Number(netProfit.toFixed(2)),
      breakEvenPrice: breakEvenPrice === null ? null : Number(breakEvenPrice.toFixed(2)),
      profitPerUnitArea: Number(profitPerUnitArea.toFixed(2)),
      marginPct: marginPct === null ? null : Number(marginPct.toFixed(1)),
      expenses: breakdown
    };
  }

  return {
    SQM_PER_ACRE: SQM_PER_ACRE,
    SQM_PER_HECTARE: SQM_PER_HECTARE,
    analyzeSoil: analyzeSoil,
    calculateWater: calculateWater,
    calculateYield: calculateYield
  };
});
