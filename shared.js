/* SEO Sync — shared defaults & helpers (loaded by background, content script and popup).
   Uses assignments on globalThis (not const) so re-injection never throws. */
(function (g) {
  g.SEOSYNC_DEFAULTS = {
    theme: 'system',            // 'light' | 'dark' | 'system'
    defaultModule: 'seo',       // 'seo' | 'density' | 'tech' | 'whois' | 'highlighter' | 'assets' | 'inspector' | 'settings'
    widget: { enabled: false, side: 'right', top: 50 },
    highlighter: {
      mode: 'off',              // 'off' | 'all' | 'dofollow' | 'nofollow'
      lastMode: 'all',          // filter that the quick ON/OFF toggles switch back on to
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

  // Registrable domain for Whois / DNS ("blog.example.co.uk" -> "example.co.uk").
  // A short list of common two-level public suffixes covers most sites without bundling the full list.
  const MULTI_SUFFIX = new Set((
    'co.uk org.uk me.uk ltd.uk plc.uk net.uk ac.uk gov.uk sch.uk nhs.uk ' +
    'com.au net.au org.au edu.au gov.au id.au asn.au co.nz net.nz org.nz govt.nz ac.nz ' +
    'co.jp ne.jp or.jp ac.jp go.jp co.kr or.kr ne.kr co.in net.in org.in firm.in gen.in ind.in ac.in edu.in gov.in ' +
    'com.br net.br org.br gov.br com.cn net.cn org.cn gov.cn com.hk org.hk net.hk com.tw org.tw ' +
    'com.sg org.sg edu.sg gov.sg com.my org.my com.ph com.pk com.bd net.bd org.bd com.np com.lk com.vn ' +
    'co.th in.th co.id or.id web.id com.mx org.mx com.ar com.co com.pe com.ve com.ec com.uy ' +
    'com.tr org.tr gen.tr co.za org.za com.ng co.ke or.ke com.eg com.sa com.kw co.ae co.il org.il com.ua com.pl co.at or.at'
  ).split(' '));

  g.seosyncRegistrableDomain = function (host) {
    host = String(host || '').toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
    if (!host || /^[\d.]+$/.test(host) || host.includes(':')) return host; // IP address
    const parts = host.split('.');
    if (parts.length <= 2) return host;
    const last2 = parts.slice(-2).join('.');
    return MULTI_SUFFIX.has(last2) ? parts.slice(-3).join('.') : last2;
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
