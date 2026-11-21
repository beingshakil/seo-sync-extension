/* SEO Sync — background service worker
   - State sync & defaults
   - HTTP header inspection (X-Robots-Tag, status, Link canonical)
   - robots.txt / sitemap checks
   - Downloads
   - User-Agent switcher (declarativeNetRequest session rules, per tab)
   - Disable JavaScript per site (contentSettings)
   - Keyboard commands */
importScripts('shared.js');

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

  ensureContent: ({ tabId }) => ensureContent(tabId)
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

/* ---------------- Keyboard commands ---------------- */
chrome.commands.onCommand.addListener(async (command) => {
  const s = await seosyncGetSettings();
  if (command === 'toggle-highlighter') {
    s.highlighter.mode = s.highlighter.mode === 'off' ? 'all' : 'off';
    await chrome.storage.sync.set({ highlighter: s.highlighter });
  } else if (command === 'toggle-widget') {
    s.widget.enabled = !s.widget.enabled;
    await chrome.storage.sync.set({ widget: s.widget });
  } else if (command === 'toggle-inspector') {
    s.inspector.enabled = !s.inspector.enabled;
    await chrome.storage.sync.set({ inspector: s.inspector });
  }
});
