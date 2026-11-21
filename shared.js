/* SEO Sync — shared defaults & helpers (loaded by background, content script and popup).
   Uses assignments on globalThis (not const) so re-injection never throws. */
(function (g) {
  g.SEOSYNC_DEFAULTS = {
    theme: 'system',            // 'light' | 'dark' | 'system'
    defaultModule: 'seo',       // 'seo' | 'highlighter' | 'assets' | 'settings'
    widget: { enabled: false, side: 'right', top: 50 },
    highlighter: {
      mode: 'off',              // 'off' | 'all' | 'dofollow' | 'nofollow'
      dofollowColor: '#FFD700',
      nofollowColor: '#FF3B30',
      style: 'solid',           // 'solid' | 'dashed'
      width: 2,                 // px
      tint: true,
      badge: true,
      ignoreChrome: false       // skip header / nav / footer links
    },
    inspector: {
      enabled: false,           // text & font inspector active on pages
      hover: true,              // outline + mini label while hovering
      click: true               // click any element to inspect (pauses link clicks while on)
    }
  };

  // Merge stored values over defaults (one level deep for object settings).
  g.seosyncMerge = function (stored) {
    const d = g.SEOSYNC_DEFAULTS;
    const out = {};
    for (const k of Object.keys(d)) {
      const v = stored ? stored[k] : undefined;
      if (d[k] && typeof d[k] === 'object') out[k] = Object.assign({}, d[k], v && typeof v === 'object' ? v : {});
      else out[k] = v === undefined ? d[k] : v;
    }
    return out;
  };

  g.seosyncGetSettings = function () {
    return new Promise((resolve) => {
      chrome.storage.sync.get(Object.keys(g.SEOSYNC_DEFAULTS), (res) => resolve(g.seosyncMerge(res || {})));
    });
  };

  // Elements treated as site "chrome" (header / navigation / footer).
  g.SEOSYNC_CHROME_SELECTOR = [
    'header', 'nav', 'footer',
    '[role="navigation"]', '[role="banner"]', '[role="contentinfo"]',
    '.navbar', '.nav-bar', '.navigation', '.main-navigation', '.menu', '.main-menu', '#menu',
    '.header', '.site-header', '#header', '#masthead', '.masthead', '.topbar', '.top-bar',
    '.footer', '.site-footer', '#footer', '#colophon'
  ].join(',');
})(typeof globalThis !== 'undefined' ? globalThis : self);
