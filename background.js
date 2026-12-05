/* SEO Sync — background service worker
   - State sync & defaults
   - HTTP header inspection (X-Robots-Tag, status, Link canonical)
   - robots.txt / sitemap checks
   - Downloads
   - User-Agent switcher (declarativeNetRequest session rules, per tab)
   - Disable JavaScript per site (contentSettings)
   - Technology detection (lib/tech.js)
   - Whois via RDAP, DNS via DNS-over-HTTPS
   - Keyboard commands */
importScripts('shared.js', 'lib/tech.js');

const UA_PRESETS = {
  googlebot_mobile: 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.204 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  googlebot_desktop: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  bingbot: 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  desktop_chrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
};

const ALL_RESOURCE_TYPES = ['main_frame', 'sub_frame', 'stylesheet', 'script', 'image', 'font', 'object',
  'xmlhttprequest', 'ping', 'media', 'websocket', 'other'];

chrome.runtime.onInstalled.addListener(async () => {
  // Write defaults only for keys that don't exist yet (never overwrite user prefs).
  const keys = Object.keys(SEOSYNC_DEFAULTS);
  const stored = await chrome.storage.sync.get(keys);
  const missing = {};
  for (const k of keys) if (stored[k] === undefined) missing[k] = SEOSYNC_DEFAULTS[k];
  if (Object.keys(missing).length) await chrome.storage.sync.set(missing);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [tabId] }).catch(() => {});
});

/* ---------------- Message router ---------------- */
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const handler = HANDLERS[msg && msg.type];
  if (!handler) return false; // not for the background (e.g. embedded:switch)
  Promise.resolve()
    .then(() => handler(msg, sender))
    .then((res) => sendResponse(res))
    .catch((err) => sendResponse({ error: String(err && err.message || err) }));
  return true;
});

const HANDLERS = {
  getTabId: (msg, sender) => ({ tabId: sender.tab ? sender.tab.id : null }),

  inspectUrl: ({ url }) => inspectUrl(url),

  checkRobots: ({ origin, path }) => checkRobots(origin, path),

  checkUrl: async ({ url }) => {
    try {
      const res = await fetchWithTimeout(url, { method: 'GET', cache: 'no-store', redirect: 'follow' }, 10000, true);
      return { status: res.status, ok: res.ok, finalUrl: res.url, contentType: res.headers.get('content-type') || '' };
    } catch (e) {
      return { status: 0, ok: false, error: String(e.message || e) };
    }
  },

  download: async ({ url, filename, saveAs }) => {
    const opts = { url, conflictAction: 'uniquify', saveAs: !!saveAs };
    if (filename) opts.filename = filename;
    const id = await chrome.downloads.download(opts);
    return { id };
  },

  'ua:get': async ({ tabId }) => {
    const rules = await chrome.declarativeNetRequest.getSessionRules();
    const rule = rules.find((r) => r.id === tabId);
    if (!rule) return { preset: 'default', value: '' };
    const value = rule.action.requestHeaders[0].value;
    const preset = Object.keys(UA_PRESETS).find((k) => UA_PRESETS[k] === value) || 'custom';
    return { preset, value };
  },

  'ua:set': async ({ tabId, preset, custom }) => {
    const value = preset === 'custom' ? (custom || '').trim() : UA_PRESETS[preset];
    const addRules = value ? [{
      id: tabId,
      priority: 1,
      action: { type: 'modifyHeaders', requestHeaders: [{ header: 'user-agent', operation: 'set', value }] },
      condition: { tabIds: [tabId], resourceTypes: ALL_RESOURCE_TYPES }
    }] : [];
    await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [tabId], addRules });
    await chrome.tabs.reload(tabId, { bypassCache: true });
    return { ok: true };
  },

  'js:get': async ({ url }) => {
    const { setting } = await chrome.contentSettings.javascript.get({ primaryUrl: url });
    return { enabled: setting !== 'block' };
  },

  'js:set': async ({ url, enabled, tabId }) => {
    const u = new URL(url);
    const primaryPattern = `${u.protocol}//${u.hostname}/*`;
    await chrome.contentSettings.javascript.set({ primaryPattern, setting: enabled ? 'allow' : 'block' });
    if (tabId) await chrome.tabs.reload(tabId);
    return { ok: true };
  },

  ensureContent: ({ tabId }) => ensureContent(tabId),

  'tech:detect': ({ tabId, url }) => detectTech(tabId, url),

  'rdap:lookup': ({ host }) => rdapLookup(host),

  'dns:lookup': ({ host }) => dnsLookup(host)
};

