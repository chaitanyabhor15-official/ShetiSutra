/* =========================================================
   ShetiSutra (शेतीसूत्र) - Search & Filter Utility (search.js)
   Simple reusable filtering helper with reset support for
   crops, government schemes, and market price tables.
   ========================================================= */

window.ShetiSutraSearch = {
  /**
   * Bind a search input and category filter buttons.
   * Whenever either changes, onFilter(query, category) is called.
   */
  initFilterControls: function (options) {
    const searchInput = options.searchInputId
      ? document.getElementById(options.searchInputId)
      : null;
    const filterButtons = options.filterSelector
      ? document.querySelectorAll(options.filterSelector)
      : [];
    const onFilter = options.onFilter;

    let currentQuery = "";
    let currentCategory = "all";

    function syncActiveButtons() {
      filterButtons.forEach(function (b) {
        const isActive = (b.getAttribute("data-category") || "all") === currentCategory;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
    }

    function emit() {
      if (typeof onFilter === "function") {
        onFilter(currentQuery.trim().toLowerCase(), currentCategory);
      }
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        currentQuery = searchInput.value;
        emit();
      });
    }

    filterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentCategory = btn.getAttribute("data-category") || "all";
        syncActiveButtons();
        emit();
      });
    });

    function reset() {
      currentQuery = "";
      currentCategory = "all";
      if (searchInput) searchInput.value = "";
      syncActiveButtons();
      emit();
      if (searchInput) searchInput.focus();
    }

    return {
      getState: function () {
        return {
          query: currentQuery.trim().toLowerCase(),
          category: currentCategory
        };
      },
      reset: reset,
      trigger: emit
    };
  },

  /**
   * Check whether a search term appears in any of the provided strings.
   */
  matchesQuery: function (query, fields) {
    if (!query) return true;
    return fields.some(function (value) {
      if (!value) return false;
      return String(value).toLowerCase().indexOf(query) !== -1;
    });
  }
};
