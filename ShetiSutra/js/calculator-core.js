/* =========================================================
   ShetiSutra (शेतीसूत्र) - Calculator Formula Core
   Pure, reusable JavaScript functions for cost, revenue,
   profit, margin, break-even price, and per-acre/hectare
   calculations. Zero DOM dependency so it can be unit tested.
   ========================================================= */

(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = factory();
  } else {
    root.ShetiSutraCalc = factory();
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const HECTARE_TO_ACRE = 2.47105;

  const EXPENSE_CATEGORIES = [
    "land_prep",
    "seeds",
    "fertilizers",
    "protection",
    "labour",
    "irrigation",
    "machinery",
    "transport",
    "packaging",
    "other"
  ];

  /**
   * Round safely to 2 decimal places.
   */
  function round2(value) {
    if (!Number.isFinite(value)) return 0;
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  /**
   * Parse a numeric input strictly. Returns NaN if empty/invalid.
   */
  function parseNumber(raw) {
    if (raw === null || raw === undefined) return NaN;
    const str = String(raw).trim();
    if (str === "") return NaN;
    const num = Number(str);
    return Number.isFinite(num) ? num : NaN;
  }

  /**
   * Convert area into both acres and hectares.
   */
  function normalizeArea(area, unit) {
    const val = parseNumber(area);
    if (Number.isNaN(val) || val <= 0) {
      return { acres: 0, hectares: 0 };
    }
    if (unit === "hectare") {
      return {
        acres: val * HECTARE_TO_ACRE,
        hectares: val
      };
    }
    return {
      acres: val,
      hectares: val / HECTARE_TO_ACRE
    };
  }

  /**
   * Validate one expense entry before adding/updating.
   * Returns { valid: true, entry } or { valid: false, errorKey }.
   */
  function validateExpenseEntry(category, description, rawAmount) {
    if (!EXPENSE_CATEGORIES.includes(category)) {
      return { valid: false, errorKey: "ft_err_category" };
    }
    const amount = parseNumber(rawAmount);
    if (Number.isNaN(amount)) {
      return { valid: false, errorKey: "ft_err_expense_amount" };
    }
    if (amount < 0) {
      return { valid: false, errorKey: "ft_err_negative" };
    }
    if (amount === 0) {
      return { valid: false, errorKey: "ft_err_expense_zero" };
    }
    return {
      valid: true,
      entry: {
        category: category,
        description: String(description || "").trim(),
        amount: round2(amount)
      }
    };
  }

  /**
   * Compute category-wise expense totals from an array of entries.
   */
  function groupExpensesByCategory(expenses) {
    const totals = {};
    EXPENSE_CATEGORIES.forEach(function (cat) {
      totals[cat] = 0;
    });
    if (!Array.isArray(expenses)) return totals;

    expenses.forEach(function (item) {
      if (!item) return;
      const amt = parseNumber(item.amount);
      if (!Number.isNaN(amt) && amt >= 0) {
        const key = EXPENSE_CATEGORIES.includes(item.category) ? item.category : "other";
        totals[key] = round2(totals[key] + amt);
      }
    });
    return totals;
  }

  /**
   * Calculate complete financial summary using the required formulas:
   * - Total Cost = Sum of all expenses
   * - Expected Revenue = Expected Production * Selling Price
   * - Net Profit/Loss = Revenue - Total Cost
   * - Profit Margin = (Net Profit / Revenue) * 100  (null if Revenue <= 0)
   * - Break-even Selling Price = Total Cost / Expected Production  (null if Production <= 0)
   */
  function computeSummary(input) {
    const data = input || {};
    const expenses = Array.isArray(data.expenses) ? data.expenses : [];
    const totalCost = round2(
      expenses.reduce(function (sum, e) {
        const amt = parseNumber(e && e.amount);
        return !Number.isNaN(amt) && amt >= 0 ? sum + amt : sum;
      }, 0)
    );

    const rawProd = parseNumber(data.expectedProduction);
    const expectedProduction = !Number.isNaN(rawProd) && rawProd >= 0 ? rawProd : 0;

    const rawPrice = parseNumber(data.sellingPrice);
    const sellingPrice = !Number.isNaN(rawPrice) && rawPrice >= 0 ? rawPrice : 0;

    const expectedRevenue = round2(expectedProduction * sellingPrice);
    const netProfit = round2(expectedRevenue - totalCost);

    const profitMargin = expectedRevenue > 0 ? round2((netProfit / expectedRevenue) * 100) : null;
    const breakEvenPrice = expectedProduction > 0 ? round2(totalCost / expectedProduction) : null;

    const areaConv = normalizeArea(data.area, data.areaUnit || "acre");
    const costPerAcre = areaConv.acres > 0 ? round2(totalCost / areaConv.acres) : null;
    const costPerHectare = areaConv.hectares > 0 ? round2(totalCost / areaConv.hectares) : null;
    const profitPerAcre = areaConv.acres > 0 ? round2(netProfit / areaConv.acres) : null;
    const profitPerHectare = areaConv.hectares > 0 ? round2(netProfit / areaConv.hectares) : null;

    const byCategory = groupExpensesByCategory(expenses);

    return {
      totalCost: totalCost,
      expectedProduction: expectedProduction,
      sellingPrice: sellingPrice,
      expectedRevenue: expectedRevenue,
      netProfit: netProfit,
      profitMargin: profitMargin,
      breakEvenPrice: breakEvenPrice,
      acres: round2(areaConv.acres),
      hectares: round2(areaConv.hectares),
      costPerAcre: costPerAcre,
      costPerHectare: costPerHectare,
      profitPerAcre: profitPerAcre,
      profitPerHectare: profitPerHectare,
      byCategory: byCategory
    };
  }

  /**
   * Validate full farming estimate before saving to LocalStorage.
   */
  function validateEstimate(input) {
    if (!input || !input.cropId) {
      return { valid: false, errorKey: "ft_err_crop" };
    }
    const area = parseNumber(input.area);
    if (Number.isNaN(area) || area <= 0) {
      return { valid: false, errorKey: "ft_err_area" };
    }
    // Production and selling price are optional fields in the UI:
    // empty ("") is treated as 0, while negative or non-numeric strings are rejected.
    const prodStr = input.expectedProduction === null || input.expectedProduction === undefined
      ? "" : String(input.expectedProduction).trim();
    if (prodStr !== "") {
      const rawProd = parseNumber(prodStr);
      if (Number.isNaN(rawProd) || rawProd < 0) {
        return { valid: false, errorKey: "ft_err_production" };
      }
    }
    const priceStr = input.sellingPrice === null || input.sellingPrice === undefined
      ? "" : String(input.sellingPrice).trim();
    if (priceStr !== "") {
      const rawPrice = parseNumber(priceStr);
      if (Number.isNaN(rawPrice) || rawPrice < 0) {
        return { valid: false, errorKey: "ft_err_price" };
      }
    }
    const expenses = Array.isArray(input.expenses) ? input.expenses : [];
    for (let i = 0; i < expenses.length; i++) {
      const amt = parseNumber(expenses[i] && expenses[i].amount);
      if (Number.isNaN(amt) || amt < 0) {
        return { valid: false, errorKey: "ft_err_negative" };
      }
    }
    return { valid: true };
  }

  return {
    HECTARE_TO_ACRE: HECTARE_TO_ACRE,
    EXPENSE_CATEGORIES: EXPENSE_CATEGORIES,
    round2: round2,
    parseNumber: parseNumber,
    normalizeArea: normalizeArea,
    validateExpenseEntry: validateExpenseEntry,
    groupExpensesByCategory: groupExpensesByCategory,
    computeSummary: computeSummary,
    validateEstimate: validateEstimate
  };
});
