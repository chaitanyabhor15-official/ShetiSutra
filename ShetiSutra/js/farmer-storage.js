/* =========================================================
   ShetiSutra (शेतीसूत्र) - Safe LocalStorage Manager
   Stores ONLY non-sensitive demonstration data in the browser:
     - shetisutra_demo_profile : display name, village, district, state, lang
     - shetisutra_demo_records : saved farming estimate records
   Handles missing, invalid, or corrupted data gracefully.
   NO passwords, OTPs, Aadhaar, or backend sync.
   ========================================================= */

(function () {
  "use strict";

  const PROFILE_KEY = "shetisutra_demo_profile";
  const RECORDS_KEY = "shetisutra_demo_records";

  /**
   * Safely parse JSON from localStorage. Returns fallback if missing/corrupted.
   */
  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (err) {
      return fallback;
    }
  }

  /**
   * Safely write JSON to localStorage. Returns boolean success.
   */
  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Safely read demo farmer profile.
   */
  function getProfile() {
    const p = safeRead(PROFILE_KEY, null);
    if (!p || typeof p !== "object" || Array.isArray(p)) return null;
    if (!p.displayName || typeof p.displayName !== "string") return null;
    return {
      displayName: p.displayName.trim(),
      village: String(p.village || "").trim(),
      district: String(p.district || "").trim(),
      state: String(p.state || "").trim(),
      preferredLang: ["mr", "en", "hi"].includes(p.preferredLang) ? p.preferredLang : "mr",
      updatedAt: p.updatedAt || new Date().toISOString()
    };
  }

  /**
   * Save demo farmer profile (display info only — zero passwords).
   */
  function saveProfile(profile) {
    const clean = {
      displayName: String(profile.displayName || "").trim(),
      village: String(profile.village || "").trim(),
      district: String(profile.district || "").trim(),
      state: String(profile.state || "").trim(),
      preferredLang: ["mr", "en", "hi"].includes(profile.preferredLang)
        ? profile.preferredLang
        : "mr",
      updatedAt: new Date().toISOString()
    };
    if (!clean.displayName) return false;
    return safeWrite(PROFILE_KEY, clean);
  }

  /**
   * Log out from demo session (removes profile only; keeps calculation records).
   */
  function clearProfile() {
    try {
      localStorage.removeItem(PROFILE_KEY);
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Read and sanitize all saved farming calculation records.
   */
  function getRecords() {
    const list = safeRead(RECORDS_KEY, []);
    if (!Array.isArray(list)) return [];
    return list.filter(function (rec) {
      return (
        rec &&
        typeof rec === "object" &&
        typeof rec.id === "string" &&
        typeof rec.cropId === "string"
      );
    });
  }

  /**
   * Find a single saved record by ID.
   */
  function getRecordById(id) {
    if (!id) return null;
    return (
      getRecords().find(function (rec) {
        return rec.id === id;
      }) || null
    );
  }

  /**
   * Generate a readable unique demo record ID.
   */
  function generateId() {
    return "EST-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  /**
   * Create or update a farming estimate record safely.
   */
  function saveRecord(record) {
    const list = getRecords();
    const now = new Date().toISOString();
    let saved = null;

    if (record.id) {
      const idx = list.findIndex(function (r) {
        return r.id === record.id;
      });
      if (idx !== -1) {
        saved = Object.assign({}, list[idx], record, {
          updatedAt: now,
          createdAt: list[idx].createdAt || now
        });
        list[idx] = saved;
      }
    }

    if (!saved) {
      saved = Object.assign({}, record, {
        id: record.id || generateId(),
        createdAt: now,
        updatedAt: now
      });
      list.unshift(saved);
    }

    return safeWrite(RECORDS_KEY, list) ? saved : null;
  }

  /**
   * Delete one saved estimate record by ID.
   */
  function deleteRecord(id) {
    const next = getRecords().filter(function (r) {
      return r.id !== id;
    });
    return safeWrite(RECORDS_KEY, next);
  }

  /**
   * Remove ALL saved demo calculation records.
   */
  function clearAllRecords() {
    try {
      localStorage.removeItem(RECORDS_KEY);
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Remove BOTH demo profile and all saved demo records.
   */
  function clearAllDemoData() {
    clearProfile();
    clearAllRecords();
  }

  /**
   * Format numbers as Indian Rupees (₹) cleanly.
   */
  function formatINR(amount, lang) {
    const num = Number(amount);
    if (!Number.isFinite(num)) return "—";
    const locale = lang === "mr" ? "mr-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
        minimumFractionDigits: num % 1 === 0 ? 0 : 2
      }).format(num);
    } catch (err) {
      return "₹" + num.toFixed(2);
    }
  }

  /**
   * Format ISO date string nicely for the active language.
   */
  function formatDate(iso, lang) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    const locale = lang === "mr" ? "mr-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    try {
      return d.toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric"
      });
    } catch (err) {
      return d.toISOString().slice(0, 10);
    }
  }

  window.ShetiSutraStore = {
    PROFILE_KEY: PROFILE_KEY,
    RECORDS_KEY: RECORDS_KEY,
    getProfile: getProfile,
    saveProfile: saveProfile,
    clearProfile: clearProfile,
    getRecords: getRecords,
    getRecordById: getRecordById,
    saveRecord: saveRecord,
    deleteRecord: deleteRecord,
    clearAllRecords: clearAllRecords,
    clearAllDemoData: clearAllDemoData,
    formatINR: formatINR,
    formatDate: formatDate
  };
})();
