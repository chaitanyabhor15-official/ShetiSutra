/* =========================================================
   ShetiSutra (शेतीसूत्र) - Stage 5C Crop Maintenance Module
   Supports:
     1. crop-maintenance.html (Dashboard, crop selector, status board)
     2. crop-calendar.html (Sowing-date timeline & activity tracker)
     3. crop-maintenance-details.html?crop=<id> (Stage & care guide)
   Stores ONLY non-sensitive local browser data in localStorage:
     - shetisutra_maintenance_activities
     - shetisutra_maintenance_plans
   No passwords, no backend sync.
   ========================================================= */

(function () {
  "use strict";

  const ACT_KEY = "shetisutra_maintenance_activities";
  const PLAN_KEY = "shetisutra_maintenance_plans";

  const S = function () { return window.ShetiSutra; };
  const esc = function (v) { return S().escapeHtml(v); };

  const TYPE_ICONS = {
    land_prep: "🌱",
    irrigation: "💧",
    nutrient: "🧪",
    weeding: "🌿",
    inspection: "🔍",
    harvest: "🌾",
    other: "📋"
  };

  /* ---------------- Safe localStorage Helpers ---------------- */
  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (err) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function getActivities() {
    const list = safeRead(ACT_KEY, []);
    return Array.isArray(list) ? list.filter(function (a) { return a && typeof a.id === "string"; }) : [];
  }

  function saveActivities(list) {
    return safeWrite(ACT_KEY, list);
  }

  function getPlans() {
    const p = safeRead(PLAN_KEY, {});
    return p && typeof p === "object" && !Array.isArray(p) ? p : {};
  }

  function savePlan(cropId, sowingDate) {
    const plans = getPlans();
    plans[cropId] = sowingDate;
    return safeWrite(PLAN_KEY, plans);
  }

  function genId() {
    return "ACT-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 5).toUpperCase();
  }

  /* ---------------- Date Helpers ---------------- */
  function todayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function addDays(isoDate, days) {
    const base = isoDate ? new Date(isoDate + "T00:00:00") : new Date();
    if (Number.isNaN(base.getTime())) return todayISO();
    base.setDate(base.getDate() + Number(days || 0));
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, "0");
    const d = String(base.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function getStatus(activity) {
    if (activity.completed) return "completed";
    const t = todayISO();
    if (!activity.dueDate) return "pending";
    if (activity.dueDate < t) return "overdue";
    if (activity.dueDate === t) return "today";
    return "pending";
  }

  function formatStamp(isoDate, lang) {
    if (!isoDate) return { day: "—", mon: "" };
    const d = new Date(isoDate + "T00:00:00");
    if (Number.isNaN(d.getTime())) return { day: "—", mon: "" };
    const locale = lang === "mr" ? "mr-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    try {
      return {
        day: String(d.getDate()),
        mon: d.toLocaleDateString(locale, { month: "short" })
      };
    } catch (err) {
      return { day: String(d.getDate()), mon: isoDate.slice(5, 7) };
    }
  }

  /* ---------------- Data Loading ---------------- */
  async function loadAllData() {
    const res = await Promise.all([
      S().loadJSON("data/maintenance.json"),
      S().loadJSON("data/crops.json").catch(function () { return []; })
    ]);
    return {
      maint: res[0] || { crops: [], activities: [] },
      crops: Array.isArray(res[1]) ? res[1] : []
    };
  }

  function getCropName(cropId, crops, lang) {
    const found = crops.find(function (c) { return c.id === cropId; });
    return found ? S().pickLang(found.name, lang) : cropId;
  }

  function typeLabel(type, lang) {
    return S().t("cm_type_" + type, lang);
  }

  function statusLabel(status, lang) {
    const map = {
      completed: "✓ " + S().t("cm_status_completed", lang),
      pending: "◷ " + S().t("cm_status_pending", lang),
      overdue: "⚠ " + S().t("cm_status_overdue", lang),
      today: "★ " + S().t("cm_status_today", lang)
    };
    return map[status] || status;
  }

  /* ---------------- Shared Render Helpers ---------------- */
  function renderStats(container, activities, lang) {
    if (!container) return;
    const total = activities.length;
    let completed = 0, pending = 0, overdue = 0;
    activities.forEach(function (a) {
      const st = getStatus(a);
      if (st === "completed") completed++;
      else if (st === "overdue") overdue++;
      else pending++;
    });

    container.innerHTML =
      '<div class="cm-stat-tile">' +
        '<span class="cm-stat-label">📋 ' + esc(S().t("cm_stat_total", lang)) + '</span>' +
        '<strong class="cm-stat-num">' + total + '</strong>' +
      '</div>' +
      '<div class="cm-stat-tile completed">' +
        '<span class="cm-stat-label">✓ ' + esc(S().t("cm_status_completed", lang)) + '</span>' +
        '<strong class="cm-stat-num">' + completed + '</strong>' +
      '</div>' +
      '<div class="cm-stat-tile pending">' +
        '<span class="cm-stat-label">◷ ' + esc(S().t("cm_status_pending", lang)) + '</span>' +
        '<strong class="cm-stat-num">' + pending + '</strong>' +
      '</div>' +
      '<div class="cm-stat-tile overdue">' +
        '<span class="cm-stat-label">⚠ ' + esc(S().t("cm_status_overdue", lang)) + '</span>' +
        '<strong class="cm-stat-num">' + overdue + '</strong>' +
      '</div>';
  }

  function renderActivityCard(act, crops, lang, opts) {
    const st = getStatus(act);
    const stamp = formatStamp(act.dueDate, lang);
    const cropLabel = getCropName(act.cropId, crops, lang);
    const icon = TYPE_ICONS[act.activityType] || "📋";
    const isCompleted = st === "completed";
    const cardCls = "cm-activity-card" + (isCompleted ? " is-completed" : st === "overdue" ? " is-overdue" : st === "today" ? " is-today" : "");
    const noteHtml = act.notes ? '<div class="cm-activity-note"><strong>' + esc(S().t("cm_label_notes", lang)) + ':</strong> ' + esc(act.notes) + '</div>' : "";
    const actionsHtml = (opts && opts.showActions)
      ? '<div class="cm-activity-actions">' +
          '<button type="button" class="btn btn-sm ' + (isCompleted ? "btn-outline" : "btn-primary") + '" data-cm-toggle="' + esc(act.id) + '">' +
            esc(isCompleted ? S().t("cm_btn_mark_pending", lang) : S().t("cm_btn_mark_done", lang)) +
          '</button>' +
          '<button type="button" class="btn btn-outline btn-sm" data-cm-edit="' + esc(act.id) + '">' + esc(S().t("ft_btn_edit", lang)) + '</button>' +
          '<button type="button" class="btn btn-danger-outline btn-sm" data-cm-delete="' + esc(act.id) + '">' + esc(S().t("ft_btn_delete", lang)) + '</button>' +
          (act.activityType === "inspection"
            ? '<a class="btn btn-gold btn-sm" href="disease-guide.html?crop=' + encodeURIComponent(act.cropId) + '">' + esc(S().t("ch_nav_hub", lang)) + ' →</a>'
            : "") +
        '</div>'
      : "";

    return (
      '<article class="' + cardCls + '">' +
        '<div class="cm-date-stamp">' +
          '<span class="cm-date-day">' + esc(stamp.day) + '</span>' +
          '<span class="cm-date-mon">' + esc(stamp.mon) + '</span>' +
        '</div>' +
        '<div class="cm-activity-body">' +
          '<div class="cm-activity-top">' +
            '<span class="cm-type-pill cm-type-' + esc(act.activityType || "other") + '">' + icon + ' ' + esc(typeLabel(act.activityType || "other", lang)) + '</span>' +
            '<span class="cm-status-badge cm-status-' + st + '">' + esc(statusLabel(st, lang)) + '</span>' +
            '<span class="badge">' + esc(cropLabel) + '</span>' +
          '</div>' +
          '<h3 class="cm-activity-title">' + esc(act.title) + '</h3>' +
          (act.description ? '<p class="cm-activity-desc">' + esc(act.description) + '</p>' : "") +
          noteHtml +
          actionsHtml +
        '</div>' +
      '</article>'
    );
  }

  function renderProfileStrip(el, lang) {
    if (!el || !window.ShetiSutraStore) return;
    const profile = window.ShetiSutraStore.getProfile();
    if (!profile) {
      el.innerHTML =
        '<div class="profile-strip-info"><span class="avatar-circle" aria-hidden="true">🌾</span>' +
        '<div><div class="profile-strip-name">' + esc(S().t("ft_guest_title", lang)) + '</div>' +
        '<div class="profile-strip-meta">' + esc(S().t("cm_local_note", lang)) + '</div></div></div>' +
        '<div class="profile-strip-actions"><a href="farmer-login.html" class="btn btn-outline btn-sm">' + esc(S().t("ft_btn_enter_demo", lang)) + '</a></div>';
      return;
    }
    const loc = [profile.village, profile.district].filter(Boolean).join(", ");
    el.innerHTML =
      '<div class="profile-strip-info"><span class="avatar-circle" aria-hidden="true">' + esc(profile.displayName.charAt(0).toUpperCase()) + '</span>' +
      '<div><div class="profile-strip-name">' + esc(profile.displayName) + '</div>' +
      '<div class="profile-strip-meta">' + esc(loc || S().t("ft_demo_badge", lang)) + '</div></div></div>' +
      '<div class="profile-strip-actions"><a href="crop-calendar.html" class="btn btn-primary btn-sm">' + esc(S().t("cm_nav_calendar", lang)) + '</a></div>';
  }

  /* ---------------- 1. Hub Page (crop-maintenance.html) ---------------- */
  async function initHub() {
    const statsEl = document.getElementById("cmHubStats");
    const gridEl = document.getElementById("cmCropGrid");
    const todayEl = document.getElementById("cmTodayList");
    const upcomingEl = document.getElementById("cmUpcomingList");
    const stripEl = document.getElementById("cmProfileStrip");
    if (!gridEl) return;

    let data = { maint: { crops: [], activities: [] }, crops: [] };
    let loaded = false;

    function render() {
      const lang = S().getCurrentLang();
      renderProfileStrip(stripEl, lang);
      const acts = getActivities().sort(function (a, b) {
        return (a.dueDate || "").localeCompare(b.dueDate || "");
      });
      renderStats(statsEl, acts, lang);

      const tISO = todayISO();
      const todayItems = acts.filter(function (a) { return !a.completed && a.dueDate === tISO; });
      const upItems = acts.filter(function (a) { return !a.completed && (!a.dueDate || a.dueDate !== tISO); }).slice(0, 4);

      if (todayEl) {
        todayEl.innerHTML = todayItems.length
          ? todayItems.map(function (a) { return renderActivityCard(a, data.crops, lang, { showActions: false }); }).join("")
          : '<div class="empty-state"><p>' + esc(S().t("cm_empty_today", lang)) + '</p><a href="crop-calendar.html" class="btn btn-primary btn-sm">' + esc(S().t("cm_btn_open_calendar", lang)) + '</a></div>';
      }

      if (upcomingEl) {
        upcomingEl.innerHTML = upItems.length
          ? upItems.map(function (a) { return renderActivityCard(a, data.crops, lang, { showActions: false }); }).join("")
          : '<div class="empty-state"><p>' + esc(S().t("cm_empty_upcoming", lang)) + '</p><a href="crop-calendar.html" class="btn btn-outline btn-sm">' + esc(S().t("cm_btn_add_activity", lang)) + '</a></div>';
      }

      if (!loaded) return;
      gridEl.innerHTML = data.maint.crops.map(function (mc) {
        const cropObj = data.crops.find(function (c) { return c.id === mc.cropId; });
        const name = cropObj ? S().pickLang(cropObj.name, lang) : mc.cropId;
        const summary = cropObj ? S().pickLang(cropObj.summary, lang) : S().pickLang(mc.cycleNote, lang);
        const stageCount = (mc.stages || []).length;
        return (
          '<article class="cm-crop-card">' +
            '<div class="cm-crop-img-wrap">' +
              '<img src="' + esc(mc.image || "assets/images/fallback-farm.svg") + '" alt="' + esc(name) + '" loading="lazy">' +
              '<span class="cm-crop-stage-pill">' + stageCount + ' ' + esc(S().t("cm_stages_short", lang)) + '</span>' +
            '</div>' +
            '<div class="cm-crop-body">' +
              '<h3>' + esc(name) + '</h3>' +
              '<p>' + esc(summary) + '</p>' +
              '<div class="cm-crop-actions">' +
                '<a href="crop-calendar.html?crop=' + encodeURIComponent(mc.cropId) + '" class="btn btn-primary btn-sm">' + esc(S().t("cm_btn_schedule", lang)) + '</a>' +
                '<a href="crop-maintenance-details.html?crop=' + encodeURIComponent(mc.cropId) + '" class="btn btn-outline btn-sm">' + esc(S().t("btn_view_details", lang)) + '</a>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join("");
      S().setupImageFallbacks(gridEl);
    }

    document.addEventListener("shetisutra:langchange", render);
    render();
    try {
      data = await loadAllData();
      loaded = true;
      render();
    } catch (err) {
      gridEl.innerHTML = '<div class="empty-state"><p>' + esc(S().t("cm_load_error", S().getCurrentLang())) + '</p></div>';
    }
  }

  /* ---------------- 2. Calendar & Tracker (crop-calendar.html) ---------------- */
  async function initCalendar() {
    const cropSel = document.getElementById("cmCalCrop");
    const sowingInput = document.getElementById("cmSowingDate");
    const loadPlanBtn = document.getElementById("cmLoadPlanBtn");
    const timelineEl = document.getElementById("cmCalTimeline");
    const statsEl = document.getElementById("cmCalStats");
    const listEl = document.getElementById("cmTrackerList");
    const filterCrop = document.getElementById("cmFilterCrop");
    const filterStatus = document.getElementById("cmFilterStatus");
    const form = document.getElementById("cmActivityForm");
    const msgEl = document.getElementById("cmFormMsg");
    if (!cropSel || !form) return;

    const params = new URLSearchParams(window.location.search);
    let data = { maint: { crops: [], activities: [] }, crops: [] };
    let loaded = false;
    let selectedCrop = params.get("crop") || "onion";
    let editingId = null;

    function showMsg(text, isErr) {
      if (!msgEl) return;
      msgEl.textContent = text;
      msgEl.className = "form-alert " + (isErr ? "error" : "success");
      msgEl.style.display = "block";
      setTimeout(function () { msgEl.style.display = "none"; }, 4000);
    }

    function populateSelects(lang) {
      const opts = data.maint.crops.map(function (mc) {
        return '<option value="' + esc(mc.cropId) + '">' + esc(getCropName(mc.cropId, data.crops, lang)) + '</option>';
      }).join("");
      cropSel.innerHTML = opts;
      cropSel.value = data.maint.crops.some(function (c) { return c.cropId === selectedCrop; }) ? selectedCrop : (data.maint.crops[0] ? data.maint.crops[0].cropId : "onion");
      selectedCrop = cropSel.value;

      const actCrop = document.getElementById("cmActCrop");
      if (actCrop) {
        const cur = actCrop.value || selectedCrop;
        actCrop.innerHTML = opts;
        actCrop.value = cur;
      }

      if (filterCrop) {
        const fc = filterCrop.value || "all";
        filterCrop.innerHTML = '<option value="all">' + esc(S().t("ch_filter_all_crops", lang)) + '</option>' + opts;
        filterCrop.value = fc;
      }

      const typeSel = document.getElementById("cmActType");
      if (typeSel) {
        const tv = typeSel.value || "irrigation";
        const types = ["land_prep", "irrigation", "nutrient", "weeding", "inspection", "harvest", "other"];
        typeSel.innerHTML = types.map(function (tp) {
          return '<option value="' + tp + '">' + esc((TYPE_ICONS[tp] || "") + " " + typeLabel(tp, lang)) + '</option>';
        }).join("");
        typeSel.value = tv;
      }

      if (filterStatus) {
        const fs = filterStatus.value || "all";
        filterStatus.innerHTML =
          '<option value="all">' + esc(S().t("filter_all", lang)) + '</option>' +
          '<option value="pending">' + esc(S().t("cm_status_pending", lang)) + '</option>' +
          '<option value="today">' + esc(S().t("cm_status_today", lang)) + '</option>' +
          '<option value="overdue">' + esc(S().t("cm_status_overdue", lang)) + '</option>' +
          '<option value="completed">' + esc(S().t("cm_status_completed", lang)) + '</option>';
        filterStatus.value = fs;
      }
    }

    function renderTimeline(lang) {
      if (!timelineEl || !loaded) return;
      const mc = data.maint.crops.find(function (c) { return c.cropId === selectedCrop; });
      if (!mc) return;
      const sow = sowingInput && sowingInput.value ? sowingInput.value : todayISO();
      const stageActs = data.maint.activities.filter(function (a) { return a.cropId === selectedCrop; });

      timelineEl.innerHTML = (mc.stages || []).map(function (st) {
        const estDate = addDays(sow, st.offsetDays || 0);
        const relActs = stageActs.filter(function (a) { return a.stageId === st.id; });
        const actHtml = relActs.map(function (ra) {
          return '<span class="cm-type-pill cm-type-' + esc(ra.activityType) + '">' + (TYPE_ICONS[ra.activityType] || "") + ' ' + esc(S().pickLang(ra.name, lang)) + '</span>';
        }).join(" ");
        return (
          '<article class="cm-stage-item">' +
            '<span class="cm-stage-node">' + st.order + '</span>' +
            '<img class="cm-stage-photo" src="' + esc(st.photo || mc.image || "assets/images/fallback-farm.svg") + '" alt="' + esc(S().pickLang(st.name, lang)) + '" loading="lazy">' +
            '<div class="cm-stage-content">' +
              '<div class="cm-stage-head">' +
                '<h3 class="cm-stage-title">' + esc(S().pickLang(st.name, lang)) + '</h3>' +
                '<span class="cm-stage-duration">' + esc(estDate) + ' • ' + esc(S().pickLang(st.duration, lang)) + '</span>' +
              '</div>' +
              '<div class="cm-stage-precaution">' + esc(S().pickLang(st.precaution, lang)) + '</div>' +
              '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + actHtml + '</div>' +
            '</div>' +
          '</article>'
        );
      }).join("");
      S().setupImageFallbacks(timelineEl);
    }

    function renderTracker(lang) {
      const all = getActivities().sort(function (a, b) { return (a.dueDate || "").localeCompare(b.dueDate || ""); });
      renderStats(statsEl, all, lang);
      if (!listEl) return;

      const fc = filterCrop ? filterCrop.value : "all";
      const fs = filterStatus ? filterStatus.value : "all";
      const filtered = all.filter(function (a) {
        if (fc !== "all" && a.cropId !== fc) return false;
        if (fs !== "all" && getStatus(a) !== fs) return false;
        return true;
      });

      listEl.innerHTML = filtered.length
        ? filtered.map(function (a) { return renderActivityCard(a, data.crops, lang, { showActions: true }); }).join("")
        : '<div class="empty-state"><p>' + esc(S().t("cm_empty_tracker", lang)) + '</p></div>';
    }

    function renderAll() {
      const lang = S().getCurrentLang();
      if (loaded) populateSelects(lang);
      renderTimeline(lang);
      renderTracker(lang);
      const submitBtn = document.getElementById("cmActSubmitBtn");
      if (submitBtn) submitBtn.textContent = S().t(editingId ? "cm_btn_update_act" : "cm_btn_add_activity", lang);
    }

    cropSel.addEventListener("change", function () {
      selectedCrop = cropSel.value;
      const savedPlans = getPlans();
      if (sowingInput) sowingInput.value = savedPlans[selectedCrop] || todayISO();
      const actCrop = document.getElementById("cmActCrop");
      if (actCrop) actCrop.value = selectedCrop;
      renderTimeline(S().getCurrentLang());
    });

    if (sowingInput) {
      sowingInput.addEventListener("change", function () {
        savePlan(selectedCrop, sowingInput.value);
        renderTimeline(S().getCurrentLang());
      });
    }

    if (loadPlanBtn) {
      loadPlanBtn.addEventListener("click", function () {
        const lang = S().getCurrentLang();
        const sow = sowingInput && sowingInput.value ? sowingInput.value : todayISO();
        savePlan(selectedCrop, sow);
        const existing = getActivities();
        const templateActs = data.maint.activities.filter(function (a) { return a.cropId === selectedCrop; });
        let added = 0;
        templateActs.forEach(function (ta) {
          const tplKey = selectedCrop + ":" + ta.id;
          if (existing.some(function (e) { return e.templateKey === tplKey; })) return;
          existing.push({
            id: genId(),
            templateKey: tplKey,
            cropId: selectedCrop,
            activityType: ta.activityType,
            title: S().pickLang(ta.name, lang),
            description: S().pickLang(ta.instructions, lang),
            dueDate: addDays(sow, ta.offsetDays || 0),
            notes: "",
            completed: false
          });
          added++;
        });
        saveActivities(existing);
        renderTracker(lang);
        showMsg(added > 0 ? S().t("cm_msg_plan_added", lang).replace("{n}", String(added)) : S().t("cm_msg_plan_exists", lang), false);
      });
    }

    if (filterCrop) filterCrop.addEventListener("change", function () { renderTracker(S().getCurrentLang()); });
    if (filterStatus) filterStatus.addEventListener("change", function () { renderTracker(S().getCurrentLang()); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const lang = S().getCurrentLang();
      const title = (document.getElementById("cmActTitle").value || "").trim();
      const cropId = document.getElementById("cmActCrop").value || selectedCrop;
      const activityType = document.getElementById("cmActType").value || "other";
      const dueDate = document.getElementById("cmActDate").value || todayISO();
      const notes = (document.getElementById("cmActNotes").value || "").trim();

      if (!title) {
        showMsg(S().t("cm_err_title", lang), true);
        return;
      }

      const list = getActivities();
      if (editingId) {
        const idx = list.findIndex(function (a) { return a.id === editingId; });
        if (idx !== -1) {
          list[idx] = Object.assign({}, list[idx], { cropId: cropId, activityType: activityType, title: title, dueDate: dueDate, notes: notes });
        }
        editingId = null;
        showMsg(S().t("cm_msg_act_updated", lang), false);
      } else {
        list.unshift({
          id: genId(),
          cropId: cropId,
          activityType: activityType,
          title: title,
          description: "",
          dueDate: dueDate,
          notes: notes,
          completed: false
        });
        showMsg(S().t("cm_msg_act_added", lang), false);
      }
      saveActivities(list);
      form.reset();
      document.getElementById("cmActDate").value = todayISO();
      renderAll();
    });

    const cancelEditBtn = document.getElementById("cmActCancelBtn");
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener("click", function () {
        editingId = null;
        form.reset();
        document.getElementById("cmActDate").value = todayISO();
        cancelEditBtn.style.display = "none";
        renderAll();
      });
    }

    if (listEl) {
      listEl.addEventListener("click", function (e) {
        const lang = S().getCurrentLang();
        const tgl = e.target.closest("[data-cm-toggle]");
        const del = e.target.closest("[data-cm-delete]");
        const edt = e.target.closest("[data-cm-edit]");
        if (tgl) {
          const id = tgl.getAttribute("data-cm-toggle");
          const list = getActivities();
          const item = list.find(function (a) { return a.id === id; });
          if (item) item.completed = !item.completed;
          saveActivities(list);
          renderTracker(lang);
        } else if (del) {
          if (!window.confirm(S().t("cm_confirm_delete", lang))) return;
          const id = del.getAttribute("data-cm-delete");
          saveActivities(getActivities().filter(function (a) { return a.id !== id; }));
          renderTracker(lang);
        } else if (edt) {
          const id = edt.getAttribute("data-cm-edit");
          const item = getActivities().find(function (a) { return a.id === id; });
          if (!item) return;
          editingId = item.id;
          document.getElementById("cmActTitle").value = item.title;
          document.getElementById("cmActCrop").value = item.cropId;
          document.getElementById("cmActType").value = item.activityType;
          document.getElementById("cmActDate").value = item.dueDate || todayISO();
          document.getElementById("cmActNotes").value = item.notes || "";
          if (cancelEditBtn) cancelEditBtn.style.display = "inline-flex";
          renderAll();
          form.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    }

    document.addEventListener("shetisutra:langchange", renderAll);
    try {
      data = await loadAllData();
      loaded = true;
      const savedPlans = getPlans();
      if (sowingInput) sowingInput.value = savedPlans[selectedCrop] || todayISO();
      const actDate = document.getElementById("cmActDate");
      if (actDate && !actDate.value) actDate.value = todayISO();
      renderAll();
    } catch (err) {
      if (timelineEl) timelineEl.innerHTML = '<div class="empty-state"><p>' + esc(S().t("cm_load_error", S().getCurrentLang())) + '</p></div>';
    }
  }

  /* ---------------- 3. Crop Details (crop-maintenance-details.html) ---------------- */
  async function initDetails() {
    const root = document.getElementById("cmDetailsRoot");
    const heroImg = document.getElementById("cmDetailHeroImg");
    const heroTitle = document.getElementById("cmDetailHeroTitle");
    const heroDesc = document.getElementById("cmDetailHeroDesc");
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const cropId = params.get("crop") || "";
    let data = { maint: { crops: [], activities: [] }, crops: [] };
    let loaded = false;

    function render() {
      const lang = S().getCurrentLang();
      if (!loaded) return;
      const mc = data.maint.crops.find(function (c) { return c.cropId === cropId; });
      if (!mc) {
        root.innerHTML =
          '<div class="empty-state">' +
            '<p><strong>' + esc(S().t("cm_not_found_t", lang)) + '</strong></p>' +
            '<p>' + esc(S().t("cm_not_found_d", lang)) + '</p>' +
            '<a href="crop-maintenance.html" class="btn btn-primary btn-sm">' + esc(S().t("cm_btn_back_hub", lang)) + '</a>' +
          '</div>';
        return;
      }

      const cropObj = data.crops.find(function (c) { return c.id === mc.cropId; });
      const cropName = cropObj ? S().pickLang(cropObj.name, lang) : mc.cropId;
      if (heroImg) { heroImg.src = mc.image || "assets/images/fallback-farm.svg"; heroImg.alt = cropName; }
      if (heroTitle) heroTitle.textContent = cropName + " — " + S().t("cm_nav_hub", lang);
      if (heroDesc) heroDesc.textContent = S().pickLang(mc.cycleNote, lang);

      const stageActs = data.maint.activities.filter(function (a) { return a.cropId === mc.cropId; });
      const stagesHtml = (mc.stages || []).map(function (st) {
        const rel = stageActs.filter(function (a) { return a.stageId === st.id; });
        const listHtml = rel.map(function (ra) {
          return '<li><strong>' + esc((TYPE_ICONS[ra.activityType] || "") + " " + S().pickLang(ra.name, lang)) + '</strong> (' + esc(S().pickLang(ra.timing, lang)) + '): ' + esc(S().pickLang(ra.instructions, lang)) + '</li>';
        }).join("");
        return (
          '<article class="cm-stage-item">' +
            '<span class="cm-stage-node">' + st.order + '</span>' +
            '<img class="cm-stage-photo" src="' + esc(st.photo || mc.image || "assets/images/fallback-farm.svg") + '" alt="' + esc(S().pickLang(st.name, lang)) + '" loading="lazy">' +
            '<div class="cm-stage-content">' +
              '<div class="cm-stage-head">' +
                '<h3 class="cm-stage-title">' + esc(S().pickLang(st.name, lang)) + '</h3>' +
                '<span class="cm-stage-duration">' + esc(S().pickLang(st.duration, lang)) + '</span>' +
              '</div>' +
              '<div class="cm-stage-precaution">' + esc(S().pickLang(st.precaution, lang)) + '</div>' +
              (listHtml ? '<ul class="check-list">' + listHtml + '</ul>' : "") +
            '</div>' +
          '</article>'
        );
      }).join("");

      root.innerHTML =
        '<div class="notice-banner notice-info">' +
          '<strong>' + esc(S().t("cm_disclaimer_title", lang)) + '</strong> ' +
          esc(S().t("cm_timing_disclaimer", lang)) +
        '</div>' +

        '<div class="form-actions mb-3">' +
          '<a href="crop-calendar.html?crop=' + encodeURIComponent(mc.cropId) + '" class="btn btn-primary btn-sm">📅 ' + esc(S().t("cm_btn_schedule", lang)) + '</a>' +
          '<a href="disease-guide.html?crop=' + encodeURIComponent(mc.cropId) + '" class="btn btn-gold btn-sm">🛡️ ' + esc(S().t("cm_link_crop_health", lang)) + '</a>' +
          '<a href="crop-maintenance.html" class="btn btn-outline btn-sm">← ' + esc(S().t("cm_btn_back_hub", lang)) + '</a>' +
        '</div>' +

        '<h2 class="section-title mb-2">' + esc(S().t("cm_sec_timeline", lang)) + '</h2>' +
        '<div class="cm-timeline">' + stagesHtml + '</div>' +

        '<div class="cm-guidance-grid">' +
          '<section class="cm-guidance-card irrigation"><h3>💧 ' + esc(S().t("cm_sec_irrigation", lang)) + '</h3><p>' + esc(S().pickLang(mc.guidance.irrigation, lang)) + '</p></section>' +
          '<section class="cm-guidance-card nutrients"><h3>🧪 ' + esc(S().t("cm_sec_nutrients", lang)) + '</h3><p>' + esc(S().pickLang(mc.guidance.nutrients, lang)) + '</p></section>' +
          '<section class="cm-guidance-card weeds"><h3>🌿 ' + esc(S().t("cm_sec_weeds", lang)) + '</h3><p>' + esc(S().pickLang(mc.guidance.weeds, lang)) + '</p></section>' +
          '<section class="cm-guidance-card harvest"><h3>🌾 ' + esc(S().t("cm_sec_harvest", lang)) + '</h3><p>' + esc(S().pickLang(mc.guidance.harvest, lang)) + '</p></section>' +
        '</div>' +

        '<div class="advisory-banner">' +
          '<strong>🛡️ ' + esc(S().t("cm_health_cross_t", lang)) + '</strong> ' +
          esc(S().t("cm_health_cross_d", lang)) +
          ' <a href="field-observation.html" class="btn btn-outline btn-sm" style="margin-left:8px;">' + esc(S().t("ch_nav_obs", lang)) + ' →</a>' +
        '</div>';
      S().setupImageFallbacks(root);
    }

    document.addEventListener("shetisutra:langchange", render);
    try {
      data = await loadAllData();
      loaded = true;
      render();
    } catch (err) {
      root.innerHTML = '<div class="empty-state"><p>' + esc(S().t("cm_load_error", S().getCurrentLang())) + '</p></div>';
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHub();
    initCalendar();
    initDetails();
  });
})();
