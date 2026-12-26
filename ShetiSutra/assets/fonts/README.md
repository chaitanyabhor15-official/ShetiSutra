# Fonts Directory

ShetiSutra loads **Noto Sans Devanagari** and **Plus Jakarta Sans** from Google Fonts so Marathi and Hindi scripts render cleanly across desktop, tablet, and mobile devices.

If a user views the site offline, CSS automatically falls back to standard Devanagari-capable system fonts (`'Segoe UI', system-ui, -apple-system, sans-serif`).

To make the site 100% offline-self-contained in the future, you may download `.woff2` files for `Noto Sans Devanagari` and `Plus Jakarta Sans` into this folder and add `@font-face` rules at the top of `css/style.css`.
