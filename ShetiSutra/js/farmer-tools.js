/* =========================================================
   ShetiSutra (शेतीसूत्र) - Smart Farmer Tools Controller
   Drives:
     1. farmer-tools.html (Hub & current session strip)
     2. farmer-login.html (Demo profile login/edit/logout)
     3. farmer-dashboard.html (KPIs, visual chart, saved records)
     4. farming-calculator.html (9 crops, 10 expense categories,
        live formulas, save/edit records, printable report)
   All dynamic UI strings come from translations.js (mr/en/hi).
   ========================================================= */

(function () {
  "use strict";

  const FALLBACK_CROPS = [
    { id: "onion", name: { mr: "कांदा (Onion)", en: "Onion", hi: "प्याज (Onion)" } },
    { id: "grapes", name: { mr: "द्राक्ष (Grapes)", en: "Grapes", hi: "अंगूर (Grapes)" } },
    { id: "sugarcane", name: { mr: "ऊस (Sugarcane)", en: "Sugarcane", hi: "गन्ना (Sugarcane)" } },
    { id: "cotton", name: { mr: "कापूस (Cotton)", en: "Cotton", hi: "कपास (Cotton)" } },
    { id: "soybean", name: { mr: "सोयाबीन (Soybean)", en: "Soybean", hi: "सोयाबीन (Soybean)" } },
    { id: "wheat", name: { mr: "गहू (Wheat)", en: "Wheat", hi: "गेहूँ (Wheat)" } },
    { id: "rice", name: { mr: "भात / तांदूळ (Rice)", en: "Rice (Paddy)", hi: "धान / चावल (Rice)" } },
    { id: "pomegranate", name: { mr: "डाळिंब (Pomegranate)", en: "Pomegranate", hi: "अनार (Pomegranate)" } },
    { id: "turmeric", name: { mr: "हळद (Turmeric)", en: "Turmeric", hi: "हल्दी (Turmeric)" } }
  ];

  const LANG_NAMES = {
    mr: { mr: "मराठी", en: "Marathi", hi: "मराठी" },
    en: { mr: "इंग्रजी (English)", en: "English", hi: "अंग्रेजी (English)" },
    hi: { mr: "हिंदी", en: "Hindi", hi: "हिंदी" }
  };

  function S() { return window.ShetiSutra; }
  function Store() { return window.ShetiSutraStore; }
  function Calc() { return window.ShetiSutraCalc; }

  function showFeedback(el, type, text) {
    if (!el) return;
    el.className = "feedback-msg show " + type;
    el.textContent = text;
  }

  function hideFeedback(el) {
    if (!el) return;
    el.className = "feedback-msg";
    el.textContent = "";
  }

  function cropLabel(crops, cropId, lang, fallbackName) {
    const found = crops.find(function (c) { return c.id === cropId; });
    if (found && found.name) return S().pickLang(found.name, lang);
    if (fallbackName) return S().pickLang(fallbackName, lang);
    return cropId;
  }

  function unitLabel(unit, lang) {
    return S().t("ft_unit_" + unit, lang);
  }

  function seasonLabel(season, lang) {
    if (!season) return "—";
    return S().t("ft_season_" + season, lang);
  }

  function categoryLabel(cat, lang) {
    return S().t("ft_cat_" + cat, lang);
  }

  async function loadCropsList() {
    try {
      const data = await S().loadJSON("data/crops.json");
      if (Array.isArray(data) && data.length > 0) return data;
    } catch (err) {
      // Fall back cleanly if opened without HTTP server
    }
    return FALLBACK_CROPS;
  }

  function renderProfileStrip(container) {
    if (!container) return;
    const lang = S().getCurrentLang();
    const profile = Store().getProfile();
    const recordsCount = Store().getRecords().length;

    if (profile) {
      const initial = profile.displayName.charAt(0).toUpperCase();
      const locParts = [profile.village, profile.district, profile.state].filter(Boolean).join(", ");
      container.innerHTML =
        '<div class="profile-strip-info">' +
        '<span class="avatar-circle" aria-hidden="true">' + S().escapeHtml(initial) + "</span>" +
        '<div><div class="profile-strip-name">' + S().escapeHtml(profile.displayName) + "</div>" +
        '<div class="profile-strip-meta">' +
        (locParts ? S().escapeHtml(locParts) + " • " : "") +
        S().escapeHtml(S().t("ft_saved_count_short", lang).replace("{n}", recordsCount)) +
        "</div></div></div>" +
        '<div class="profile-strip-actions">' +
        '<a class="btn btn-primary btn-sm" href="farmer-dashboard.html">' + S().escapeHtml(S().t("ft_btn_dashboard", lang)) + "</a>" +
        '<a class="btn btn-outline btn-sm" href="farmer-login.html">' + S().escapeHtml(S().t("ft_btn_edit_profile", lang)) + "</a>" +
        "</div>";
    } else {
      container.innerHTML =
        '<div class="profile-strip-info">' +
        '<span class="avatar-circle" aria-hidden="true">🌾</span>' +
        '<div><div class="profile-strip-name">' + S().escapeHtml(S().t("ft_guest_title", lang)) + "</div>" +
        '<div class="profile-strip-meta">' + S().escapeHtml(S().t("ft_guest_meta", lang).replace("{n}", recordsCount)) + "</div></div></div>" +
        '<div class="profile-strip-actions">' +
        '<a class="btn btn-primary btn-sm" href="farmer-login.html">' + S().escapeHtml(S().t("ft_btn_enter_demo", lang)) + "</a>" +
        '<a class="btn btn-outline btn-sm" href="farming-calculator.html">' + S().escapeHtml(S().t("ft_btn_open_calc", lang)) + "</a>" +
        "</div>";
    }
  }

  /* =========================================================
     1. FARMER TOOLS HUB (farmer-tools.html)
     ========================================================= */
  function initToolsHub() {
    const strip = document.getElementById("toolsProfileStrip");
    if (!strip || document.getElementById("demoLoginForm") || document.getElementById("dashboardRoot") || document.getElementById("calcForm")) {
      return;
    }
    function render() { renderProfileStrip(strip); }
    render();
    document.addEventListener("shetisutra:langchange", render);
  }

  /* =========================================================
     2. DEMO FARMER LOGIN / PROFILE (farmer-login.html)
     ========================================================= */
  function initDemoLogin() {
    const form = document.getElementById("demoLoginForm");
    if (!form) return;

    const nameInput = document.getElementById("farmerName");
    const villageInput = document.getElementById("farmerVillage");
    const districtInput = document.getElementById("farmerDistrict");
    const stateInput = document.getElementById("farmerState");
    const langSelect = document.getElementById("farmerLang");
    const feedback = document.getElementById("loginFeedback");
    const statusBox = document.getElementById("currentProfileBox");
    const submitBtn = document.getElementById("loginSubmitBtn");
    const logoutBtn = document.getElementById("loginLogoutBtn");
    const clearAllBtn = document.getElementById("loginClearAllBtn");

    function populateForm() {
      const profile = Store().getProfile();
      const lang = S().getCurrentLang();

      if (profile) {
        nameInput.value = profile.displayName;
        villageInput.value = profile.village;
        districtInput.value = profile.district;
        stateInput.value = profile.state;
        langSelect.value = profile.preferredLang;
        submitBtn.textContent = S().t("ft_btn_save_profile", lang);
        if (logoutBtn) logoutBtn.style.display = "inline-flex";
      } else {
        langSelect.value = lang;
        submitBtn.textContent = S().t("ft_btn_enter_demo", lang);
        if (logoutBtn) logoutBtn.style.display = "none";
      }
      renderCurrentBox();
    }

    function renderCurrentBox() {
      if (!statusBox) return;
      const lang = S().getCurrentLang();
      const profile = Store().getProfile();
      const recCount = Store().getRecords().length;

      if (!profile) {
        statusBox.innerHTML =
          '<span class="demo-mode-pill mb-2">ℹ️ ' + S().escapeHtml(S().t("ft_demo_badge", lang)) + "</span>" +
          "<h3>" + S().escapeHtml(S().t("ft_profile_none_t", lang)) + "</h3>" +
          '<p class="section-subtitle">' + S().escapeHtml(S().t("ft_profile_none_d", lang)) + "</p>" +
          '<p class="mt-2" style="font-size:0.88rem;color:#4C5F53;"><strong>' +
          S().escapeHtml(S().t("ft_saved_count_short", lang).replace("{n}", recCount)) + "</strong></p>";
        return;
      }

      const loc = [profile.village, profile.district, profile.state].filter(Boolean).join(", ") || "—";
      statusBox.innerHTML =
        '<span class="badge mb-2">✓ ' + S().escapeHtml(S().t("ft_demo_active_badge", lang)) + "</span>" +
        '<div style="display:flex;align-items:center;gap:12px;margin:10px 0 14px;">' +
        '<span class="avatar-circle" aria-hidden="true">' + S().escapeHtml(profile.displayName.charAt(0).toUpperCase()) + "</span>" +
        '<div><strong style="font-size:1.1rem;color:#183E24;">' + S().escapeHtml(profile.displayName) + "</strong>" +
        '<div style="font-size:0.85rem;color:#4C5F53;">' + S().escapeHtml(loc) + "</div></div></div>" +
        '<div class="summary-rows">' +
        '<div class="summary-row"><span>' + S().escapeHtml(S().t("ft_label_pref_lang", lang)) + "</span><strong>" + S().escapeHtml(S().pickLang(LANG_NAMES[profile.preferredLang], lang)) + "</strong></div>" +
        '<div class="summary-row"><span>' + S().escapeHtml(S().t("ft_kpi_estimates", lang)) + "</span><strong>" + recCount + "</strong></div>" +
        "</div>" +
        '<div class="form-actions">' +
        '<a class="btn btn-primary btn-sm" href="farmer-dashboard.html">' + S().escapeHtml(S().t("ft_btn_dashboard", lang)) + "</a>" +
        '<a class="btn btn-outline btn-sm" href="farming-calculator.html">' + S().escapeHtml(S().t("ft_btn_open_calc", lang)) + "</a>" +
        "</div>";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      hideFeedback(feedback);
      const activeLang = S().getCurrentLang();
      const name = nameInput.value.trim();

      if (!name) {
        showFeedback(feedback, "error", S().t("ft_err_name", activeLang));
        nameInput.focus();
        return;
      }

      const prefLang = ["mr", "en", "hi"].includes(langSelect.value) ? langSelect.value : "mr";
      const ok = Store().saveProfile({
        displayName: name,
        village: villageInput.value.trim(),
        district: districtInput.value.trim(),
        state: stateInput.value.trim(),
        preferredLang: prefLang
      });

      if (!ok) {
        showFeedback(feedback, "error", S().t("ft_err_storage", activeLang));
        return;
      }

      S().setLanguage(prefLang);
      showFeedback(feedback, "success", S().t("ft_msg_profile_saved", prefLang));
      populateForm();
    });

    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        const lang = S().getCurrentLang();
        Store().clearProfile();
        nameInput.value = "";
        villageInput.value = "";
        districtInput.value = "";
        stateInput.value = "";
        populateForm();
        showFeedback(feedback, "info", S().t("ft_msg_logged_out", lang));
      });
    }

    if (clearAllBtn) {
      clearAllBtn.addEventListener("click", function () {
        const lang = S().getCurrentLang();
        if (!window.confirm(S().t("ft_confirm_clear_all", lang))) return;
        Store().clearAllDemoData();
        nameInput.value = "";
        villageInput.value = "";
        districtInput.value = "";
        stateInput.value = "";
        populateForm();
        showFeedback(feedback, "info", S().t("ft_msg_all_cleared", lang));
      });
    }

    populateForm();
    document.addEventListener("shetisutra:langchange", populateForm);
  }

  /* =========================================================
     3. FARMER DASHBOARD (farmer-dashboard.html)
     ========================================================= */
  async function initDashboard() {
    const root = document.getElementById("dashboardRoot");
    if (!root) return;

    const crops = await loadCropsList();

    function render() {
      const lang = S().getCurrentLang();
      const profile = Store().getProfile();
      const records = Store().getRecords();

      // Sidebar profile block
      const sideAvatar = document.getElementById("dashSideAvatar");
      const sideName = document.getElementById("dashSideName");
      const sideLoc = document.getElementById("dashSideLoc");
      const welcomeTitle = document.getElementById("dashWelcomeTitle");
      const welcomeSub = document.getElementById("dashWelcomeSub");
      const sideLogout = document.getElementById("dashLogoutBtn");

      if (profile) {
        const loc = [profile.village, profile.district, profile.state].filter(Boolean).join(", ");
        if (sideAvatar) sideAvatar.textContent = profile.displayName.charAt(0).toUpperCase();
        if (sideName) sideName.textContent = profile.displayName;
        if (sideLoc) sideLoc.textContent = loc || S().pickLang(LANG_NAMES[profile.preferredLang], lang);
        if (welcomeTitle) welcomeTitle.textContent = S().t("ft_welcome_user", lang).replace("{name}", profile.displayName);
        if (welcomeSub) {
          welcomeSub.textContent =
            (loc ? loc + " • " : "") +
            S().t("ft_label_pref_lang", lang) + ": " + S().pickLang(LANG_NAMES[profile.preferredLang], lang);
        }
        if (sideLogout) sideLogout.style.display = "flex";
      } else {
        if (sideAvatar) sideAvatar.textContent = "🌾";
        if (sideName) sideName.textContent = S().t("ft_guest_title", lang);
        if (sideLoc) sideLoc.textContent = S().t("ft_demo_badge", lang);
        if (welcomeTitle) welcomeTitle.textContent = S().t("ft_welcome_guest", lang);
        if (welcomeSub) welcomeSub.textContent = S().t("ft_welcome_guest_sub", lang);
        if (sideLogout) sideLogout.style.display = "none";
      }

      // Compute KPI totals STRICTLY from saved demo records
      let totalCost = 0;
      let totalRevenue = 0;
      let totalProfit = 0;
      const cropTotals = {};

      records.forEach(function (r) {
        const cost = Number(r.totalExpenses) || 0;
        const rev = Number(r.expectedRevenue) || 0;
        const prof = Number(r.netProfit) || 0;
        totalCost += cost;
        totalRevenue += rev;
        totalProfit += prof;

        const cKey = r.cropId || "other";
        if (!cropTotals[cKey]) {
          cropTotals[cKey] = { cost: 0, revenue: 0, count: 0, name: r.cropName };
        }
        cropTotals[cKey].cost += cost;
        cropTotals[cKey].revenue += rev;
        cropTotals[cKey].count += 1;
      });

      const kpiGrid = document.getElementById("dashKpiGrid");
      if (kpiGrid) {
        const isLoss = totalProfit < 0;
        kpiGrid.innerHTML =
          '<article class="kpi-card"><div><div class="kpi-label">' + S().escapeHtml(S().t("ft_kpi_estimates", lang)) + '</div>' +
          '<div class="kpi-value">' + records.length + '</div>' +
          '<div class="kpi-sub">' + S().escapeHtml(S().t("ft_kpi_local_note", lang)) + '</div></div>' +
          '<span class="kpi-icon-circle" aria-hidden="true">📋</span></article>' +

          '<article class="kpi-card"><div><div class="kpi-label">' + S().escapeHtml(S().t("ft_kpi_investment", lang)) + '</div>' +
          '<div class="kpi-value">' + S().escapeHtml(Store().formatINR(totalCost, lang)) + '</div>' +
          '<div class="kpi-sub">' + S().escapeHtml(S().t("ft_kpi_sum_expenses", lang)) + '</div></div>' +
          '<span class="kpi-icon-circle gold" aria-hidden="true">₹</span></article>' +

          '<article class="kpi-card"><div><div class="kpi-label">' + S().escapeHtml(S().t("ft_kpi_revenue", lang)) + '</div>' +
          '<div class="kpi-value">' + S().escapeHtml(Store().formatINR(totalRevenue, lang)) + '</div>' +
          '<div class="kpi-sub">' + S().escapeHtml(S().t("ft_kpi_expected_rev", lang)) + '</div></div>' +
          '<span class="kpi-icon-circle" aria-hidden="true">🌾</span></article>' +

          '<article class="kpi-card"><div><div class="kpi-label">' + S().escapeHtml(S().t("ft_kpi_profit_loss", lang)) + '</div>' +
          '<div class="kpi-value ' + (records.length ? (isLoss ? "loss" : "profit") : "") + '">' +
          S().escapeHtml(Store().formatINR(totalProfit, lang)) + '</div>' +
          '<div class="kpi-sub">' + S().escapeHtml(isLoss ? S().t("ft_status_loss", lang) : S().t("ft_status_profit", lang)) + '</div></div>' +
          '<span class="kpi-icon-circle ' + (isLoss ? "loss" : "") + '" aria-hidden="true">' + (isLoss ? "↓" : "↑") + "</span></article>";
      }

      // Distribution overview (pure CSS bar chart built from real saved records)
      const chartBox = document.getElementById("dashChartBox");
      if (chartBox) {
        if (records.length === 0) {
          chartBox.innerHTML =
            '<div class="empty-state" style="padding:28px 18px;"><p>' +
            S().escapeHtml(S().t("ft_empty_chart", lang)) +
            '</p><a class="btn btn-primary btn-sm" href="farming-calculator.html">' +
            S().escapeHtml(S().t("ft_btn_create_first", lang)) + "</a></div>";
        } else {
          const maxRef = Math.max(totalCost, totalRevenue, 1);
          const cropRows = Object.keys(cropTotals)
            .map(function (cId) {
              const info = cropTotals[cId];
              const pct = Math.min(100, Math.round((info.cost / Math.max(totalCost, 1)) * 100));
              return (
                '<div class="bar-row">' +
                '<div class="bar-meta"><span>' + S().escapeHtml(cropLabel(crops, cId, lang, info.name)) +
                " (" + info.count + ")</span><span>" + S().escapeHtml(Store().formatINR(info.cost, lang)) + "</span></div>" +
                '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div></div>'
              );
            })
            .join("");

          chartBox.innerHTML =
            '<div class="bar-list">' +
            '<div class="bar-row"><div class="bar-meta"><span>' + S().escapeHtml(S().t("ft_kpi_investment", lang)) + "</span><span>" +
            S().escapeHtml(Store().formatINR(totalCost, lang)) + '</span></div><div class="bar-track"><div class="bar-fill gold" style="width:' +
            Math.round((totalCost / maxRef) * 100) + '%;"></div></div></div>' +
            '<div class="bar-row"><div class="bar-meta"><span>' + S().escapeHtml(S().t("ft_kpi_revenue", lang)) + "</span><span>" +
            S().escapeHtml(Store().formatINR(totalRevenue, lang)) + '</span></div><div class="bar-track"><div class="bar-fill forest" style="width:' +
            Math.round((totalRevenue / maxRef) * 100) + '%;"></div></div></div>' +
            '<div style="border-top:1px solid var(--color-border-light);padding-top:10px;margin-top:4px;font-size:0.84rem;font-weight:800;color:#183E24;">' +
            S().escapeHtml(S().t("ft_chart_by_crop", lang)) + "</div>" +
            cropRows +
            "</div>";
        }
      }

      // Saved Records Table
      const recordsBody = document.getElementById("dashRecordsBody");
      const emptyBox = document.getElementById("dashRecordsEmpty");
      const tableWrap = document.getElementById("dashRecordsTableWrap");
      const clearBtn = document.getElementById("dashClearRecordsBtn");

      if (clearBtn) {
        clearBtn.style.display = records.length > 0 ? "inline-flex" : "none";
      }

      if (records.length === 0) {
        if (emptyBox) emptyBox.style.display = "block";
        if (tableWrap) tableWrap.style.display = "none";
      } else {
        if (emptyBox) emptyBox.style.display = "none";
        if (tableWrap) tableWrap.style.display = "block";
        if (recordsBody) {
          recordsBody.innerHTML = records
            .map(function (r) {
              const prof = Number(r.netProfit) || 0;
              const chipCls = prof > 0 ? "profit" : prof < 0 ? "loss" : "even";
              const chipLbl = prof > 0 ? S().t("ft_status_profit", lang) : prof < 0 ? S().t("ft_status_loss", lang) : S().t("ft_status_even", lang);
              return (
                "<tr>" +
                "<td><strong>" + S().escapeHtml(cropLabel(crops, r.cropId, lang, r.cropName)) + "</strong>" +
                '<div style="font-size:0.78rem;color:#526358;">' + S().escapeHtml(Store().formatDate(r.updatedAt || r.createdAt, lang)) + "</div></td>" +
                "<td>" + S().escapeHtml(r.area) + " " + S().escapeHtml(unitLabel(r.areaUnit, lang)) + "</td>" +
                "<td>" + S().escapeHtml(Store().formatINR(r.totalExpenses, lang)) + "</td>" +
                "<td>" + S().escapeHtml(Store().formatINR(r.expectedRevenue, lang)) + "</td>" +
                '<td><strong>' + S().escapeHtml(Store().formatINR(prof, lang)) + '</strong> <span class="status-chip ' + chipCls + '">' + S().escapeHtml(chipLbl) + "</span></td>" +
                '<td><div class="row-actions">' +
                '<a class="btn btn-outline btn-sm" href="farming-calculator.html?edit=' + encodeURIComponent(r.id) + '">' + S().escapeHtml(S().t("ft_btn_edit", lang)) + "</a>" +
                '<a class="btn btn-primary btn-sm" href="farming-calculator.html?edit=' + encodeURIComponent(r.id) + '&print=1">' + S().escapeHtml(S().t("ft_btn_report", lang)) + "</a>" +
                '<button type="button" class="btn btn-danger-outline btn-sm" data-delete-rec="' + S().escapeHtml(r.id) + '">' + S().escapeHtml(S().t("ft_btn_delete", lang)) + "</button>" +
                "</div></td></tr>"
              );
            })
            .join("");

          recordsBody.querySelectorAll("[data-delete-rec]").forEach(function (btn) {
            btn.addEventListener("click", function () {
              const id = btn.getAttribute("data-delete-rec");
              if (!window.confirm(S().t("ft_confirm_delete_rec", S().getCurrentLang()))) return;
              Store().deleteRecord(id);
              render();
            });
          });
        }
      }
    }

    const logoutBtn = document.getElementById("dashLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        Store().clearProfile();
        render();
      });
    }

    const clearAllBtn = document.getElementById("dashClearRecordsBtn");
    if (clearAllBtn) {
      clearAllBtn.addEventListener("click", function () {
        if (!window.confirm(S().t("ft_confirm_clear_records", S().getCurrentLang()))) return;
        Store().clearAllRecords();
        render();
      });
    }

    render();
    document.addEventListener("shetisutra:langchange", render);
  }

  /* =========================================================
     4. FARMING COST, REVENUE & PROFIT CALCULATOR
        (farming-calculator.html)
     ========================================================= */
  async function initCalculator() {
    const calcForm = document.getElementById("calcForm");
    if (!calcForm) return;

    const crops = await loadCropsList();
    let expenses = [];
    let editingExpenseIndex = -1;
    let currentRecordId = null;
    let lastCalculationDate = new Date().toISOString();

    const stripEl = document.getElementById("calcProfileStrip");
    const cropSel = document.getElementById("calcCrop");
    const areaInput = document.getElementById("calcArea");
    const areaUnitSel = document.getElementById("calcAreaUnit");
    const seasonSel = document.getElementById("calcSeason");
    const prodInput = document.getElementById("calcProduction");
    const prodUnitSel = document.getElementById("calcProdUnit");
    const priceInput = document.getElementById("calcPrice");
    const notesInput = document.getElementById("calcNotes");

    const expCatSel = document.getElementById("expCategory");
    const expDescInput = document.getElementById("expDescription");
    const expAmtInput = document.getElementById("expAmount");
    const expAddBtn = document.getElementById("expAddBtn");
    const expCancelBtn = document.getElementById("expCancelBtn");
    const expFeedback = document.getElementById("expFeedback");
    const expBody = document.getElementById("expenseListBody");
    const expEmpty = document.getElementById("expenseEmptyMsg");
    const expTableWrap = document.getElementById("expenseTableWrap");

    const saveBtn = document.getElementById("calcSaveBtn");
    const printBtn = document.getElementById("calcPrintBtn");
    const newBtn = document.getElementById("calcNewBtn");
    const saveFeedback = document.getElementById("calcSaveFeedback");
    const editingBanner = document.getElementById("editingRecordBanner");

    const summaryCard = document.getElementById("calcSummaryPanel");
    const categoryBars = document.getElementById("calcCategoryBars");
    const savedMiniList = document.getElementById("calcSavedList");
    const printReportEl = document.getElementById("printReportSheet");

    function populateDropdowns() {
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

      const prevCat = expCatSel.value || "land_prep";
      expCatSel.innerHTML = Calc()
        .EXPENSE_CATEGORIES.map(function (cat) {
          return '<option value="' + cat + '">' + S().escapeHtml(categoryLabel(cat, lang)) + "</option>";
        })
        .join("");
      expCatSel.value = prevCat;

      const prevAreaUnit = areaUnitSel.value || "acre";
      areaUnitSel.innerHTML =
        '<option value="acre">' + S().escapeHtml(S().t("ft_unit_acre", lang)) + "</option>" +
        '<option value="hectare">' + S().escapeHtml(S().t("ft_unit_hectare", lang)) + "</option>";
      areaUnitSel.value = prevAreaUnit;

      const prevSeason = seasonSel.value || "";
      seasonSel.innerHTML =
        '<option value="">' + S().escapeHtml(S().t("ft_season_optional", lang)) + "</option>" +
        '<option value="kharif">' + S().escapeHtml(S().t("ft_season_kharif", lang)) + "</option>" +
        '<option value="rabi">' + S().escapeHtml(S().t("ft_season_rabi", lang)) + "</option>" +
        '<option value="summer">' + S().escapeHtml(S().t("ft_season_summer", lang)) + "</option>" +
        '<option value="perennial">' + S().escapeHtml(S().t("ft_season_perennial", lang)) + "</option>";
      seasonSel.value = prevSeason;

      const prevProdUnit = prodUnitSel.value || "quintal";
      prodUnitSel.innerHTML =
        '<option value="quintal">' + S().escapeHtml(S().t("ft_unit_quintal", lang)) + "</option>" +
        '<option value="kg">' + S().escapeHtml(S().t("ft_unit_kg", lang)) + "</option>" +
        '<option value="tonne">' + S().escapeHtml(S().t("ft_unit_tonne", lang)) + "</option>" +
        '<option value="crate">' + S().escapeHtml(S().t("ft_unit_crate", lang)) + "</option>";
      prodUnitSel.value = prevProdUnit;

      if (editingExpenseIndex === -1) {
        expAddBtn.textContent = S().t("ft_btn_add_expense", lang);
      } else {
        expAddBtn.textContent = S().t("ft_btn_update_expense", lang);
      }
      saveBtn.textContent = currentRecordId
        ? S().t("ft_btn_update_record", lang)
        : S().t("ft_btn_save_record", lang);
    }

    function readCurrentInput() {
      // If user is mid-edit on an expense row and typed a valid positive number,
      // preview it immediately in the live summary without mutating saved array yet.
      const effectiveExpenses = expenses.map(function (item, idx) {
        if (idx === editingExpenseIndex) {
          const check = Calc().validateExpenseEntry(
            expCatSel.value,
            expDescInput.value,
            expAmtInput.value
          );
          if (check.valid) return check.entry;
        }
        return item;
      });
      return {
        cropId: cropSel.value,
        area: areaInput.value,
        areaUnit: areaUnitSel.value,
        season: seasonSel.value,
        expectedProduction: prodInput.value,
        productionUnit: prodUnitSel.value,
        sellingPrice: priceInput.value,
        notes: notesInput.value.trim(),
        expenses: effectiveExpenses
      };
    }

    function renderExpenses() {
      const lang = S().getCurrentLang();
      if (expenses.length === 0) {
        expEmpty.style.display = "block";
        expTableWrap.style.display = "none";
        expBody.innerHTML = "";
        return;
      }
      expEmpty.style.display = "none";
      expTableWrap.style.display = "block";

      expBody.innerHTML = expenses
        .map(function (item, idx) {
          const rowCls = idx === editingExpenseIndex ? ' class="editing-row"' : "";
          return (
            "<tr" + rowCls + ">" +
            "<td><strong>" + S().escapeHtml(categoryLabel(item.category, lang)) + "</strong></td>" +
            "<td>" + S().escapeHtml(item.description || "—") + "</td>" +
            "<td><strong>" + S().escapeHtml(Store().formatINR(item.amount, lang)) + "</strong></td>" +
            '<td><div class="row-actions">' +
            '<button type="button" class="btn btn-outline btn-sm" data-exp-edit="' + idx + '">' + S().escapeHtml(S().t("ft_btn_edit", lang)) + "</button>" +
            '<button type="button" class="btn btn-danger-outline btn-sm" data-exp-del="' + idx + '">' + S().escapeHtml(S().t("ft_btn_delete", lang)) + "</button>" +
            "</div></td></tr>"
          );
        })
        .join("");

      expBody.querySelectorAll("[data-exp-edit]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const i = Number(btn.getAttribute("data-exp-edit"));
          const entry = expenses[i];
          if (!entry) return;
          editingExpenseIndex = i;
          expCatSel.value = entry.category;
          expDescInput.value = entry.description || "";
          expAmtInput.value = String(entry.amount);
          expAddBtn.textContent = S().t("ft_btn_update_expense", S().getCurrentLang());
          expCancelBtn.style.display = "inline-flex";
          renderExpenses();
          expAmtInput.focus();
        });
      });

      expBody.querySelectorAll("[data-exp-del]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const i = Number(btn.getAttribute("data-exp-del"));
          expenses.splice(i, 1);
          if (editingExpenseIndex === i) resetExpenseForm();
          else if (editingExpenseIndex > i) editingExpenseIndex -= 1;
          renderAllCalculated();
        });
      });
    }

    function resetExpenseForm() {
      editingExpenseIndex = -1;
      expDescInput.value = "";
      expAmtInput.value = "";
      expAddBtn.textContent = S().t("ft_btn_add_expense", S().getCurrentLang());
      expCancelBtn.style.display = "none";
      hideFeedback(expFeedback);
      renderExpenses();
    }

    function renderSummaryAndReport() {
      const lang = S().getCurrentLang();
      const input = readCurrentInput();
      const sum = Calc().computeSummary(input);

      // Guard display of negative inputs cleanly
      const profClass = sum.netProfit > 0 ? "profit" : sum.netProfit < 0 ? "loss" : "";
      const marginText = sum.profitMargin === null ? S().t("ft_not_available_zero_rev", lang) : sum.profitMargin.toFixed(2) + "%";
      const breakEvenText =
        sum.breakEvenPrice === null
          ? S().t("ft_not_available_zero_prod", lang)
          : Store().formatINR(sum.breakEvenPrice, lang) + " / " + unitLabel(input.productionUnit, lang);

      const perAcreText =
        sum.costPerAcre === null
          ? "—"
          : Store().formatINR(sum.costPerAcre, lang) + " / " + Store().formatINR(sum.profitPerAcre, lang);
      const perHectareText =
        sum.costPerHectare === null
          ? "—"
          : Store().formatINR(sum.costPerHectare, lang) + " / " + Store().formatINR(sum.profitPerHectare, lang);

      summaryCard.innerHTML =
        '<div class="summary-highlight ' + profClass + '">' +
        '<div class="label">' + S().escapeHtml(S().t("ft_res_net_profit", lang)) + "</div>" +
        '<div class="amount">' + S().escapeHtml(Store().formatINR(sum.netProfit, lang)) + "</div>" +
        '<div class="form-help mt-1">' +
        S().escapeHtml(sum.netProfit > 0 ? S().t("ft_status_profit", lang) : sum.netProfit < 0 ? S().t("ft_status_loss", lang) : S().t("ft_status_even", lang)) +
        "</div></div>" +
        '<div class="summary-rows">' +
        '<div class="summary-row expense"><span>' + S().escapeHtml(S().t("ft_res_total_cost", lang)) + "</span><strong>" + S().escapeHtml(Store().formatINR(sum.totalCost, lang)) + "</strong></div>" +
        '<div class="summary-row revenue"><span>' + S().escapeHtml(S().t("ft_res_revenue", lang)) + "</span><strong>" + S().escapeHtml(Store().formatINR(sum.expectedRevenue, lang)) + "</strong></div>" +
        '<div class="summary-row"><span>' + S().escapeHtml(S().t("ft_res_margin", lang)) + "</span><strong>" + S().escapeHtml(marginText) + "</strong></div>" +
        '<div class="summary-row"><span>' + S().escapeHtml(S().t("ft_res_breakeven", lang)) + "</span><strong>" + S().escapeHtml(breakEvenText) + "</strong></div>" +
        '<div class="summary-row per-unit"><span>' + S().escapeHtml(S().t("ft_res_per_acre", lang)) + "</span><strong>" + S().escapeHtml(perAcreText) + "</strong></div>" +
        '<div class="summary-row per-unit"><span>' + S().escapeHtml(S().t("ft_res_per_hectare", lang)) + "</span><strong>" + S().escapeHtml(perHectareText) + "</strong></div>" +
        "</div>";

      // Category-wise breakdown bars
      if (categoryBars) {
        const activeCats = Calc().EXPENSE_CATEGORIES.filter(function (c) { return sum.byCategory[c] > 0; });
        if (activeCats.length === 0) {
          categoryBars.innerHTML =
            '<p class="form-help">' + S().escapeHtml(S().t("ft_no_expenses_yet", lang)) + "</p>";
        } else {
          categoryBars.innerHTML =
            '<div class="bar-list">' +
            activeCats
              .map(function (c) {
                const amt = sum.byCategory[c];
                const pct = sum.totalCost > 0 ? Math.round((amt / sum.totalCost) * 100) : 0;
                return (
                  '<div class="bar-row">' +
                  '<div class="bar-meta"><span>' + S().escapeHtml(categoryLabel(c, lang)) + " (" + pct + '%)</span><span>' +
                  S().escapeHtml(Store().formatINR(amt, lang)) + "</span></div>" +
                  '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div></div>'
                );
              })
              .join("") +
            "</div>";
        }
      }

      // Build Print-Ready Report Sheet
      if (printReportEl) {
        const profile = Store().getProfile();
        const farmerDisplay = profile ? profile.displayName : S().t("ft_guest_title", lang);
        const locationDisplay = profile
          ? [profile.village, profile.district, profile.state].filter(Boolean).join(", ") || "—"
          : "—";
        const cLabel = input.cropId ? cropLabel(crops, input.cropId, lang) : "—";
        const expRowsHtml =
          expenses.length === 0
            ? '<tr><td colspan="3">' + S().escapeHtml(S().t("ft_no_expenses_yet", lang)) + "</td></tr>"
            : expenses
                .map(function (e) {
                  return (
                    "<tr><td>" + S().escapeHtml(categoryLabel(e.category, lang)) + "</td>" +
                    "<td>" + S().escapeHtml(e.description || "—") + "</td>" +
                    "<td>" + S().escapeHtml(Store().formatINR(e.amount, lang)) + "</td></tr>"
                  );
                })
                .join("");

        printReportEl.innerHTML =
          '<div class="print-head">' +
          '<div class="print-brand"><img src="assets/icons/logo.svg" alt="ShetiSutra Logo">' +
          "<div><h1>ShetiSutra (शेतीसूत्र)</h1><p>शेतीला ज्ञानाची जोड, प्रगतीचा नवा शोध.</p></div></div>" +
          '<div style="text-align:right;font-size:9.5pt;"><strong>' + S().escapeHtml(S().t("ft_report_title", lang)) + "</strong><br>" +
          S().escapeHtml(S().t("ft_report_date", lang)) + ": " + S().escapeHtml(Store().formatDate(lastCalculationDate, lang)) +
          (currentRecordId ? "<br>ID: " + S().escapeHtml(currentRecordId) : "") +
          "</div></div>" +

          '<div class="print-meta-grid">' +
          "<div><strong>" + S().escapeHtml(S().t("ft_label_name", lang)) + ":</strong> " + S().escapeHtml(farmerDisplay) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_report_location", lang)) + ":</strong> " + S().escapeHtml(locationDisplay) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_label_crop", lang)) + ":</strong> " + S().escapeHtml(cLabel) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_label_area", lang)) + ":</strong> " + S().escapeHtml(input.area || "—") + " " + S().escapeHtml(unitLabel(input.areaUnit, lang)) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_label_season", lang)) + ":</strong> " + S().escapeHtml(seasonLabel(input.season, lang)) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_label_production", lang)) + ":</strong> " + S().escapeHtml(sum.expectedProduction) + " " + S().escapeHtml(unitLabel(input.productionUnit, lang)) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_label_price", lang)) + ":</strong> " + S().escapeHtml(Store().formatINR(sum.sellingPrice, lang)) + " / " + S().escapeHtml(unitLabel(input.productionUnit, lang)) + "</div>" +
          "</div>" +

          "<h3>" + S().escapeHtml(S().t("ft_report_expenses", lang)) + "</h3>" +
          '<table class="print-table"><thead><tr><th>' + S().escapeHtml(S().t("ft_col_category", lang)) + "</th><th>" +
          S().escapeHtml(S().t("ft_col_description", lang)) + "</th><th>" + S().escapeHtml(S().t("ft_col_amount", lang)) +
          "</th></tr></thead><tbody>" + expRowsHtml +
          '<tr><td colspan="2"><strong>' + S().escapeHtml(S().t("ft_res_total_cost", lang)) + "</strong></td><td><strong>" +
          S().escapeHtml(Store().formatINR(sum.totalCost, lang)) + "</strong></td></tr></tbody></table>" +

          '<div class="print-summary-box">' +
          "<div><strong>" + S().escapeHtml(S().t("ft_res_total_cost", lang)) + ":</strong> " + S().escapeHtml(Store().formatINR(sum.totalCost, lang)) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_res_revenue", lang)) + ":</strong> " + S().escapeHtml(Store().formatINR(sum.expectedRevenue, lang)) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_res_net_profit", lang)) + ":</strong> " + S().escapeHtml(Store().formatINR(sum.netProfit, lang)) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_res_margin", lang)) + ":</strong> " + S().escapeHtml(marginText) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_res_breakeven", lang)) + ":</strong> " + S().escapeHtml(breakEvenText) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_res_per_acre", lang)) + ":</strong> " + S().escapeHtml(perAcreText) + "</div>" +
          "<div><strong>" + S().escapeHtml(S().t("ft_res_per_hectare", lang)) + ":</strong> " + S().escapeHtml(perHectareText) + "</div>" +
          "</div>" +
          (input.notes ? "<p><strong>" + S().escapeHtml(S().t("ft_label_notes", lang)) + ":</strong> " + S().escapeHtml(input.notes) + "</p>" : "") +
          '<p class="print-disclaimer">' + S().escapeHtml(S().t("ft_report_disclaimer", lang)) + "</p>";
      }
    }

    function renderSavedMiniList() {
      if (!savedMiniList) return;
      const lang = S().getCurrentLang();
      const records = Store().getRecords();
      if (records.length === 0) {
        savedMiniList.innerHTML =
          '<p class="form-help">' + S().escapeHtml(S().t("ft_empty_records_short", lang)) + "</p>";
        return;
      }

      savedMiniList.innerHTML =
        '<div class="table-wrap"><table class="expense-list-table"><thead><tr>' +
        "<th>" + S().escapeHtml(S().t("ft_label_crop", lang)) + "</th>" +
        "<th>" + S().escapeHtml(S().t("ft_label_area", lang)) + "</th>" +
        "<th>" + S().escapeHtml(S().t("ft_res_total_cost", lang)) + "</th>" +
        "<th>" + S().escapeHtml(S().t("ft_res_net_profit", lang)) + "</th>" +
        "<th>" + S().escapeHtml(S().t("ft_col_actions", lang)) + "</th></tr></thead><tbody>" +
        records
          .map(function (r) {
            return (
              "<tr><td><strong>" + S().escapeHtml(cropLabel(crops, r.cropId, lang, r.cropName)) + "</strong></td>" +
              "<td>" + S().escapeHtml(r.area) + " " + S().escapeHtml(unitLabel(r.areaUnit, lang)) + "</td>" +
              "<td>" + S().escapeHtml(Store().formatINR(r.totalExpenses, lang)) + "</td>" +
              "<td><strong>" + S().escapeHtml(Store().formatINR(r.netProfit, lang)) + "</strong></td>" +
              '<td><div class="row-actions">' +
              '<button type="button" class="btn btn-outline btn-sm" data-load-rec="' + S().escapeHtml(r.id) + '">' + S().escapeHtml(S().t("ft_btn_edit", lang)) + "</button>" +
              '<button type="button" class="btn btn-danger-outline btn-sm" data-del-rec="' + S().escapeHtml(r.id) + '">' + S().escapeHtml(S().t("ft_btn_delete", lang)) + "</button>" +
              "</div></td></tr>"
            );
          })
          .join("") +
        "</tbody></table></div>";

      savedMiniList.querySelectorAll("[data-load-rec]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          loadRecordIntoForm(btn.getAttribute("data-load-rec"));
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
      savedMiniList.querySelectorAll("[data-del-rec]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (!window.confirm(S().t("ft_confirm_delete_rec", S().getCurrentLang()))) return;
          const id = btn.getAttribute("data-del-rec");
          Store().deleteRecord(id);
          if (currentRecordId === id) startNewEstimate();
          renderSavedMiniList();
          renderProfileStrip(stripEl);
        });
      });
    }

    function renderAllCalculated() {
      renderExpenses();
      renderSummaryAndReport();
    }

    function loadRecordIntoForm(id) {
      const rec = Store().getRecordById(id);
      if (!rec) {
        showFeedback(saveFeedback, "error", S().t("ft_err_record_not_found", S().getCurrentLang()));
        return;
      }
      currentRecordId = rec.id;
      lastCalculationDate = rec.updatedAt || rec.createdAt || new Date().toISOString();
      // Ensure dropdown options exist before selecting saved values
      populateDropdowns();
      cropSel.value = rec.cropId || "";
      areaInput.value = rec.area !== undefined && rec.area !== null ? String(rec.area) : "";
      areaUnitSel.value = rec.areaUnit === "hectare" ? "hectare" : "acre";
      seasonSel.value = rec.season || "";
      prodInput.value = rec.expectedProduction !== undefined && rec.expectedProduction !== null ? String(rec.expectedProduction) : "";
      prodUnitSel.value = rec.productionUnit || "quintal";
      priceInput.value = rec.sellingPrice !== undefined && rec.sellingPrice !== null ? String(rec.sellingPrice) : "";
      notesInput.value = rec.notes || "";
      expenses = Array.isArray(rec.expenses)
        ? rec.expenses.map(function (e) { return Object.assign({}, e); })
        : [];
      hideFeedback(saveFeedback);
      resetExpenseForm();
      updateEditingBanner();
      populateDropdowns();
      renderAllCalculated();
      if (areaInput && typeof areaInput.focus === "function") areaInput.focus();
    }

    function startNewEstimate() {
      currentRecordId = null;
      lastCalculationDate = new Date().toISOString();
      cropSel.value = "";
      areaInput.value = "";
      areaUnitSel.value = "acre";
      seasonSel.value = "";
      prodInput.value = "";
      prodUnitSel.value = "quintal";
      priceInput.value = "";
      notesInput.value = "";
      expenses = [];
      // Clear ?edit= query parameter so page refresh starts fresh
      if (window.history && typeof window.history.replaceState === "function" && window.location.search) {
        window.history.replaceState({}, "", window.location.pathname);
      }
      resetExpenseForm();
      hideFeedback(saveFeedback);
      updateEditingBanner();
      populateDropdowns();
      renderAllCalculated();
    }

    function updateEditingBanner() {
      if (!editingBanner) return;
      const lang = S().getCurrentLang();
      if (currentRecordId) {
        editingBanner.style.display = "block";
        editingBanner.textContent = S().t("ft_editing_banner", lang).replace("{id}", currentRecordId);
      } else {
        editingBanner.style.display = "none";
      }
    }

    function commitExpenseEntry() {
      const lang = S().getCurrentLang();
      const check = Calc().validateExpenseEntry(
        expCatSel.value,
        expDescInput.value,
        expAmtInput.value
      );
      if (!check.valid) {
        showFeedback(expFeedback, "error", S().t(check.errorKey, lang));
        expAmtInput.focus();
        return false;
      }

      if (editingExpenseIndex >= 0) {
        expenses[editingExpenseIndex] = check.entry;
      } else {
        expenses.push(check.entry);
      }
      resetExpenseForm();
      renderAllCalculated();
      return true;
    }

    // Event bindings
    expAddBtn.addEventListener("click", commitExpenseEntry);

    // Pressing Enter inside expense fields commits the expense instead of submitting the whole estimate
    [expAmtInput, expDescInput].forEach(function (el) {
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          commitExpenseEntry();
        }
      });
    });

    // Live-preview expense edits inside the financial summary while editing a row
    [expCatSel, expDescInput, expAmtInput].forEach(function (el) {
      el.addEventListener("input", function () {
        if (editingExpenseIndex >= 0) renderSummaryAndReport();
      });
      el.addEventListener("change", function () {
        if (editingExpenseIndex >= 0) renderSummaryAndReport();
      });
    });

    expCancelBtn.addEventListener("click", function () {
      resetExpenseForm();
      renderSummaryAndReport();
    });

    [cropSel, areaInput, areaUnitSel, seasonSel, prodInput, prodUnitSel, priceInput, notesInput].forEach(function (el) {
      el.addEventListener("input", renderSummaryAndReport);
      el.addEventListener("change", renderSummaryAndReport);
    });

    calcForm.addEventListener("submit", function (e) {
      e.preventDefault();
      hideFeedback(saveFeedback);
      const lang = S().getCurrentLang();

      // If user edited an expense row (or typed an un-added expense amount) and clicked Update/Save directly,
      // validate & commit it automatically so their edited value is never silently lost!
      if (editingExpenseIndex >= 0) {
        if (!commitExpenseEntry()) return;
      } else if (String(expAmtInput.value || "").trim() !== "") {
        if (!commitExpenseEntry()) return;
      }

      const input = readCurrentInput();
      const check = Calc().validateEstimate(input);
      if (!check.valid) {
        showFeedback(saveFeedback, "error", S().t(check.errorKey, lang));
        return;
      }

      const wasEditing = Boolean(currentRecordId);
      const sum = Calc().computeSummary(input);
      const cropObj = crops.find(function (c) { return c.id === input.cropId; });
      const record = {
        id: currentRecordId,
        cropId: input.cropId,
        cropName: cropObj ? cropObj.name : { mr: input.cropId, en: input.cropId, hi: input.cropId },
        area: Calc().parseNumber(input.area),
        areaUnit: input.areaUnit,
        season: input.season,
        expenses: expenses.slice(),
        totalExpenses: sum.totalCost,
        expectedProduction: sum.expectedProduction,
        productionUnit: input.productionUnit,
        sellingPrice: sum.sellingPrice,
        expectedRevenue: sum.expectedRevenue,
        netProfit: sum.netProfit,
        profitMargin: sum.profitMargin,
        breakEvenPrice: sum.breakEvenPrice,
        notes: input.notes
      };

      const saved = Store().saveRecord(record);
      if (!saved) {
        showFeedback(saveFeedback, "error", S().t("ft_err_storage", lang));
        return;
      }

      currentRecordId = saved.id;
      lastCalculationDate = saved.updatedAt;
      updateEditingBanner();
      populateDropdowns();
      renderAllCalculated();
      renderSavedMiniList();
      renderProfileStrip(stripEl);
      showFeedback(
        saveFeedback,
        "success",
        S().t(wasEditing ? "ft_msg_record_updated" : "ft_msg_record_saved", lang)
      );
    });

    if (printBtn) {
      printBtn.addEventListener("click", function () {
        lastCalculationDate = new Date().toISOString();
        renderSummaryAndReport();
        window.print();
      });
    }

    if (newBtn) {
      newBtn.addEventListener("click", startNewEstimate);
    }

    // Initial render
    populateDropdowns();
    renderProfileStrip(stripEl);
    renderSavedMiniList();
    renderAllCalculated();

    // Check URL params (?edit=<id>&print=1)
    const params = new URLSearchParams(window.location.search);
    const editId = params.get("edit");
    if (editId) {
      loadRecordIntoForm(editId);
      if (params.get("print") === "1") {
        setTimeout(function () { window.print(); }, 350);
      }
    }

    document.addEventListener("shetisutra:langchange", function () {
      populateDropdowns();
      renderProfileStrip(stripEl);
      updateEditingBanner();
      renderSavedMiniList();
      renderAllCalculated();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initToolsHub();
    initDemoLogin();
    initDashboard();
    initCalculator();
  });
})();