/* ---------------- Helpers ---------------- */
async function fetchWithTimeout(url, opts, ms, abortBody) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
    if (abortBody) setTimeout(() => ctrl.abort(), 0); // headers are enough — drop the body
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function inspectUrl(url) {
  const t0 = Date.now();
  try {
    const res = await fetchWithTimeout(url, { method: 'GET', cache: 'no-store', credentials: 'include', redirect: 'follow' }, 15000, true);
    const headers = {};
    res.headers.forEach((v, k) => { headers[k] = v; });
    let linkCanonical = '';
    const link = headers['link'] || '';
    const m = link.match(/<([^>]+)>\s*;[^,]*rel=["']?canonical["']?/i);
    if (m) linkCanonical = m[1];
    return {
      ok: true,
      status: res.status,
      statusText: res.statusText,
      redirected: res.redirected,
      finalUrl: res.url,
      timeMs: Date.now() - t0,
      xRobotsTag: headers['x-robots-tag'] || '',
      linkCanonical,
      headers
    };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
}

/* robots.txt: fetch, extract sitemaps and evaluate whether `path` is allowed for Googlebot / * */
async function checkRobots(origin, path) {
  const url = origin + '/robots.txt';
  try {
    const res = await fetchWithTimeout(url, { cache: 'no-store', redirect: 'follow' }, 10000, false);
    if (!res.ok) return { url, status: res.status, exists: false, sitemaps: [], allowed: true, rule: '' };
    const text = (await res.text()).slice(0, 500000);
    const sitemaps = [];
    text.replace(/^\s*sitemap\s*:\s*(\S+)/gim, (_, s) => { sitemaps.push(s); return _; });
    const verdict = evaluateRobots(text, path || '/', 'googlebot');
    return { url, status: res.status, exists: true, sitemaps, allowed: verdict.allowed, rule: verdict.rule, agent: verdict.agent };
  } catch (e) {
    return { url, status: 0, exists: false, sitemaps: [], allowed: true, rule: '', error: String(e.message || e) };
  }
}

function evaluateRobots(text, path, bot) {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (let line of text.split(/\r?\n/)) {
    line = line.replace(/#.*$/, '').trim();
    if (!line) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();
    if (key === 'user-agent') {
      if (!lastWasAgent || !current) { current = { agents: [], rules: [] }; groups.push(current); }
      current.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (!current) continue;
      if (key === 'allow' || key === 'disallow') current.rules.push({ type: key, pattern: val });
    }
  }
  let group = groups.find((g) => g.agents.some((a) => a !== '*' && bot.startsWith(a)));
  let agent = bot;
  if (!group) { group = groups.find((g) => g.agents.includes('*')); agent = '*'; }
  if (!group) return { allowed: true, rule: '', agent: '' };

  let best = null;
  for (const r of group.rules) {
    if (r.type === 'disallow' && r.pattern === '') continue;
    if (robotsMatch(r.pattern, path)) {
      const len = r.pattern.length;
      if (!best || len > best.len || (len === best.len && r.type === 'allow')) best = { len, rule: r };
    }
  }
  if (!best) return { allowed: true, rule: '', agent };
  return { allowed: best.rule.type === 'allow', rule: `${best.rule.type === 'allow' ? 'Allow' : 'Disallow'}: ${best.rule.pattern}`, agent };
}

function robotsMatch(pattern, path) {
  const anchored = pattern.endsWith('$');
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const re = '^' + body.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (anchored ? '$' : '');
  try { return new RegExp(re).test(path); } catch { return false; }
}

async function ensureContent(tabId) {
  try {
    const res = await chrome.tabs.sendMessage(tabId, { type: 'ping' });
    if (res && res.ok) return { ok: true };
  } catch { /* not injected */ }
  try {
    await chrome.scripting.insertCSS({ target: { tabId }, files: ['content.css'] });
    await chrome.scripting.executeScript({ target: { tabId }, files: ['shared.js', 'content.js'] });
    return { ok: true, injected: true };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
}

/* ---------------- Technology detection ---------------- */
async function detectTech(tabId, url) {
  const T = self.SEOSYNC_TECH;
  const [res, head] = await Promise.all([
    chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, world: 'MAIN', func: T.probe, args: [T.spec] }),
    url ? inspectUrl(url) : Promise.resolve(null)
  ]);
  const sig = res && res[0] && res[0].result;
  if (!sig) throw new Error('The page did not respond.');
  return { techs: T.match(sig, head && head.ok ? head.headers : {}), headersChecked: !!(head && head.ok) };
}

/* ---------------- Whois (RDAP) ----------------
   The registry's RDAP server for a TLD comes from IANA's bootstrap file, cached for a week. */
const RDAP_BOOTSTRAP_URL = 'https://data.iana.org/rdap/dns.json';
let rdapMap = null;

async function rdapServers() {
  if (rdapMap) return rdapMap;
  const { rdapBootstrap: cached } = await chrome.storage.local.get('rdapBootstrap');
  if (cached && cached.map && Date.now() - cached.t < 7 * 864e5) return (rdapMap = cached.map);
  try {
    const res = await fetchWithTimeout(RDAP_BOOTSTRAP_URL, { cache: 'no-store', credentials: 'omit' }, 15000, false);
    if (!res.ok) throw new Error('IANA RDAP list returned HTTP ' + res.status);
    const json = await res.json();
    const map = {};
    for (const [tlds, urls] of json.services || []) {
      const base = (urls || []).find((u) => u.startsWith('https://')) || (urls || [])[0];
      if (base) for (const t of tlds) map[String(t).toLowerCase()] = base.endsWith('/') ? base : base + '/';
    }
    rdapMap = map;
    chrome.storage.local.set({ rdapBootstrap: { t: Date.now(), map } }).catch(() => {});
    return map;
  } catch (e) {
    if (cached && cached.map) return (rdapMap = cached.map); // stale beats nothing
    throw e;
  }
}

async function fetchJson(url, ms) {
  const res = await fetchWithTimeout(url, {
    cache: 'no-store', credentials: 'omit', redirect: 'follow', headers: { accept: 'application/rdap+json, application/json' }
  }, ms || 15000, false);
  let json = null;
  try { json = await res.json(); } catch { /* not JSON */ }
  return { status: res.status, ok: res.ok, json };
}

const isIpOrLocal = (host) => !host || !host.includes('.') || /^[\d.]+$/.test(host) || host.includes(':') || /\.(?:local|localhost|test|internal)$/.test(host);

async function rdapLookup(host) {
  host = String(host || '').toLowerCase().replace(/\.$/, '');
  const domain = seosyncRegistrableDomain(host);
  if (isIpOrLocal(domain)) return { ok: false, reason: 'not-domain', domain };
  const tld = domain.split('.').pop();
  const base = (await rdapServers())[tld];
  if (!base) return { ok: false, reason: 'no-rdap', domain, tld };

  // If the suffix guess was wrong (unknown two-level suffix), retry with one more label.
  const labels = host.replace(/^www\./, '').split('.');
  const n = domain.split('.').length;
  const candidates = [domain];
  if (labels.length > n) candidates.push(labels.slice(-(n + 1)).join('.'));

  let last = null;
  for (const name of candidates) {
    const url = base + 'domain/' + encodeURIComponent(name);
    last = await fetchJson(url);
    if (last.ok && last.json) {
      // Registrar RDAP ("related" link) usually adds abuse contacts and registrant details.
      let related = null;
      const link = (last.json.links || []).find((l) => l && l.rel === 'related' && /^https:/.test(l.href || '') &&
        (!l.type || /json/.test(l.type)) && l.href !== url);
      if (link) {
        try { const r = await fetchJson(link.href, 10000); if (r.ok && r.json) related = { url: link.href, json: r.json }; } catch { /* optional */ }
      }
      return { ok: true, domain: name, server: new URL(base).hostname, url, json: last.json, related };
    }
    if (last.status !== 404) break;
  }
  if (last && last.status === 404) return { ok: false, reason: 'not-found', domain };
  return { ok: false, reason: 'error', domain, error: last ? `The registry's RDAP server returned HTTP ${last.status}.` : 'No response.' };
}

/* ---------------- DNS (DNS-over-HTTPS, Google Public DNS) ---------------- */
const DNS_TYPES = { A: 1, NS: 2, CNAME: 5, SOA: 6, MX: 15, TXT: 16, AAAA: 28, CAA: 257 };

async function dohQuery(name, type) {
  const url = `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`;
  const res = await fetchWithTimeout(url, { cache: 'no-store', credentials: 'omit' }, 10000, false);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const j = await res.json();
  const want = DNS_TYPES[type];
  return { status: j.Status, records: (j.Answer || []).filter((a) => a.type === want).map((a) => ({ name: a.name, ttl: a.TTL, data: a.data })) };
}

async function dnsLookup(host) {
  host = String(host || '').toLowerCase().replace(/\.$/, '');
  const domain = seosyncRegistrableDomain(host);
  if (isIpOrLocal(domain)) return { ok: false, reason: 'not-domain', domain };
  const queries = [['A', host], ['AAAA', host], ['CNAME', host], ['NS', domain], ['MX', domain], ['TXT', domain],
    ['TXT', '_dmarc.' + domain, 'DMARC'], ['CAA', domain], ['SOA', domain]];
  const sections = await Promise.all(queries.map(async ([type, name, label]) => {
    try { return Object.assign({ type, label: label || type, name }, await dohQuery(name, type)); }
    catch (e) { return { type, label: label || type, name, records: [], error: String(e.message || e) }; }
  }));
  return { ok: true, host, domain, resolver: 'Google Public DNS', sections };
}

/* ---------------- Keyboard commands ---------------- */
chrome.commands.onCommand.addListener(async (command) => {
  const s = await seosyncGetSettings();
  if (command === 'toggle-highlighter') {
    s.highlighter.mode = s.highlighter.mode === 'off' ? (s.highlighter.lastMode || 'all') : 'off';
    await chrome.storage.sync.set({ highlighter: s.highlighter });
  } else if (command === 'toggle-widget') {
    s.widget.enabled = !s.widget.enabled;
    await chrome.storage.sync.set({ widget: s.widget });
  } else if (command === 'toggle-inspector') {
    s.inspector.enabled = !s.inspector.enabled;
    await chrome.storage.sync.set({ inspector: s.inspector });
  }
});
