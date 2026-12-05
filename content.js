/* SEO Sync — content script
   Responsibilities:
   1. DOM scraping for the SEO audit (meta, headings, links, images, schema, social)
   2. Visual asset discovery (img, picture, CSS backgrounds, inline SVG)
   3. Dofollow / Nofollow highlighter (persistent via chrome.storage.sync)
   4. Floating Shadow-DOM side widget + drawer (embeds the popup UI in an iframe)
   5. MutationObserver for SPAs / infinite scroll / lazy loading */
(() => {
  'use strict';

  // If an older instance exists (extension reloaded / re-injected) tear it down first.
  if (window.__SEOSYNC__ && typeof window.__SEOSYNC__.teardown === 'function') {
    try { window.__SEOSYNC__.teardown(); } catch (e) { /* orphaned */ }
  }

  const CHROME_SEL = globalThis.SEOSYNC_CHROME_SELECTOR || 'header,nav,footer,[role="navigation"],[role="banner"],[role="contentinfo"]';
  const ROOT_ID = 'seosync-root';

  const state = {
    tabId: null,
    settings: globalThis.seosyncMerge ? globalThis.seosyncMerge({}) : null,
    previewHl: null,        // temporary highlighter settings (live colour preview)
    els: { link: [], heading: [], image: [], asset: [] },
    hlCounts: { dofollow: 0, nofollow: 0 },
    observer: null,
    mutationTimer: null,
    lastNotify: 0,
    notifyTimer: null,
    darkMode: false,
    ui: null,               // shadow root bundle
    listeners: []
  };

  /* ============================================================
     Utilities
     ============================================================ */
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const meta = (sel) => { const m = document.querySelector(sel); return m ? clean(m.getAttribute('content')) : ''; };
  const normHost = (h) => (h || '').toLowerCase().replace(/^www\./, '');
  const abs = (u) => { try { return new URL(u, location.href).href; } catch { return ''; } };

  function alive() {
    try { return !!(chrome.runtime && chrome.runtime.id); } catch { return false; }
  }

  function on(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    state.listeners.push(() => target.removeEventListener(type, fn, opts));
  }

  function isVisible(el) {
    if (!el.isConnected) return false;
    if (el.checkVisibility) return el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true });
    return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  }

  function zoneOf(el) {
    const z = el.closest(CHROME_SEL);
    if (!z) return '';
    const tag = z.tagName.toLowerCase();
    const role = (z.getAttribute('role') || '').toLowerCase();
    const cls = ((z.id || '') + ' ' + (typeof z.className === 'string' ? z.className : '')).toLowerCase();
    if (tag === 'footer' || role === 'contentinfo' || /footer|colophon/.test(cls)) return 'footer';
    if (tag === 'nav' || role === 'navigation' || /nav|menu/.test(cls)) return 'nav';
    return 'header';
  }

  function classifyRel(rel) {
    const tokens = clean(rel).toLowerCase().split(' ').filter(Boolean);
    const nofollow = tokens.some((t) => t === 'nofollow' || t === 'sponsored' || t === 'ugc');
    return { tokens, follow: nofollow ? 'nofollow' : 'dofollow' };
  }

  function anchorText(a) {
    const text = clean(a.textContent);
    if (text) return { text, kind: 'text' };
    const img = a.querySelector('img');
    if (img) return { text: clean(img.getAttribute('alt')) || '', kind: 'image' };
    if (a.querySelector('svg, picture, video, canvas')) return { text: clean(a.getAttribute('aria-label')) || '', kind: 'image' };
    const aria = clean(a.getAttribute('aria-label') || a.getAttribute('title'));
    if (aria) return { text: aria, kind: 'aria' };
    return { text: '', kind: 'empty' };
  }

  /* ============================================================
     SEO data collection
     ============================================================ */
  function scanLinks() {
    const pageHost = normHost(location.hostname);
    const out = [];
    state.els.link = [];
    document.querySelectorAll('a[href]').forEach((a) => {
      const raw = (a.getAttribute('href') || '').trim();
      if (!raw || /^javascript:/i.test(raw)) return;
      let url;
      try { url = new URL(raw, location.href); } catch { return; }
      let type;
      if (url.protocol === 'http:' || url.protocol === 'https:') type = normHost(url.hostname) === pageHost ? 'internal' : 'external';
      else type = 'other';
      const rel = classifyRel(a.getAttribute('rel'));
      const at = anchorText(a);
      out.push({
        i: state.els.link.length,
        href: url.href,
        text: at.text,
        kind: at.kind,
        type,
        rel: rel.tokens,
        follow: rel.follow,
        zone: zoneOf(a),
        target: a.getAttribute('target') || '',
        hidden: !isVisible(a),
        hl: a.getAttribute('data-seosync-hl') || ''
      });
      state.els.link.push(a);
    });
    return out;
  }

  function scanHeadings() {
    state.els.heading = [];
    return Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).map((h) => {
      state.els.heading.push(h);
      return { i: state.els.heading.length - 1, level: +h.tagName[1], text: clean(h.textContent), hidden: !isVisible(h) };
    });
  }

  function scanImages() {
    state.els.image = [];
    return Array.from(document.images).map((img) => {
      state.els.image.push(img);
      const r = img.getBoundingClientRect();
      return {
        i: state.els.image.length - 1,
        src: img.currentSrc || img.src || abs(img.getAttribute('data-src') || ''),
        alt: img.hasAttribute('alt') ? img.getAttribute('alt') : null,
        title: img.hasAttribute('title') ? img.getAttribute('title') : null,
        nw: img.naturalWidth, nh: img.naturalHeight,
        rw: Math.round(r.width), rh: Math.round(r.height),
        loading: img.getAttribute('loading') || '',
        inLink: !!img.closest('a[href]'),
        hidden: !isVisible(img)
      };
    });
  }

  function collectSchema() {
    const blocks = [];
    // JSON-LD
    document.querySelectorAll('script[type="application/ld+json" i]').forEach((s) => {
      const raw = s.textContent || '';
      try {
        blocks.push({ format: 'JSON-LD', data: JSON.parse(raw) });
      } catch (e) {
        blocks.push({ format: 'JSON-LD', error: String(e.message || e), raw: raw.slice(0, 20000) });
      }
    });
    // Microdata
    document.querySelectorAll('[itemscope]:not([itemprop])').forEach((el) => {
      blocks.push({ format: 'Microdata', data: parseMicrodata(el, 0) });
    });
    // RDFa (Lite)
    document.querySelectorAll('[typeof]').forEach((el) => {
      const parent = el.parentElement && el.parentElement.closest('[typeof]');
      if (parent && el.hasAttribute('property')) return; // nested property — handled by parent
      blocks.push({ format: 'RDFa', data: parseRdfa(el, 0) });
    });
    return blocks;
  }

  function propValue(el) {
    const tag = el.tagName.toLowerCase();
    if (el.hasAttribute('content')) return el.getAttribute('content');
    if (['a', 'link', 'area'].includes(tag)) return abs(el.getAttribute('href'));
    if (['img', 'audio', 'video', 'source', 'embed', 'iframe', 'track'].includes(tag)) return abs(el.getAttribute('src'));
    if (tag === 'object') return abs(el.getAttribute('data'));
    if (tag === 'data' || tag === 'meter') return el.getAttribute('value');
    if (tag === 'time') return el.getAttribute('datetime') || clean(el.textContent);
    return clean(el.textContent).slice(0, 2000);
  }

  function addProp(obj, key, val) {
    if (key in obj) obj[key] = [].concat(obj[key], val);
    else obj[key] = val;
  }

  function parseMicrodata(scope, depth) {
    const obj = { '@type': (scope.getAttribute('itemtype') || '(untyped)').trim() };
    if (scope.getAttribute('itemid')) obj['@id'] = scope.getAttribute('itemid');
    if (depth > 12) return obj;
    const walk = (node) => {
      for (const child of node.children) {
        if (child.hasAttribute('itemprop')) {
          const val = child.hasAttribute('itemscope') ? parseMicrodata(child, depth + 1) : propValue(child);
          child.getAttribute('itemprop').split(/\s+/).filter(Boolean).forEach((k) => addProp(obj, k, val));
          if (!child.hasAttribute('itemscope')) walk(child);
        } else if (!child.hasAttribute('itemscope')) {
          walk(child);
        }
      }
    };
    walk(scope);
    return obj;
  }

  function parseRdfa(scope, depth) {
    const obj = { '@type': scope.getAttribute('typeof') };
    const vocab = scope.getAttribute('vocab') || (scope.closest('[vocab]') && scope.closest('[vocab]').getAttribute('vocab'));
    if (vocab) obj['@vocab'] = vocab;
    if (scope.getAttribute('resource')) obj['@id'] = scope.getAttribute('resource');
    if (depth > 12) return obj;
    const walk = (node) => {
      for (const child of node.children) {
        if (child.hasAttribute('property')) {
          const nested = child.hasAttribute('typeof');
          const val = nested ? parseRdfa(child, depth + 1) : (child.getAttribute('resource') || propValue(child));
          child.getAttribute('property').split(/\s+/).filter(Boolean).forEach((k) => addProp(obj, k, val));
          if (!nested) walk(child);
        } else if (!child.hasAttribute('typeof')) {
          walk(child);
        }
      }
    };
    walk(scope);
    return obj;
  }

  function collectSocial() {
    const og = [], twitter = [], other = [];
    document.querySelectorAll('meta[property], meta[name]').forEach((m) => {
      const key = (m.getAttribute('property') || m.getAttribute('name') || '').trim();
      const value = m.getAttribute('content') || '';
      const lk = key.toLowerCase();
      if (lk.startsWith('og:')) og.push({ key: lk, value });
      else if (lk.startsWith('twitter:')) twitter.push({ key: lk, value });
      else if (lk.startsWith('article:') || lk.startsWith('fb:') || lk.startsWith('profile:') || lk.startsWith('product:')) other.push({ key: lk, value });
    });
    return { og, twitter, other };
  }

  function wordCount() {
    const text = (document.body && document.body.innerText) || '';
    const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
    return words.length;
  }

  function collectSEO() {
    const canonicalEl = document.querySelector('link[rel~="canonical" i]');
    const titleEl = document.querySelector('title');
    const iconEl = document.querySelector('link[rel~="icon" i]');
    const metaTags = Array.from(document.querySelectorAll('meta')).map((m) => {
      const key = m.getAttribute('name') || m.getAttribute('property') || m.getAttribute('http-equiv') || m.getAttribute('itemprop') || (m.hasAttribute('charset') ? 'charset' : '');
      return { key, value: m.getAttribute('content') || m.getAttribute('charset') || '' };
    }).filter((m) => m.key);
    const hreflang = Array.from(document.querySelectorAll('link[rel="alternate" i][hreflang]')).map((l) => ({
      lang: l.getAttribute('hreflang'), href: abs(l.getAttribute('href'))
    }));
    const dt = document.doctype;
    return {
      url: location.href,
      origin: location.origin,
      host: location.hostname,
      path: location.pathname + location.search,
      title: titleEl ? clean(titleEl.textContent) : '',
      titleCount: document.querySelectorAll('title').length,
      description: meta('meta[name="description" i]'),
      descriptionCount: document.querySelectorAll('meta[name="description" i]').length,
      canonical: canonicalEl ? abs(canonicalEl.getAttribute('href')) : '',
      robots: meta('meta[name="robots" i]'),
      googlebot: meta('meta[name="googlebot" i]'),
      keywords: meta('meta[name="keywords" i]'),
      author: meta('meta[name="author" i]') || meta('meta[property="article:author" i]'),
      publisher: meta('meta[name="publisher" i]') || meta('meta[property="article:publisher" i]') || meta('meta[property="og:site_name" i]'),
      published: meta('meta[property="article:published_time" i]'),
      modified: meta('meta[property="article:modified_time" i]'),
      lang: document.documentElement.getAttribute('lang') || '',
      charset: document.characterSet,
      viewport: meta('meta[name="viewport" i]'),
      favicon: iconEl ? abs(iconEl.getAttribute('href')) : location.origin + '/favicon.ico',
      doctype: dt ? `<!DOCTYPE ${dt.name}${dt.publicId ? ' PUBLIC "' + dt.publicId + '"' : ''}>` : '',
      amp: (document.querySelector('link[rel="amphtml" i]') || {}).href || '',
      prev: (document.querySelector('link[rel="prev" i]') || {}).href || '',
      next: (document.querySelector('link[rel="next" i]') || {}).href || '',
      wordCount: wordCount(),
      headings: scanHeadings(),
      links: scanLinks(),
      images: scanImages(),
      schema: collectSchema(),
      social: collectSocial(),
      metaTags,
      hreflang
    };
  }

  /* ============================================================
     Keyword density (1–5 word phrases)
     ============================================================ */
  const STOP_WORDS = new Set((
    "a about above after again against all also am an and any are aren't as at be because been before being below between both but by " +
    "can can't cannot could couldn't did didn't do does doesn't doing don't down during each either etc ever every few for from further " +
    "get gets got had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's however " +
    "i i'd i'll i'm i've if in into is isn't it it's its itself just let's like may me might more most much must mustn't my myself " +
    "no nor not of off on once only or other ought our ours ourselves out over own per same shall shan't she she'd she'll she's should shouldn't " +
    "so some such than that that's the their theirs them themselves then there there's these they they'd they'll they're they've this those " +
    "through to too under until up upon us very via was wasn't we we'd we'll we're we've were weren't what what's when when's where where's " +
    "which while who who's whom why why's will with within without won't would wouldn't yet you you'd you'll you're you've your yours yourself yourselves"
  ).split(' '));
  const PHRASE_BREAK = /[.!?;:,…()[\]{}"“”«»|•·–—\n\r\t]/;
  let wordSegmenter;

  function* textTokens(text) {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      if (wordSegmenter === undefined) {
        try { wordSegmenter = new Intl.Segmenter(document.documentElement.lang || undefined, { granularity: 'word' }); }
        catch { wordSegmenter = new Intl.Segmenter(undefined, { granularity: 'word' }); }
      }
      for (const s of wordSegmenter.segment(text)) yield { s: s.segment, word: !!s.isWordLike };
    } else {
      for (const m of text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*|\s+|[^\s\p{L}\p{N}]/gu)) yield { s: m[0], word: /[\p{L}\p{N}]/u.test(m[0]) };
    }
  }

  // Split text into phrases (arrays of lower-case words) that never cross punctuation.
  // A hyphen or dot directly between two words keeps them together ("e-commerce", "Next.js", "example.com");
  // Chrome's word segmenter splits at the dot, so this is done here instead of relying on it.
  function textPhrases(text) {
    const out = [];
    let cur = [], glue = '', lastWord = false;
    const flush = () => { if (cur.length) out.push(cur); cur = []; };
    for (const t of textTokens(text)) {
      if (t.word) {
        const w = t.s.toLowerCase().replace(/’/g, "'");
        if (glue && cur.length) cur[cur.length - 1] += glue + w; else cur.push(w);
        glue = ''; lastWord = true;
        continue;
      }
      const pending = glue;
      glue = '';
      if (lastWord && /^[-‐.]$/.test(t.s)) { glue = t.s === '.' ? '.' : '-'; lastWord = false; continue; }
      lastWord = false;
      if (pending === '.' || PHRASE_BREAK.test(t.s)) flush(); // a dot followed by a space ends the sentence
    }
    flush();
    return out;
  }

  // A phrase may not start or end with a stop word, a number or a single Latin letter.
  const isKeywordWord = (w) => !STOP_WORDS.has(w) && !/^[\d.,'%-]+$/.test(w) && (w.length > 1 || /[^\u0000-ɏ]/.test(w));

  function addNgrams(phrases, maps, sign) {
    let words = 0;
    for (const p of phrases) {
      words += p.length;
      for (let n = 1; n <= maps.length; n++) {
        const m = maps[n - 1];
        for (let i = 0; i + n <= p.length; i++) {
          if (!isKeywordWord(p[i]) || !isKeywordWord(p[i + n - 1])) continue;
          const key = n === 1 ? p[i] : p.slice(i, i + n).join(' ');
          m.set(key, (m.get(key) || 0) + sign);
        }
      }
    }
    return words;
  }

  // Top-level header / nav / footer blocks, excluding headers that belong to an article or the main content.
  function chromeRoots() {
    return Array.from(document.querySelectorAll(CHROME_SEL)).filter((el) =>
      el !== document.body && el !== document.documentElement &&
      !(el.parentElement && el.parentElement.closest(CHROME_SEL)) &&
      !el.closest('main, article, [role="main"]') && isVisible(el));
  }

  function collectDensity(opts) {
    const exclude = !!(opts && opts.excludeChrome);
    const maps = [1, 2, 3, 4, 5].map(() => new Map());
    const text = document.body ? (document.body.innerText || '').slice(0, 2000000) : '';
    let total = addNgrams(textPhrases(text), maps, 1);
    let excluded = 0;
    if (exclude) {
      for (const el of chromeRoots()) excluded += addNgrams(textPhrases(el.innerText || ''), maps, -1);
      total = Math.max(0, total - excluded);
    }
    // Where each phrase appears: title, meta description, H1.
    const index = (s) => '|' + textPhrases(s || '').map((p) => ' ' + p.join(' ') + ' ').join('|') + '|';
    const T = index(document.title);
    const D = index(meta('meta[name="description" i]'));
    const H1 = index(Array.from(document.querySelectorAll('h1')).map((x) => x.textContent).join('\n'));
    const lists = maps.map((m, idx) => {
      const n = idx + 1;
      const min = n === 1 ? 1 : 2; // multi-word phrases must repeat to count as a keyword
      const arr = [];
      for (const [k, c] of m) if (c >= min) arr.push([k, c]);
      arr.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
      return {
        n, total: arr.length,
        items: arr.slice(0, 1000).map(([k, c]) => {
          const needle = ' ' + k + ' ';
          return { k, c, t: T.includes(needle), d: D.includes(needle), h1: H1.includes(needle) };
        })
      };
    });
    return { totalWords: total, excludedWords: excluded, excludeChrome: exclude, lists };
  }

  /* ============================================================
     Asset discovery
     ============================================================ */
  const IMG_EXT = /\.(png|jpe?g|jfif|gif|webp|avif|svg|bmp|ico|tiff?|heic)(?:$|[?#])/i;

  function detectFormat(url) {
    if (!url) return '';
    if (url.startsWith('data:')) {
      const m = url.match(/^data:image\/([a-z0-9.+-]+)/i);
      return m ? normFormat(m[1]) : '';
    }
    try {
      const u = new URL(url);
      const m = u.pathname.match(IMG_EXT);
      if (m) return normFormat(m[1]);
      for (const p of ['format', 'fm', 'f', 'ext', 'output', 'type']) {
        const v = (u.searchParams.get(p) || '').toLowerCase().replace('image/', '');
        if (/^(png|jpe?g|gif|webp|avif|svg)$/.test(v)) return normFormat(v);
      }
    } catch { /* ignore */ }
    return '';
  }

  function normFormat(f) {
    f = f.toLowerCase();
    if (f === 'jpeg' || f === 'jfif' || f === 'pjpeg') return 'jpg';
    if (f.startsWith('svg')) return 'svg';
    if (f === 'x-icon' || f === 'vnd.microsoft.icon') return 'ico';
    if (f === 'tif') return 'tiff';
    return f;
  }

  function largestFromSrcset(srcset) {
    if (!srcset) return '';
    let best = '', bestScore = -1;
    srcset.split(/,\s+(?=\S)/).forEach((part) => {
      const [u, d] = part.trim().split(/\s+/);
      if (!u) return;
      let score = 1;
      if (d && /w$/i.test(d)) score = parseFloat(d);
      else if (d && /x$/i.test(d)) score = parseFloat(d) * 1000;
      if (score > bestScore) { bestScore = score; best = u; }
    });
    return best ? abs(best) : '';
  }

  const SVG_STYLE_PROPS = {
    fill: 'rgb(0, 0, 0)', stroke: 'none', 'stroke-width': '1px', opacity: '1', 'fill-opacity': '1',
    'stroke-opacity': '1', 'fill-rule': 'nonzero', 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter',
    'stop-color': 'rgb(0, 0, 0)', 'stop-opacity': '1', 'font-family': null, 'font-size': null, 'font-weight': null
  };

  function serializeSvg(svg) {
    const clone = svg.cloneNode(true);
    const src = [svg, ...svg.querySelectorAll('*')];
    const dst = [clone, ...clone.querySelectorAll('*')];
    // Inline computed paint styles so the exported file looks like the page (classes / currentColor).
    if (src.length <= 3000) {
      src.forEach((s, i) => {
        const d = dst[i];
        if (!d) return;
        const cs = getComputedStyle(s);
        for (const [p, def] of Object.entries(SVG_STYLE_PROPS)) {
          if (def === null && !/^(text|tspan|textPath)$/i.test(s.tagName)) continue;
          const v = cs.getPropertyValue(p);
          if (v && v !== def) d.style.setProperty(p, v);
        }
      });
    }
    // Pull in same-document references (sprites, gradients, clip paths) that live outside this SVG.
    const refs = new Set();
    const collectRefs = (root) => {
      root.querySelectorAll('*').forEach((n) => {
        const href = n.getAttribute('href') || n.getAttribute('xlink:href');
        if (href && href.startsWith('#')) refs.add(href.slice(1));
        for (const attr of n.attributes) {
          const m = attr.value.match(/url\(["']?#([^"')]+)["']?\)/g);
          if (m) m.forEach((x) => refs.add(x.replace(/^url\(["']?#|["']?\)$/g, '')));
        }
      });
    };
    collectRefs(clone);
    let defs = null;
    for (let pass = 0; pass < 2; pass++) {
      for (const id of Array.from(refs)) {
        if (clone.querySelector('#' + CSS.escape(id))) continue;
        const target = document.getElementById(id);
        if (!target || target === svg) continue;
        if (!defs) { defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs'); clone.insertBefore(defs, clone.firstChild); }
        const copy = target.cloneNode(true);
        defs.appendChild(copy);
        collectRefs(defs);
      }
    }
    const r = svg.getBoundingClientRect();
    if (!clone.getAttribute('width') && r.width) clone.setAttribute('width', Math.round(r.width));
    if (!clone.getAttribute('height') && r.height) clone.setAttribute('height', Math.round(r.height));
    if (!clone.getAttribute('xmlns')) clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.removeAttribute('class');
    clone.removeAttribute('aria-hidden');
    const markup = new XMLSerializer().serializeToString(clone);
    return markup;
  }

  function collectAssets() {
    state.els.asset = [];
    const assets = [];
    const seen = new Map();

    const push = (a, el) => {
      const key = a.markup ? 'svg:' + a.markup : a.url;
      if (!key) return;
      if (seen.has(key)) { seen.get(key).count++; return; }
      a.id = assets.length;
      a.count = 1;
      a.format = a.format || (a.markup ? 'svg' : detectFormat(a.url));
      seen.set(key, a);
      assets.push(a);
      state.els.asset[a.id] = el || null;
    };
    const okUrl = (u) => u && (/^https?:/i.test(u) || (/^data:image\//i.test(u) && u.length < 3000000) || /^blob:/i.test(u));

    // <img> (largest srcset candidate first, falling back to currentSrc / lazy attributes)
    document.querySelectorAll('img').forEach((img) => {
      let url = largestFromSrcset(img.getAttribute('srcset') || img.getAttribute('data-srcset'));
      const current = img.currentSrc || img.src;
      if (!url) url = current;
      const lazy = img.getAttribute('data-src') || img.getAttribute('data-lazy-src') || img.getAttribute('data-original');
      if ((!url || (url.startsWith('data:') && url.length < 400)) && lazy) url = abs(lazy);
      if (!okUrl(url)) return;
      const inPicture = !!img.closest('picture');
      push({ kind: inPicture ? 'picture' : 'img', url, w: img.naturalWidth || 0, h: img.naturalHeight || 0, alt: clean(img.alt) }, img);
    });

    // <picture><source>
    document.querySelectorAll('picture source[srcset]').forEach((s) => {
      const url = largestFromSrcset(s.getAttribute('srcset'));
      if (!okUrl(url)) return;
      const type = (s.getAttribute('type') || '').replace('image/', '');
      push({ kind: 'picture', url, format: type ? normFormat(type) : '', w: 0, h: 0, alt: '' }, s.parentElement);
    });

    // Inline <svg> (top-level, skip sprite containers & invisible)
    document.querySelectorAll('svg').forEach((svg) => {
      if (svg.parentElement && svg.parentElement.closest('svg')) return;
      const r = svg.getBoundingClientRect();
      if (r.width < 4 && r.height < 4) return;
      try {
        const markup = serializeSvg(svg);
        if (markup.length > 1500000) return;
        push({ kind: 'svg-inline', url: '', markup, format: 'svg', w: Math.round(r.width), h: Math.round(r.height), alt: clean(svg.getAttribute('aria-label') || (svg.querySelector('title') || {}).textContent || '') }, svg);
      } catch { /* skip */ }
    });

    // CSS background images
    const all = document.querySelectorAll('body *');
    const limit = Math.min(all.length, 10000);
    for (let i = 0; i < limit; i++) {
      const el = all[i];
      if (el.id === ROOT_ID) continue;
      const bg = getComputedStyle(el).backgroundImage;
      if (!bg || bg === 'none' || bg.indexOf('url(') < 0) continue;
      const re = /url\((['"]?)(.*?)\1\)/g;
      let m;
      while ((m = re.exec(bg))) {
        const url = abs(m[2]);
        if (okUrl(url)) push({ kind: 'bg', url, w: 0, h: 0, alt: '' }, el);
      }
    }
    // body / html backgrounds
    [document.documentElement, document.body].forEach((el) => {
      if (!el) return;
      const bg = getComputedStyle(el).backgroundImage;
      const m = bg && bg.match(/url\((['"]?)(.*?)\1\)/);
      if (m && okUrl(abs(m[2]))) push({ kind: 'bg', url: abs(m[2]), w: 0, h: 0, alt: '' }, el);
    });

    // <video poster>
    document.querySelectorAll('video[poster]').forEach((v) => {
      const url = abs(v.getAttribute('poster'));
      if (okUrl(url)) push({ kind: 'poster', url, w: 0, h: 0, alt: '' }, v);
    });

    // Meta images & icons
    ['meta[property="og:image" i]', 'meta[name="twitter:image" i]', 'meta[property="twitter:image" i]'].forEach((sel) => {
      document.querySelectorAll(sel).forEach((m) => {
        const url = abs(m.getAttribute('content'));
        if (okUrl(url)) push({ kind: 'meta', url, w: 0, h: 0, alt: 'Social share image' }, null);
      });
    });
    document.querySelectorAll('link[rel~="icon" i], link[rel~="apple-touch-icon" i], link[rel~="mask-icon" i]').forEach((l) => {
      const url = abs(l.getAttribute('href'));
      if (okUrl(url)) push({ kind: 'icon', url, w: 0, h: 0, alt: 'Site icon' }, null);
    });

    return assets;
  }

  async function blobToDataUrl(url) {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }

  /* ============================================================
     Highlighter
     ============================================================ */
  function hlSettings() {
    return state.previewHl || (state.settings && state.settings.highlighter) || { mode: 'off' };
  }

  function applyHighlights() {
    const hs = hlSettings();
    const root = document.documentElement;
    const counts = { dofollow: 0, nofollow: 0 };
    if (!hs || hs.mode === 'off') {
      clearHighlights();
      state.hlCounts = counts;
      syncHlUI();
      return;
    }
    const setVar = (k, v) => { if (root.style.getPropertyValue(k) !== v) root.style.setProperty(k, v); };
    setVar('--seosync-do', hs.dofollowColor);
    setVar('--seosync-no', hs.nofollowColor);
    setVar('--seosync-w', (hs.width || 2) + 'px');
    setVar('--seosync-style', hs.style === 'dashed' ? 'dashed' : 'solid');
    if (hs.tint) root.setAttribute('data-seosync-tint', '');
    else root.removeAttribute('data-seosync-tint');

    document.querySelectorAll('a[href]').forEach((a) => {
      const raw = a.getAttribute('href') || '';
      let show = '';
      if (!/^\s*(javascript:|mailto:|tel:|#)/i.test(raw)) {
        let ok = true;
        try { const u = new URL(raw, location.href); ok = u.protocol === 'http:' || u.protocol === 'https:'; } catch { ok = false; }
        if (ok && !(hs.ignoreChrome && a.closest(CHROME_SEL))) {
          const f = classifyRel(a.getAttribute('rel')).follow;
          if (hs.mode === 'all' || hs.mode === f) show = f;
        }
      }
      if (show) {
        counts[show]++;
        if (a.getAttribute('data-seosync-hl') !== show) a.setAttribute('data-seosync-hl', show);
      } else if (a.hasAttribute('data-seosync-hl')) {
        a.removeAttribute('data-seosync-hl');
      }
    });
    state.hlCounts = counts;
    syncHlUI();
  }

  // Quick ON/OFF from the widget menu: switches back on to the last filter picked in the panel (All / Dofollow / Nofollow).
  function setHighlight(on) {
    const cur = state.settings.highlighter;
    const v = Object.assign({}, cur, { mode: on ? (cur.lastMode || 'all') : 'off' });
    state.settings.highlighter = v;
    state.previewHl = null;
    applyHighlights();
    if (alive()) chrome.storage.sync.set({ highlighter: v });
  }

  function syncHlUI() {
    const row = state.ui && state.ui.menu.querySelector('[data-action="hl"]');
    if (!row) return;
    const hs = hlSettings();
    const on = hs.mode !== 'off';
    const mode = on ? hs.mode : (hs.lastMode || 'all');
    const c = state.hlCounts || { dofollow: 0, nofollow: 0 };
    const n = mode === 'all' ? c.dofollow + c.nofollow : (c[mode] || 0);
    const label = { all: 'All links', dofollow: 'Dofollow only', nofollow: 'Nofollow only' }[mode] || 'All links';
    const d = on ? `${label} · ${n} highlighted` : label;
    const st = row.querySelector('.state'), de = row.querySelector('.d');
    if (de.textContent !== d) de.textContent = d;
    if (st.textContent !== (on ? 'ON' : 'OFF')) { st.textContent = on ? 'ON' : 'OFF'; st.classList.toggle('on', on); }
  }

  function clearHighlights() {
    const root = document.documentElement;
    document.querySelectorAll('a[data-seosync-hl]').forEach((a) => a.removeAttribute('data-seosync-hl'));
    ['--seosync-do', '--seosync-no', '--seosync-w', '--seosync-style'].forEach((k) => root.style.removeProperty(k));
    if (root.getAttribute('style') === '') root.removeAttribute('style');
    root.removeAttribute('data-seosync-tint');
    hideTooltip();
  }

  function highlightedLinks() {
    const links = scanLinks();
    return links.filter((l) => l.hl);
  }

  /* ============================================================
     Shadow DOM UI: hover badge + floating widget + drawer
     ============================================================ */
  const ICONS = {
    logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 21v-3M13 21v-6M19 21v-9"/><path d="m4 12 6-5 4 3 7-7"/><path d="M16 3h5v5"/></svg>',
    seo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    marker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>',
    type: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V5h12v2M10 5v14M7 19h6"/><path d="m15 13 6 2.5-2.6 1 -1 2.6z"/></svg>'
  };

  const SHADOW_CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", Arial, sans-serif; }
    svg { width: 100%; height: 100%; display: block; }
    .tip { position: fixed; pointer-events: none; z-index: 3; display: none; align-items: center; gap: 6px;
      padding: 4px 8px 4px 4px; border-radius: 999px; background: #0F1B3D; color: #f9fafb; font-size: 11px; line-height: 1;
      box-shadow: 0 6px 20px rgba(0,0,0,.25); max-width: 360px; white-space: nowrap; }
    .tip.show { display: inline-flex; }
    .tip .pill { padding: 3px 7px; border-radius: 999px; font-weight: 700; letter-spacing: .04em; color: #111; font-size: 10px; }
    .tip .url { overflow: hidden; text-overflow: ellipsis; opacity: .85; }
    .fabwrap { position: fixed; z-index: 2; transform: translateY(-50%); display: none; }
    .fabwrap.show { display: block; }
    .fabwrap.right { right: 10px; } .fabwrap.left { left: 10px; }
    .fab { width: 48px; height: 48px; border-radius: 50%; border: 0; cursor: grab; padding: 12px; color: #fff;
      background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%); box-shadow: 0 8px 24px rgba(37, 99, 235, .4), 0 0 0 1px rgba(255,255,255,.3) inset;
      transition: transform .15s ease, box-shadow .15s ease; touch-action: none; user-select: none; }
    .fab:hover { transform: scale(1.06); box-shadow: 0 10px 28px rgba(37,99,235,.5); }
    .fab.dragging { cursor: grabbing; transform: scale(1.1); }
    .fab.open { background: #0F1B3D; }
    .menu { position: absolute; top: 50%; transform: translateY(-50%) scale(.96); opacity: 0; pointer-events: none;
      background: rgba(255,255,255,.98); border-radius: 16px; padding: 8px; width: 230px;
      box-shadow: 0 20px 50px rgba(15,23,42,.22), 0 0 0 1px rgba(15,23,42,.06); transition: opacity .15s, transform .15s; }
    .fabwrap.right .menu { right: 60px; } .fabwrap.left .menu { left: 60px; }
    .menu.open { opacity: 1; transform: translateY(-50%) scale(1); pointer-events: auto; }
    .menu .hd { display: flex; align-items: center; justify-content: space-between; padding: 4px 6px 8px; font-size: 12px; font-weight: 700; color: #0f172a; }
    .menu .hd span { color: #64748b; font-weight: 500; font-size: 11px; }
    .item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px; border: 0; background: transparent; border-radius: 10px; cursor: pointer; text-align: left; color: #0f172a; }
    .item:hover { background: #f1f5f9; }
    .item .ic { width: 34px; height: 34px; border-radius: 10px; padding: 8px; flex: none; color: #fff; }
    .item .t { font-size: 13px; font-weight: 600; display: block; }
    .item .d { font-size: 11px; color: #64748b; display: block; margin-top: 2px; }
    .ic.seo { background: linear-gradient(135deg,#3B82F6,#1D4ED8); } .ic.hl { background: linear-gradient(135deg,#F59E0B,#EF4444); }
    .ic.as { background: linear-gradient(135deg,#10B981,#22B8F0); } .ic.st { background: #475569; }
    .panel { position: fixed; z-index: 1; top: 50%; display: none; flex-direction: column; overflow: hidden;
      width: min(800px, calc(100vw - 92px)); height: min(600px, calc(100vh - 24px)); transform: translateY(-50%);
      border-radius: 14px; background: #FFFFFF; box-shadow: 0 30px 80px rgba(15,23,42,.35), 0 0 0 1px rgba(15,23,42,.08); }
    .panel.right { right: 70px; } .panel.left { left: 70px; }
    .panel.show { display: flex; animation: pop .18s ease-out; }
    .panel.expanded { width: min(1180px, calc(100vw - 92px)); height: calc(100vh - 24px); }
    .panel iframe { border: 0; width: 100%; height: 100%; flex: 1; background: transparent; color-scheme: normal; }
    @keyframes pop { from { opacity: 0; transform: translateY(-50%) scale(.98); } to { opacity: 1; transform: translateY(-50%) scale(1); } }
    .ic.in { background: linear-gradient(135deg,#EC4899,#8B5CF6); } .ic.mk { background: linear-gradient(135deg,#FACC15,#EA580C); }
    .item .state { margin-left: auto; font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 99px; background: #e2e8f0; color: #475569; }
    .item .state.on { background: #dcfce7; color: #15803d; }

    /* ---------- Text & font inspector ---------- */
    .ibox { position: fixed; pointer-events: none; display: none; z-index: 4; border: 2px solid #EC4899; background: rgba(236,72,153,.08); border-radius: 3px; }
    .ibox.show { display: block; }
    .ilabel { position: fixed; pointer-events: none; display: none; z-index: 5; background: #EC4899; color: #fff; font-size: 11px; font-weight: 700;
      padding: 3px 8px; border-radius: 6px; white-space: nowrap; box-shadow: 0 4px 12px rgba(0,0,0,.2); }
    .ilabel.show { display: block; }
    .ipill { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 6; display: none; align-items: center; gap: 10px;
      background: #111827; color: #f9fafb; padding: 7px 8px 7px 14px; border-radius: 999px; font-size: 12px; box-shadow: 0 10px 30px rgba(0,0,0,.3); }
    .ipill.show { display: flex; }
    .ipill .dot { width: 8px; height: 8px; border-radius: 50%; background: #EC4899; box-shadow: 0 0 0 3px rgba(236,72,153,.3); }
    .ipill b { font-weight: 700; }
    .ipill span.muted { color: #9ca3af; }
    .ipill button { border: 0; border-radius: 999px; padding: 5px 11px; background: #374151; color: #fff; font-size: 11.5px; font-weight: 700; cursor: pointer; }
    .ipill button:hover { background: #EC4899; }
    .icard { position: fixed; z-index: 7; width: 320px; display: none; border-radius: 14px; overflow: hidden; font-size: 12px; color: #0f172a;
      background: #fff; box-shadow: 0 24px 60px rgba(15,23,42,.28), 0 0 0 1px rgba(15,23,42,.08); }
    .icard.show { display: block; animation: fadein .12s ease-out; }
    @keyframes fadein { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
    .icard .top { display: flex; align-items: center; gap: 10px; padding: 12px 12px 10px; border-bottom: 1px solid #eef0f5; }
    .icard .aa { width: 44px; height: 44px; border-radius: 10px; background: #f4f5fa; display: flex; align-items: center; justify-content: center; font-size: 22px; flex: none; color: #0f172a; overflow: hidden; }
    .icard .fname { font-size: 15px; font-weight: 800; letter-spacing: -.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .icard .fsub { font-size: 11px; color: #64748b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .icard .grow { flex: 1; min-width: 0; }
    .icard .btn { border: 1px solid #e2e8f0; background: #fff; border-radius: 8px; padding: 5px 8px; font-size: 11px; font-weight: 700; cursor: pointer; color: #0f172a; flex: none; }
    .icard .btn:hover { border-color: #EC4899; color: #EC4899; }
    .icard .x { width: 26px; height: 26px; padding: 6px; border: 0; background: transparent; cursor: pointer; color: #64748b; border-radius: 7px; flex: none; }
    .icard .x:hover { background: #f1f5f9; color: #0f172a; }
    .icard .sample { padding: 10px 12px; font-size: 15px; line-height: 1.4; color: #0f172a; background: #fafbfd; border-bottom: 1px solid #eef0f5;
      max-height: 66px; overflow: hidden; word-break: break-word; }
    .icard .rows { padding: 6px 12px 10px; display: grid; grid-template-columns: 92px 1fr; gap: 5px 10px; }
    .icard .k { color: #64748b; font-weight: 600; }
    .icard .v { font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 6px; }
    .icard .v.wrap { white-space: normal; word-break: break-word; }
    .icard .sw { width: 14px; height: 14px; border-radius: 4px; box-shadow: inset 0 0 0 1px rgba(0,0,0,.15); flex: none; }
    .icard .tag { font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 99px; }
    .icard .ok { background: #dcfce7; color: #15803d; } .icard .no { background: #fee2e2; color: #b91c1c; } .icard .warn { background: #fef3c7; color: #b45309; }
    .icard .mono { font-family: ui-monospace, Consolas, monospace; font-weight: 500; }
    .icard.dark { background: #121a2e; color: #e8ecf6; box-shadow: 0 24px 60px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.08); }
    .icard.dark .top, .icard.dark .sample { border-color: #26304b; }
    .icard.dark .aa, .icard.dark .sample { background: #19223a; color: #e8ecf6; }
    .icard.dark .btn { background: #19223a; border-color: #26304b; color: #e8ecf6; }
    .icard.dark .x:hover { background: #222c47; color: #fff; }
    .icard.dark .k, .icard.dark .fsub { color: #8b96b0; }
    @media (prefers-color-scheme: dark) {
      .menu { background: rgba(17,24,39,.98); box-shadow: 0 20px 50px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.08); }
      .menu .hd, .item { color: #f1f5f9; } .item:hover { background: #1f2937; } .item .d, .menu .hd span { color: #94a3b8; }
      .panel { background: #0B1120; }
    }
  `;

  function ensureUI() {
    if (state.ui && state.ui.host.isConnected) return state.ui;
    const host = document.createElement('div');
    host.id = ROOT_ID;
    host.setAttribute('style', 'all:initial !important;position:fixed !important;top:0 !important;left:0 !important;width:0 !important;height:0 !important;z-index:2147483647 !important;display:block !important;');
    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>${SHADOW_CSS}</style>
      <div class="tip"><span class="pill"></span><span class="url"></span></div>
      <div class="ibox"></div><div class="ilabel"></div><div class="icard"></div>
      <div class="ipill"><span class="dot"></span><span><b>Font Inspector on</b> <span class="muted">· select or click any text · Esc to exit</span></span><button type="button">Turn off</button></div>
      <div class="panel"><iframe title="SEO Sync" allow="clipboard-write"></iframe></div>
      <div class="fabwrap">
        <button class="fab" title="SEO Sync — drag to move" aria-label="Open SEO Sync">${ICONS.logo}</button>
        <div class="menu" role="menu">
          <div class="hd">SEO Sync <span>Quick tools</span></div>
          <button class="item" data-module="seo"><span class="ic seo">${ICONS.seo}</span><span><span class="t">Detailed SEO Audit</span><span class="d">Meta, headings, links, schema</span></span></button>
          <button class="item" data-module="highlighter"><span class="ic hl">${ICONS.link}</span><span><span class="t">Link Highlighter</span><span class="d">Dofollow / Nofollow on page</span></span></button>
          <button class="item" data-action="hl"><span class="ic mk">${ICONS.marker}</span><span><span class="t">Highlight Links</span><span class="d">All links</span></span><span class="state">OFF</span></button>
          <button class="item" data-module="assets"><span class="ic as">${ICONS.image}</span><span><span class="t">Image &amp; SVG Downloader</span><span class="d">Grab every visual asset</span></span></button>
          <button class="item" data-action="inspector"><span class="ic in">${ICONS.type}</span><span><span class="t">Font Inspector</span><span class="d">Select text → font, size, colour</span></span><span class="state">OFF</span></button>
          <button class="item" data-module="settings"><span class="ic st">${ICONS.settings}</span><span><span class="t">Quick Settings</span><span class="d">Widget, theme, preferences</span></span></button>
        </div>
      </div>`;
    document.documentElement.appendChild(host);
    const ui = {
      host, shadow,
      tip: shadow.querySelector('.tip'),
      panel: shadow.querySelector('.panel'),
      iframe: shadow.querySelector('iframe'),
      wrap: shadow.querySelector('.fabwrap'),
      fab: shadow.querySelector('.fab'),
      menu: shadow.querySelector('.menu'),
      ibox: shadow.querySelector('.ibox'),
      ilabel: shadow.querySelector('.ilabel'),
      icard: shadow.querySelector('.icard'),
      ipill: shadow.querySelector('.ipill'),
      module: null
    };
    state.ui = ui;
    wireWidget(ui);
    ui.ipill.querySelector('button').addEventListener('click', () => setInspector(false));
    syncHostFilter();
    syncInspectorUI();
    syncHlUI();
    return ui;
  }

  function removeUI() {
    if (state.ui) { state.ui.host.remove(); state.ui = null; }
  }

  /* ---------- hover badge ---------- */
  function showTooltip(a) {
    const hs = hlSettings();
    if (!hs.badge) return;
    const ui = ensureUI();
    const f = a.getAttribute('data-seosync-hl');
    const extra = classifyRel(a.getAttribute('rel')).tokens.filter((t) => t === 'sponsored' || t === 'ugc');
    const pill = ui.tip.querySelector('.pill');
    pill.textContent = f === 'nofollow' ? ['NOFOLLOW', ...extra].join(' · ').toUpperCase() : 'DOFOLLOW';
    pill.style.background = f === 'nofollow' ? hs.nofollowColor : hs.dofollowColor;
    pill.style.color = contrastText(pill.style.background);
    ui.tip.querySelector('.url').textContent = a.href;
    const r = a.getBoundingClientRect();
    ui.tip.classList.add('show');
    const tw = ui.tip.offsetWidth, th = ui.tip.offsetHeight;
    let top = r.top - th - 6;
    if (top < 4) top = r.bottom + 6;
    let left = Math.min(Math.max(4, r.left), window.innerWidth - tw - 4);
    ui.tip.style.top = top + 'px';
    ui.tip.style.left = left + 'px';
  }
  function hideTooltip() { if (state.ui) state.ui.tip.classList.remove('show'); }

  function contrastText(color) {
    const c = document.createElement('canvas').getContext('2d');
    c.fillStyle = color || '#000';
    const hex = c.fillStyle;
    if (!/^#/.test(hex)) return '#111';
    const n = parseInt(hex.slice(1), 16);
    const L = (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
    return L > 0.6 ? '#111' : '#fff';
  }

  function onMouseOver(e) {
    if (hlSettings().mode === 'off') return;
    const a = e.target && e.target.closest ? e.target.closest('a[data-seosync-hl]') : null;
    if (a) showTooltip(a); else hideTooltip();
  }

  /* ---------- floating widget ---------- */
  function wireWidget(ui) {
    let drag = null;
    ui.fab.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, moved: false };
      ui.fab.setPointerCapture(e.pointerId);
    });
    ui.fab.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
      drag.moved = true;
      ui.fab.classList.add('dragging');
      closeMenu();
      const pct = Math.min(95, Math.max(5, (e.clientY / window.innerHeight) * 100));
      ui.wrap.style.top = pct + '%';
      const side = e.clientX < window.innerWidth / 2 ? 'left' : 'right';
      setSide(side);
    });
    const end = (e) => {
      if (!drag) return;
      const wasDrag = drag.moved;
      drag = null;
      ui.fab.classList.remove('dragging');
      try { ui.fab.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      if (wasDrag) {
        const top = parseFloat(ui.wrap.style.top) || 50;
        const side = ui.wrap.classList.contains('left') ? 'left' : 'right';
        const w = Object.assign({}, state.settings.widget, { top: Math.round(top * 10) / 10, side });
        state.settings.widget = w;
        if (alive()) chrome.storage.sync.set({ widget: w });
      } else {
        if (ui.panel.classList.contains('show')) closePanel();
        else toggleMenu();
      }
    };
    ui.fab.addEventListener('pointerup', end);
    ui.fab.addEventListener('pointercancel', end);
    ui.menu.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="inspector"]')) { closeMenu(); setInspector(!inspOn()); return; }
      if (e.target.closest('[data-action="hl"]')) { closeMenu(); setHighlight(hlSettings().mode === 'off'); return; }
      const btn = e.target.closest('[data-module]');
      if (btn) openPanel(btn.getAttribute('data-module'));
    });
  }

  function setSide(side) {
    const ui = state.ui;
    if (!ui) return;
    ui.wrap.classList.toggle('left', side === 'left');
    ui.wrap.classList.toggle('right', side !== 'left');
    ui.panel.classList.toggle('left', side === 'left');
    ui.panel.classList.toggle('right', side !== 'left');
  }

  function toggleMenu() {
    const ui = state.ui;
    const open = !ui.menu.classList.contains('open');
    ui.menu.classList.toggle('open', open);
    ui.fab.classList.toggle('open', open);
  }
  function closeMenu() {
    if (!state.ui) return;
    state.ui.menu.classList.remove('open');
    state.ui.fab.classList.remove('open');
  }

  async function openPanel(module) {
    const ui = ensureUI();
    closeMenu();
    if (!state.tabId) {
      try { const r = await chrome.runtime.sendMessage({ type: 'getTabId' }); state.tabId = r && r.tabId; } catch { /* ignore */ }
    }
    if (!ui.iframe.getAttribute('src')) {
      ui.iframe.src = chrome.runtime.getURL(`popup.html?embedded=1&tabId=${state.tabId}&module=${encodeURIComponent(module)}`);
    } else if (ui.module !== module) {
      chrome.runtime.sendMessage({ type: 'embedded:switch', tabId: state.tabId, module }).catch(() => {});
    }
    ui.module = module;
    ui.panel.classList.add('show');
    ui.fab.classList.add('open');
  }

  function closePanel() {
    if (!state.ui) return;
    state.ui.panel.classList.remove('show');
    state.ui.panel.classList.remove('expanded');
    state.ui.fab.classList.remove('open');
  }

  function renderWidget() {
    const w = state.settings && state.settings.widget;
    if (!w || !w.enabled) {
      if (state.ui) {
        closePanel();
        closeMenu();
        state.ui.wrap.classList.remove('show');
      }
      return;
    }
    const ui = ensureUI();
    ui.wrap.style.top = (w.top || 50) + '%';
    setSide(w.side);
    ui.wrap.classList.add('show');
  }

  function onDocClick(e) {
    if (!state.ui) return;
    if (e.composedPath().includes(state.ui.host)) return;
    closeMenu();
  }
  function onKey(e) {
    if (e.key !== 'Escape') return;
    const ui = state.ui;
    if (ui && ui.icard.classList.contains('show')) { hideInspCard(); return; }
    if (ui && (ui.panel.classList.contains('show') || ui.menu.classList.contains('open'))) { closeMenu(); closePanel(); return; }
    if (inspOn()) setInspector(false);
  }

  /* ============================================================
     Text & Font Inspector
     ============================================================ */
  const GENERIC_FONTS = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif',
    'ui-monospace', 'ui-rounded', 'math', 'emoji', 'fangsong', '-apple-system', 'blinkmacsystemfont']);
  const WEIGHT_NAMES = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };
  const fontAvailCache = new Map();
  let measureCtx = null, pixelCtx = null;

  function inspOn() { return !!(state.settings && state.settings.inspector && state.settings.inspector.enabled); }
  function inspOpt(k) { return !!(state.settings && state.settings.inspector && state.settings.inspector[k]); }

  function setInspector(on) {
    const v = Object.assign({}, state.settings.inspector, { enabled: !!on });
    state.settings.inspector = v;
    syncInspectorUI();
    if (alive()) chrome.storage.sync.set({ inspector: v });
  }

  function syncInspectorUI() {
    const ui = state.ui;
    const on = inspOn();
    if (!ui) { if (on) ensureUI(); return; }
    ui.ipill.classList.toggle('show', on);
    const st = ui.menu.querySelector('[data-action="inspector"] .state');
    if (st) { st.textContent = on ? 'ON' : 'OFF'; st.classList.toggle('on', on); }
    if (!on) { hideInspBox(); hideInspCard(); }
  }

  function parseFamilies(stack) {
    const out = [];
    let cur = '', q = null;
    for (const ch of stack || '') {
      if (q) { if (ch === q) q = null; else cur += ch; }
      else if (ch === '"' || ch === "'") q = ch;
      else if (ch === ',') { if (cur.trim()) out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  // Is `name` actually installed / loaded? (FontFaceSet first, then canvas width test against 3 fallbacks)
  function fontAvailable(name, weight, style) {
    const key = `${name}|${weight}|${style}`;
    if (fontAvailCache.has(key)) return fontAvailCache.get(key);
    let ok = false;
    const lname = name.toLowerCase();
    try {
      for (const ff of document.fonts) {
        if (ff.status === 'loaded' && ff.family.replace(/^["']|["']$/g, '').toLowerCase() === lname) { ok = true; break; }
      }
    } catch { /* ignore */ }
    if (!ok) {
      measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
      const sample = 'mmmmmmmmmmlli1WQ@#&';
      const fam = '"' + name.replace(/"/g, '') + '"';
      for (const base of ['monospace', 'serif', 'sans-serif']) {
        measureCtx.font = `${style} ${weight} 72px ${base}`;
        const w0 = measureCtx.measureText(sample).width;
        measureCtx.font = `${style} ${weight} 72px ${fam}, ${base}`;
        if (measureCtx.measureText(sample).width !== w0) { ok = true; break; }
      }
    }
    fontAvailCache.set(key, ok);
    return ok;
  }

  function renderedFont(cs) {
    const fams = parseFamilies(cs.fontFamily);
    const weight = cs.fontWeight;
    const style = cs.fontStyle === 'normal' ? 'normal' : 'italic';
    for (const f of fams) {
      if (GENERIC_FONTS.has(f.toLowerCase())) return { name: f, generic: true, fams };
      if (fontAvailable(f, weight, style)) return { name: f, generic: false, fams };
    }
    return { name: fams[0] || 'Default', generic: false, fams, unsure: true };
  }

  function parseColor(str) {
    if (!pixelCtx) {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      pixelCtx = c.getContext('2d', { willReadFrequently: true });
    }
    pixelCtx.clearRect(0, 0, 1, 1);
    pixelCtx.fillStyle = 'rgba(0,0,0,0)';
    pixelCtx.fillStyle = str || 'rgba(0,0,0,0)';
    pixelCtx.fillRect(0, 0, 1, 1);
    const d = pixelCtx.getImageData(0, 0, 1, 1).data;
    return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
  }
  const blend = (top, bottom) => ({
    r: Math.round(top.r * top.a + bottom.r * (1 - top.a)),
    g: Math.round(top.g * top.a + bottom.g * (1 - top.a)),
    b: Math.round(top.b * top.a + bottom.b * (1 - top.a)), a: 1
  });
  const toHex = (c) => '#' + [c.r, c.g, c.b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase() +
    (c.a < 1 ? Math.round(c.a * 255).toString(16).padStart(2, '0').toUpperCase() : '');

  function effectiveBg(el) {
    const layers = [];
    let hasImage = false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') hasImage = true;
      const c = parseColor(cs.backgroundColor);
      if (c.a > 0) { layers.push(c); if (c.a >= 1) break; }
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) base = blend(layers[i], base);
    return Object.assign(base, { hasImage });
  }

  function luminance(c) {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function contrastRatio(a, b) {
    const L1 = luminance(a), L2 = luminance(b);
    return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
  }
  const r1 = (n) => Math.round(n * 10) / 10;
  const r2 = (n) => Math.round(n * 100) / 100;

  function textInfo(el) {
    const cs = getComputedStyle(el);
    const rf = renderedFont(cs);
    const size = parseFloat(cs.fontSize) || 16;
    const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const lh = cs.lineHeight === 'normal' ? null : parseFloat(cs.lineHeight);
    const color = parseColor(cs.color);
    const bg = effectiveBg(el);
    const fg = color.a < 1 ? blend(color, bg) : color;
    const ratio = contrastRatio(fg, bg);
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const rect = el.getBoundingClientRect();
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3) : [];
    return {
      tag: el.tagName.toLowerCase(), id: el.id || '', cls,
      font: rf.name, generic: rf.generic, unsure: !!rf.unsure, stack: cs.fontFamily,
      size: r1(size), rem: r2(size / rootSize), pt: r1(size * 0.75),
      weight, weightName: WEIGHT_NAMES[Math.min(900, Math.max(100, Math.round(weight / 100) * 100))] || '',
      style: cs.fontStyle, lineHeight: lh === null ? 'normal' : r1(lh), lineRatio: lh ? r2(lh / size) : null,
      letterSpacing: cs.letterSpacing, wordSpacing: cs.wordSpacing, transform: cs.textTransform,
      decoration: cs.textDecorationLine, align: cs.textAlign, variant: cs.fontVariant,
      color: toHex(color), bg: toHex(bg), bgImage: bg.hasImage,
      contrast: r2(ratio), large, aa: ratio >= (large ? 3 : 4.5), aaa: ratio >= (large ? 4.5 : 7),
      w: Math.round(rect.width), h: Math.round(rect.height),
      _cs: { fontFamily: cs.fontFamily, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle }
    };
  }

  function cssFor(info) {
    const lines = [
      `font-family: ${info.stack};`,
      `font-size: ${info.size}px; /* ${info.rem}rem */`,
      `font-weight: ${info.weight};`,
      info.style !== 'normal' ? `font-style: ${info.style};` : null,
      `line-height: ${info.lineHeight === 'normal' ? 'normal' : info.lineHeight + 'px'};`,
      info.letterSpacing !== 'normal' ? `letter-spacing: ${info.letterSpacing};` : null,
      info.transform !== 'none' ? `text-transform: ${info.transform};` : null,
      `color: ${info.color};`
    ];
    return lines.filter(Boolean).join('\n');
  }

  function themeIsDark() {
    const t = state.settings && state.settings.theme;
    return t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  /* ---------- hover box ---------- */
  function showInspBox(el) {
    const ui = ensureUI();
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) { hideInspBox(); return; }
    Object.assign(ui.ibox.style, { top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', height: r.height + 'px' });
    ui.ibox.classList.add('show');
    const cs = getComputedStyle(el);
    ui.ilabel.textContent = `${renderedFont(cs).name} · ${r1(parseFloat(cs.fontSize))}px · ${cs.fontWeight}`;
    ui.ilabel.classList.add('show');
    const lh = ui.ilabel.offsetHeight || 20;
    const top = r.top - lh - 4 < 4 ? r.bottom + 4 : r.top - lh - 4;
    ui.ilabel.style.top = top + 'px';
    ui.ilabel.style.left = Math.min(Math.max(4, r.left), window.innerWidth - ui.ilabel.offsetWidth - 4) + 'px';
  }
  function hideInspBox() {
    if (!state.ui) return;
    state.ui.ibox.classList.remove('show');
    state.ui.ilabel.classList.remove('show');
  }

  /* ---------- info card ---------- */
  function mk(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function showInspCard(el, selectedText, rect, endEl) {
    const ui = ensureUI();
    const info = textInfo(el);
    let mixed = false;
    if (endEl && endEl !== el) {
      const a = getComputedStyle(el), b = getComputedStyle(endEl);
      mixed = a.fontFamily !== b.fontFamily || a.fontSize !== b.fontSize || a.fontWeight !== b.fontWeight;
    }
    const card = ui.icard;
    card.replaceChildren();
    card.classList.toggle('dark', themeIsDark());

    // Header
    const aa = mk('div', 'aa', 'Aa');
    Object.assign(aa.style, { fontFamily: info._cs.fontFamily, fontWeight: info._cs.fontWeight, fontStyle: info._cs.fontStyle });
    const copy = mk('button', 'btn', 'Copy CSS');
    copy.type = 'button';
    copy.addEventListener('click', () => copyFromPage(cssFor(info), copy));
    const x = mk('button', 'x');
    x.type = 'button';
    x.innerHTML = ICONS.close;
    x.title = 'Close (Esc)';
    x.addEventListener('click', hideInspCard);
    const head = mk('div', 'grow');
    const stackLine = mk('div', 'fsub', (info.unsure ? 'Declared (not detected) · ' : 'Rendered font · ') + info.stack);
    stackLine.title = 'font-family: ' + info.stack;
    head.append(mk('div', 'fname', info.font + (info.generic ? ' (system default)' : '')), stackLine);
    const top = mk('div', 'top');
    top.append(aa, head, copy, x);
    card.append(top);

    // Sample text in the real font
    const sampleText = (selectedText || el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 180);
    if (sampleText) {
      const sample = mk('div', 'sample', sampleText);
      Object.assign(sample.style, { fontFamily: info._cs.fontFamily, fontWeight: info._cs.fontWeight, fontStyle: info._cs.fontStyle });
      card.append(sample);
    }

    // Rows
    const rows = mk('div', 'rows');
    const row = (k, ...v) => { const val = mk('div', 'v'); v.forEach((c) => val.append(c instanceof Node ? c : document.createTextNode(String(c)))); rows.append(mk('div', 'k', k), val); return val; };
    const swatch = (hex) => { const s = mk('span', 'sw'); s.style.background = hex; return s; };
    const tag = (text, kind) => mk('span', 'tag ' + kind, text);

    row('Font size', `${info.size}px`, mk('span', 'fsub', `· ${info.rem}rem · ${info.pt}pt`));
    row('Weight', `${info.weight}`, mk('span', 'fsub', info.weightName), info.style !== 'normal' ? tag(info.style, 'warn') : '');
    row('Line height', info.lineHeight === 'normal' ? 'normal' : `${info.lineHeight}px`, info.lineRatio ? mk('span', 'fsub', `· ${info.lineRatio}`) : '');
    if (info.letterSpacing !== 'normal' && info.letterSpacing !== '0px') row('Letter spacing', info.letterSpacing);
    row('Color', swatch(info.color), mk('span', 'mono', info.color));
    row('Background', swatch(info.bg), mk('span', 'mono', info.bg), info.bgImage ? tag('over image', 'warn') : '');
    row('Contrast', `${info.contrast}:1`, tag(info.aa ? 'AA ✓' : 'AA ✗', info.aa ? 'ok' : 'no'), tag(info.aaa ? 'AAA ✓' : 'AAA ✗', info.aaa ? 'ok' : 'no'));
    const extras = [info.transform !== 'none' ? info.transform : '', info.decoration !== 'none' ? info.decoration : '',
      info.variant !== 'normal' ? info.variant : '', info.align !== 'start' && info.align !== 'left' ? 'align ' + info.align : ''].filter(Boolean);
    if (extras.length) row('Text style', extras.join(' · '));
    const elLabel = `<${info.tag}${info.id ? '#' + info.id : ''}${info.cls.length ? '.' + info.cls.join('.') : ''}>`;
    row('Element', mk('span', 'mono', elLabel)).title = elLabel;
    row('Box size', `${info.w} × ${info.h}px`);
    if (selectedText) {
      const words = selectedText.trim().split(/\s+/).filter(Boolean).length;
      row('Selection', `${selectedText.trim().length} chars · ${words} words`, mixed ? tag('mixed styles', 'warn') : '');
    }
    card.append(rows);

    // Position near the target
    card.classList.add('show');
    const cw = card.offsetWidth, ch = card.offsetHeight;
    const vw = window.innerWidth, vh = window.innerHeight;
    let topPx = rect.bottom + 10;
    if (topPx + ch > vh - 8) topPx = rect.top - ch - 10;
    if (topPx < 8) topPx = Math.max(8, Math.min(vh - ch - 8, rect.top));
    let leftPx = rect.left;
    if (leftPx + cw > vw - 8) leftPx = vw - cw - 8;
    if (leftPx < 8) leftPx = 8;
    // If the card would cover the target, move it beside the target instead.
    if (topPx < rect.bottom && topPx + ch > rect.top) leftPx = rect.right + 12 + cw < vw ? rect.right + 12 : Math.max(8, rect.left - cw - 12);
    card.style.top = topPx + 'px';
    card.style.left = leftPx + 'px';
  }

  function hideInspCard() {
    if (state.ui) state.ui.icard.classList.remove('show');
  }

  async function copyFromPage(text, btn) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch { /* fall back */ }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('style', 'position:fixed;top:-1000px;opacity:0;');
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
    }
    if (btn) { const t = btn.textContent; btn.textContent = ok ? 'Copied ✓' : 'Copy failed'; setTimeout(() => { btn.textContent = t; }, 1200); }
  }

  /* ---------- events ---------- */
  const inOurUI = (e) => !!(state.ui && e.composedPath && e.composedPath().includes(state.ui.host));

  function onInspOver(e) {
    if (!inspOn() || !inspOpt('hover')) return;
    if (inOurUI(e)) { hideInspBox(); return; }
    const el = e.target && e.target.nodeType === 1 ? e.target : null;
    if (!el || el === document.documentElement || el === document.body) { hideInspBox(); return; }
    showInspBox(el);
  }

  function onInspClick(e) {
    if (!inspOn() || !inspOpt('click') || e.button !== 0 || inOurUI(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().trim()) return; // selection card handled on mouseup
    const el = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
    if (el) showInspCard(el, null, el.getBoundingClientRect());
  }

  function onInspMouseUp(e) {
    if (!inspOn() || inOurUI(e)) return;
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      const text = sel.toString();
      if (!text.trim()) return;
      const range = sel.getRangeAt(0);
      const sc = range.startContainer;
      let el = sc.nodeType === 1 ? (sc.childNodes[range.startOffset] && sc.childNodes[range.startOffset].nodeType === 1 ? sc.childNodes[range.startOffset] : sc) : sc.parentElement;
      const ec = range.endContainer;
      const endEl = ec.nodeType === 1 ? ec : ec.parentElement;
      if (!el || (state.ui && el === state.ui.host)) return;
      showInspCard(el, text, range.getBoundingClientRect(), endEl);
    }, 10);
  }

  /* ---------- page typography summary (for the popup) ---------- */
  function collectTypography() {
    state.els.typo = [];
    const fonts = new Map();
    const cache = new Map();
    let total = 0, nodes = 0;
    const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode()) && nodes < 30000) {
      const t = n.nodeValue;
      if (!t || !t.trim()) continue;
      const el = n.parentElement;
      if (!el) continue;
      let rec = cache.get(el);
      if (rec === undefined) {
        if (el.closest('script,style,noscript,template,svg,#' + ROOT_ID) || !isVisible(el)) rec = null;
        else {
          const cs = getComputedStyle(el);
          const rf = renderedFont(cs);
          rec = { font: rf.name, generic: rf.generic, stack: cs.fontFamily, size: r1(parseFloat(cs.fontSize)), weight: parseInt(cs.fontWeight, 10) || 400, italic: cs.fontStyle !== 'normal' };
        }
        cache.set(el, rec);
      }
      if (!rec) continue;
      nodes++;
      const chars = t.trim().length;
      total += chars;
      let f = fonts.get(rec.font);
      if (!f) {
        f = { name: rec.font, generic: rec.generic, stack: rec.stack, chars: 0, els: new Set(), sizes: new Map(), weights: new Map(), italic: false, sample: '', sampleIdx: -1 };
        fonts.set(rec.font, f);
      }
      f.chars += chars;
      f.els.add(el);
      f.sizes.set(rec.size, (f.sizes.get(rec.size) || 0) + chars);
      f.weights.set(rec.weight, (f.weights.get(rec.weight) || 0) + chars);
      if (rec.italic) f.italic = true;
      if (!f.sample && chars > 3) { f.sample = t.trim().replace(/\s+/g, ' ').slice(0, 70); state.els.typo.push(el); f.sampleIdx = state.els.typo.length - 1; }
    }
    const fontList = [...fonts.values()].sort((a, b) => b.chars - a.chars).map((f) => ({
      name: f.name, generic: f.generic, stack: f.stack, share: total ? f.chars / total : 0, elements: f.els.size,
      sizes: [...f.sizes].sort((a, b) => b[1] - a[1]).map((x) => x[0]),
      weights: [...f.weights.keys()].sort((a, b) => a - b), italic: f.italic, sample: f.sample, sampleIdx: f.sampleIdx
    }));

    const scale = [];
    for (const tag of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'li', 'a', 'button', 'blockquote']) {
      const all = Array.from(document.querySelectorAll(tag)).filter((x) => x.textContent.trim() && !x.closest('#' + ROOT_ID));
      if (!all.length) continue;
      const el = all.find((x) => !x.closest(CHROME_SEL) && isVisible(x)) || all.find(isVisible);
      if (!el) continue;
      const ti = textInfo(el);
      state.els.typo.push(el);
      scale.push({ tag, idx: state.els.typo.length - 1, count: all.length, font: ti.font, size: ti.size, rem: ti.rem, weight: ti.weight,
        lineHeight: ti.lineHeight, letterSpacing: ti.letterSpacing, color: ti.color, transform: ti.transform });
    }
    return { fonts: fontList, scale, totalChars: total };
  }

  /* ============================================================
     Dark mode (page)
     ============================================================ */
  function setDarkMode(on) {
    state.darkMode = !!on;
    document.documentElement.classList.toggle('seosync-darkmode', state.darkMode);
    syncHostFilter();
  }
  // Keep our own UI un-inverted when the page dark mode filter is active.
  function syncHostFilter() {
    if (!state.ui) return;
    state.ui.host.style.setProperty('filter', state.darkMode ? 'invert(1) hue-rotate(180deg)' : 'none', 'important');
  }

  /* ============================================================
     Scroll-to & flash
     ============================================================ */
  function scrollToEl(kind, index) {
    const el = (state.els[kind] || [])[index];
    if (!el || !el.isConnected) return { ok: false, reason: 'Element no longer exists — refresh the list.' };
    if (!isVisible(el)) return { ok: false, reason: 'Element is hidden on the page.' };
    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    el.removeAttribute('data-seosync-flash');
    void el.offsetWidth;
    el.setAttribute('data-seosync-flash', '');
    setTimeout(() => el.removeAttribute('data-seosync-flash'), 2400);
    return { ok: true };
  }

  /* ============================================================
     Mutation observer (SPAs / infinite scroll / lazy images)
     ============================================================ */
  function startObserver() {
    state.observer = new MutationObserver((mutations) => {
      if (!alive()) { teardown(); return; }
      let relevant = false;
      for (const m of mutations) {
        if (m.type === 'attributes') { relevant = true; break; }
        if (m.target && m.target.id === ROOT_ID) continue;
        for (const n of m.addedNodes) { if (n.nodeType === 1 && n.id !== ROOT_ID) { relevant = true; break; } }
        if (relevant) break;
        if (m.removedNodes.length) relevant = true;
      }
      if (!relevant) return;
      clearTimeout(state.mutationTimer);
      state.mutationTimer = setTimeout(() => {
        if (hlSettings().mode !== 'off') applyHighlights();
        notifyChanged();
      }, 350);
    });
    state.observer.observe(document.documentElement, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'rel', 'src', 'srcset']
    });
  }

  function notifyChanged() {
    const now = Date.now();
    const wait = Math.max(0, 1500 - (now - state.lastNotify));
    clearTimeout(state.notifyTimer);
    state.notifyTimer = setTimeout(() => {
      state.lastNotify = Date.now();
      if (!alive() || !state.tabId) return;
      chrome.runtime.sendMessage({ type: 'page:changed', tabId: state.tabId, url: location.href }).catch(() => {});
    }, wait);
  }

  /* ============================================================
     Messaging
     ============================================================ */
  function onMessage(msg, sender, sendResponse) {
    if (!msg || !msg.type) return false;
    const respond = (fn) => {
      Promise.resolve().then(fn).then(sendResponse).catch((e) => sendResponse({ error: String(e && e.message || e) }));
      return true;
    };
    switch (msg.type) {
      case 'ping': sendResponse({ ok: true }); return false;
      case 'seo:collect': return respond(() => collectSEO());
      case 'density:collect': return respond(() => collectDensity(msg));
      case 'links:highlighted': return respond(() => ({ links: highlightedLinks(), counts: state.hlCounts, mode: hlSettings().mode }));
      case 'assets:collect': return respond(() => ({ assets: collectAssets(), host: location.hostname }));
      case 'assets:blob': return respond(async () => ({ dataUrl: await blobToDataUrl(msg.url) }));
      case 'typo:collect': return respond(() => collectTypography());
      case 'scrollTo': sendResponse(scrollToEl(msg.kind, msg.index)); return false;
      case 'hl:preview':
        state.previewHl = msg.settings || null;
        applyHighlights();
        sendResponse({ counts: state.hlCounts });
        return false;
      case 'darkmode:get': sendResponse({ on: state.darkMode }); return false;
      case 'darkmode:set':
        setDarkMode(msg.on);
        saveDarkSite(msg.on);
        sendResponse({ on: state.darkMode });
        return false;
      case 'widget:close': closePanel(); sendResponse({ ok: true }); return false;
      case 'widget:expand':
        if (state.ui) state.ui.panel.classList.toggle('expanded', !!msg.on);
        sendResponse({ ok: true }); return false;
      default: return false;
    }
  }

  function saveDarkSite(on) {
    if (!alive()) return;
    chrome.storage.local.get('darkSites', (r) => {
      const sites = (r && r.darkSites) || {};
      if (on) sites[location.hostname] = true; else delete sites[location.hostname];
      chrome.storage.local.set({ darkSites: sites });
    });
  }

  function onStorageChanged(changes, area) {
    if (area !== 'sync') return;
    const stored = {};
    for (const k of Object.keys(changes)) stored[k] = changes[k].newValue;
    const merged = globalThis.seosyncMerge(Object.assign({}, state.settings, stored));
    state.settings = merged;
    if (changes.highlighter) { state.previewHl = null; applyHighlights(); }
    if (changes.widget) renderWidget();
    if (changes.inspector) syncInspectorUI();
  }

  /* ============================================================
     Lifecycle
     ============================================================ */
  function teardown() {
    try { state.observer && state.observer.disconnect(); } catch { /* ignore */ }
    clearTimeout(state.mutationTimer);
    clearTimeout(state.notifyTimer);
    state.listeners.forEach((off) => { try { off(); } catch { /* ignore */ } });
    state.listeners = [];
    try { chrome.runtime.onMessage.removeListener(onMessage); } catch { /* ignore */ }
    try { chrome.storage.onChanged.removeListener(onStorageChanged); } catch { /* ignore */ }
    removeUI();
    if (window.__SEOSYNC__ && window.__SEOSYNC__.teardown === teardown) window.__SEOSYNC__ = null;
  }

  async function init() {
    window.__SEOSYNC__ = { teardown };
    // A stale copy of our host may remain from a previous instance.
    const stale = document.getElementById(ROOT_ID);
    if (stale) stale.remove();

    chrome.runtime.onMessage.addListener(onMessage);
    chrome.storage.onChanged.addListener(onStorageChanged);
    on(document, 'mouseover', onMouseOver, { passive: true, capture: true });
    on(document, 'click', onDocClick, true);
    on(document, 'keydown', onKey, true);
    on(window, 'scroll', () => { hideTooltip(); hideInspBox(); }, { passive: true, capture: true });
    on(document, 'mouseover', onInspOver, { passive: true, capture: true });
    on(window, 'click', onInspClick, true);
    on(document, 'mouseup', onInspMouseUp, true);

    state.settings = await globalThis.seosyncGetSettings();
    applyHighlights();
    renderWidget();
    if (inspOn()) syncInspectorUI();
    startObserver();

    chrome.storage.local.get('darkSites', (r) => {
      if (r && r.darkSites && r.darkSites[location.hostname]) setDarkMode(true);
    });
    try {
      const r = await chrome.runtime.sendMessage({ type: 'getTabId' });
      state.tabId = r && r.tabId;
    } catch { /* ignore */ }
  }

  init();
})();
