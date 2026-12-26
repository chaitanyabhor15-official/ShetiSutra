/* =========================================================
   ShetiSutra - Core JavaScript (main.js)
   Handles:
   1. Multilingual system (Marathi default, English, Hindi)
   2. LocalStorage language persistence across all 8 pages
   3. Mobile navigation drawer toggle
   4. Image error fallback handling
   5. JSON data loader helper for dynamic pages
   6. Back-to-top button
   ========================================================= */

(function () {
  "use strict";

  const STORAGE_KEY = "shetisutra_lang";
  const SUPPORTED_LANGS = ["mr", "en", "hi"];
  const DEFAULT_LANG = "mr";
  const FALLBACK_IMG = "assets/images/fallback-farm.svg";

  /**
   * Read saved language from LocalStorage (defaults to Marathi).
   */
  function getCurrentLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_LANGS.includes(saved)) {
        return saved;
      }
    } catch (err) {
      // Ignore storage errors (e.g. private browsing restrictions)
    }
    return DEFAULT_LANG;
  }

  /**
   * Look up a translation key in translations.js for the given language.
   */
  function t(key, lang) {
    const activeLang = lang || getCurrentLang();
    const dict = window.TRANSLATIONS || {};
    if (dict[activeLang] && dict[activeLang][key] !== undefined) {
      return dict[activeLang][key];
    }
    if (dict[DEFAULT_LANG] && dict[DEFAULT_LANG][key] !== undefined) {
      return dict[DEFAULT_LANG][key];
    }
    return key;
  }

  /**
   * Pick the localized string from a multilingual JSON object: { mr, en, hi }.
   */
  function pickLang(obj, lang) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    const activeLang = lang || getCurrentLang();
    return obj[activeLang] || obj[DEFAULT_LANG] || obj.en || "";
  }

  /**
   * Apply translations to all static HTML elements on the current page.
   */
  function applyTranslations(lang) {
    const activeLang = SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
    document.documentElement.lang = activeLang;

    // Update page <title> if a key is provided on <body>
    const titleKey = document.body.getAttribute("data-page-title");
    if (titleKey) {
      document.title = t(titleKey, activeLang) + " | ShetiSutra";
    }

    // Replace inner text for [data-i18n]
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      const text = t(key, activeLang);
      if (text !== key) {
        el.textContent = text;
      }
    });

    // Replace input placeholders for [data-i18n-placeholder]
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-placeholder");
      const text = t(key, activeLang);
      if (text !== key) {
        el.setAttribute("placeholder", text);
      }
    });

    // Replace aria-labels for [data-i18n-aria]
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-aria");
      const text = t(key, activeLang);
      if (text !== key) {
        el.setAttribute("aria-label", text);
      }
    });

    // Update active state on language buttons
    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      const isMatch = btn.getAttribute("data-lang") === activeLang;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });

    // Notify page-specific scripts to re-render dynamic content
    document.dispatchEvent(
      new CustomEvent("shetisutra:langchange", { detail: { lang: activeLang } })
    );
  }

  /**
   * Save selected language to LocalStorage and update page text.
   */
  function setLanguage(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (err) {
      // Ignore storage errors
    }
    applyTranslations(lang);
  }

  /**
   * Safe image fallback helper: attaches onerror handler to all images.
   */
  function setupImageFallbacks(scope) {
    const root = scope || document;
    root.querySelectorAll("img").forEach(function (img) {
      if (img.dataset.fallbackBound === "true") return;
      img.dataset.fallbackBound = "true";
      img.addEventListener("error", function () {
        if (img.getAttribute("src") !== FALLBACK_IMG) {
          img.setAttribute("src", FALLBACK_IMG);
        }
      });
    });
  }

  /**
   * Highlight active navigation link based on current HTML filename.
   */
  function highlightActiveNav() {
    const path = window.location.pathname.split("/").pop() || "index.html";
    const farmerToolPages = [
      "farmer-tools.html",
      "farmer-login.html",
      "farmer-dashboard.html",
      "farming-calculator.html",
      "crop-health.html",
      "disease-guide.html",
      "disease-details.html",
      "field-observation.html",
      "crop-maintenance.html",
      "crop-calendar.html",
      "crop-maintenance-details.html",
      "soil-water-yield.html"
    ];
    document.querySelectorAll(".nav-menu a, .mobile-nav a").forEach(function (link) {
      const href = link.getAttribute("href");
      const isDirect = href === path || (path === "" && href === "index.html");
      const isToolsChild = href === "farmer-tools.html" && farmerToolPages.includes(path);
      const isActive = isDirect || isToolsChild;
      link.classList.toggle("active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  /**
   * Setup mobile hamburger menu drawer toggle (supports Escape & outside click).
   */
  function setupMobileMenu() {
    const toggleBtn = document.getElementById("menuToggle");
    const mobileNav = document.getElementById("mobileNav");
    const header = document.querySelector(".site-header");
    if (!toggleBtn || !mobileNav) return;

    function closeMenu(returnFocus) {
      if (!mobileNav.classList.contains("open")) return;
      mobileNav.classList.remove("open");
      toggleBtn.setAttribute("aria-expanded", "false");
      toggleBtn.textContent = "☰";
      if (returnFocus) toggleBtn.focus();
    }

    toggleBtn.addEventListener("click", function () {
      const isOpen = mobileNav.classList.toggle("open");
      toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      toggleBtn.textContent = isOpen ? "✕" : "☰";
    });

    // Close mobile menu when a link is clicked
    mobileNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        closeMenu(false);
      });
    });

    // Close mobile menu on Escape key
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeMenu(true);
      }
    });

    // Close mobile menu when clicking outside the header
    document.addEventListener("click", function (e) {
      if (header && !header.contains(e.target)) {
        closeMenu(false);
      }
    });
  }

  /**
   * Add subtle shadow elevation to sticky header when scrolled.
   */
  function setupHeaderScroll() {
    const header = document.querySelector(".site-header");
    if (!header) return;

    function updateHeader() {
      header.classList.toggle("scrolled", window.scrollY > 12);
    }

    window.addEventListener("scroll", updateHeader, { passive: true });
    updateHeader();
  }

  /**
   * Setup floating Back-to-Top button.
   */
  function setupBackToTop() {
    const btn = document.getElementById("backToTop");
    if (!btn) return;

    window.addEventListener(
      "scroll",
      function () {
        btn.classList.toggle("visible", window.scrollY > 360);
      },
      { passive: true }
    );

    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /**
   * Fetch JSON file from data/ folder cleanly.
   * Works seamlessly on GitHub Pages and local HTTP servers.
   */
  async function loadJSON(path) {
    const response = await fetch(path, { cache: "no-cache" });
    if (!response.ok) {
      throw new Error("Could not load " + path + " (status " + response.status + ")");
    }
    return response.json();
  }

  /**
   * Simple HTML escape helper to keep rendered strings safe.
   */
  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  // Expose helper object globally for other simple vanilla JS files
  window.ShetiSutra = {
    getCurrentLang: getCurrentLang,
    setLanguage: setLanguage,
    t: t,
    pickLang: pickLang,
    loadJSON: loadJSON,
    setupImageFallbacks: setupImageFallbacks,
    escapeHtml: escapeHtml,
    FALLBACK_IMG: FALLBACK_IMG
  };

  // Run common setup when DOM is ready
  document.addEventListener("DOMContentLoaded", function () {
    // Bind language buttons
    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setLanguage(btn.getAttribute("data-lang"));
      });
    });

    highlightActiveNav();
    setupMobileMenu();
    setupHeaderScroll();
    setupBackToTop();
    setupImageFallbacks(document);
    applyTranslations(getCurrentLang());
  });
})();
