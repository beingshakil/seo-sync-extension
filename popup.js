/* SEO Sync — popup / embedded panel controller.
   Runs both as the toolbar popup and inside the floating widget iframe (?embedded=1&tabId=N&module=x). */
'use strict';

/* =====================================================================
   Icons (static, trusted markup)
   ===================================================================== */
const svg = (p, sw = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICON = {
  seo: svg('<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>'),
  link: svg('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  image: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>'),
  settings: svg('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'),
  refresh: svg('<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
  expand: svg('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'),
  collapse: svg('<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>'),
  close: svg('<path d="M18 6 6 18M6 6l12 12"/>', 2.2),
  copy: svg('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>', 2.6),
  download: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>'),
  external: svg('<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
  alert: svg('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'),
  info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'),
  ok: svg('<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><path d="M22 4 12 14l-3-3"/>'),
  xc: svg('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>'),
  caret: svg('<path d="m9 18 6-6-6-6"/>', 2.4),
  lock: svg('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
  locate: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
  zip: svg('<path d="M21 8v13H3V3h12z"/><path d="M15 3v5h6M10 6h1M10 9h1M10 12h1M9.5 15h2v3h-2z"/>'),
  file: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>'),
  type: svg('<path d="M4 7V5h12v2M10 5v14M7 19h6"/><path d="m15 13 6 2.5-2.6 1-1 2.6z"/>'),
  // SEO tab bar
  book: svg('<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>'),
  doc: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
  braces: svg('<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5a2 2 0 0 0 2 2h1M16 3h1a2 2 0 0 1 2 2v5a2 2 0 0 0 2 2 2 2 0 0 0-2 2v5a2 2 0 0 1-2 2h-1"/>'),
  share: svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'),
  gauge: svg('<path d="m12 14 4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>'),
  // Overview rows
  textT: svg('<path d="M4 7V4h16v3M9 20h6M12 4v16"/>'),
  message: svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>'),
  target: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>'),
  bot: svg('<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13v2M15 13v2M2 14h2M20 14h2"/>'),
  server: svg('<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>'),
  tag: svg('<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
  zap: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  idcard: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="10" r="2.5"/><path d="M8 17a4 4 0 0 1 8 0"/>'),
  translate: svg('<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  pulse: svg('<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'),
  phone: svg('<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>'),
  code: svg('<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>'),
  list: svg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  widget: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="16" cy="12" r="2.5"/>'),
  calendar: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  percent: svg('<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>'),
  layers: svg('<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>'),
  globe: svg('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20"/>'),
  userSearch: svg('<circle cx="10" cy="8" r="4"/><path d="M2 21a8 8 0 0 1 11.5-7.2"/><circle cx="18" cy="17" r="3"/><path d="m22 21-1.8-1.8"/>'),
  // Status pills
  tick: svg('<path d="M20 6 9 17l-5-5"/>', 3.4),
  x: svg('<path d="M18 6 6 18M6 6l12 12"/>', 3.4),
  bang: svg('<path d="M12 4v10M12 20h.01"/>', 3.6)
};

/* =====================================================================
   DOM helpers
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);

function h(tag, props, ...children) {
  const node = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'html') node.innerHTML = v;            // trusted static markup only (icons)
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else if (v === true) node.setAttribute(k, '');
      else node.setAttribute(k, v);
    }
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}
const icon = (name, cls) => h('span', { class: cls || 'ic', html: ICON[name], style: { display: 'inline-flex', width: '14px', height: '14px' } });
const badge = (text, kind, extra) => h('span', { class: `badge ${kind || ''} ${extra || ''}` }, text);
const isHttp = (u) => /^https?:\/\//i.test(u || '');
const safeLink = (url, text, cls) => isHttp(url)
  ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', class: cls, title: url, onclick: (e) => { e.stopPropagation(); e.preventDefault(); openTab(url); } }, text || url)
  : h('span', { class: cls, title: url }, text || url);
const fmtNum = (n) => (n || 0).toLocaleString();
const chars = (s) => [...(s || '')].length;

function toast(msg, ms = 1800) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } }, text);
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  if (btn) {
    btn.classList.add('done');
    btn.innerHTML = ICON.check;
    setTimeout(() => { btn.classList.remove('done'); btn.innerHTML = ICON.copy; }, 1300);
  }
  toast('Copied to clipboard');
}
const copyBtn = (getText, title) => {
  const b = h('button', { class: 'copy-btn', title: title || 'Copy', html: ICON.copy });
  b.addEventListener('click', (e) => { e.stopPropagation(); copyText(typeof getText === 'function' ? getText() : getText, b); });
  return b;
};

function openTab(url) { chrome.tabs.create({ url }); }

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  chrome.downloads.download({ url, filename, conflictAction: 'uniquify' }, () => {
    if (chrome.runtime.lastError) toast('Download failed: ' + chrome.runtime.lastError.message, 3000);
  });
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function csvCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;           // CSV injection guard
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function toCSV(rows) { return '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'); }
function exportCSV(rows, name) { downloadBlob(new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8' }), `${fileSafe(App.host)}-${name}.csv`); }
function fileSafe(s) {
  return String(s || 'file').replace(/[\\/:*?"<>|\x00-\x1f]+/g, '-').replace(/^[.\s-]+|[.\s]+$/g, '').slice(0, 90) || 'file';
}

let _canvas;
function textWidth(text, font) {
  _canvas = _canvas || document.createElement('canvas');
  const ctx = _canvas.getContext('2d');
  ctx.font = font;
  return Math.round(ctx.measureText(text || '').width);
}

function sendTab(msg) { return chrome.tabs.sendMessage(App.tabId, msg, { frameId: 0 }); }
function bg(msg) { return chrome.runtime.sendMessage(msg); }

function emptyState(iconName, title, text) {
  return h('div', { class: 'empty-state' }, h('div', { html: ICON[iconName] }), h('b', null, title), text ? h('div', null, text) : null);
}
function loading(text) { return h('div', { class: 'state-full' }, h('div', { class: 'spinner' }), h('div', null, text || 'Scanning page…')); }

function seg(options, value, onChange, cls) {
  const wrap = h('div', { class: 'seg ' + (cls || '') });
  options.forEach(([val, label]) => {
    const b = h('button', { class: val === value ? 'active' : '', type: 'button' }, label);
    b.addEventListener('click', () => {
      wrap.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      onChange(val);
    });
    wrap.append(b);
  });
  return wrap;
}
function toggle(label, checked, onChange) {
  const input = h('input', { type: 'checkbox' });
  input.checked = !!checked;
  input.addEventListener('change', () => onChange(input.checked));
  return h('label', { class: 'switch' }, input, h('span', { class: 'track' }), label ? h('span', null, label) : null);
}
function stat(k, v, cls, title) { return h('div', { class: 'stat ' + (cls || ''), title: title || '' }, h('div', { class: 'k' }, k), h('div', { class: 'v' }, v)); }
function alertBox(kind, text) {
  const ic = { bad: 'xc', warn: 'alert', good: 'ok', info: 'info' }[kind];
  return h('div', { class: 'alert ' + kind }, h('span', { html: ICON[ic] }), h('div', null, text));
}
function scrollToOnPage(kind, index) {
  sendTab({ type: 'scrollTo', kind, index }).then((r) => {
    if (r && !r.ok) toast(r.reason || 'Could not locate element', 2400);
  }).catch(() => toast('Page not reachable — try refreshing.'));
}

/* Lightweight tooltip for any element with data-tip (hover or keyboard focus). */
const Tip = {
  el: null,
  cur: null,
  init() {
    Tip.el = h('div', { class: 'tooltip', role: 'tooltip' });
    document.body.append(Tip.el);
    const track = (e) => {
      const t = e.target instanceof Element ? e.target.closest('[data-tip]') : null;
      if (t) Tip.show(t); else Tip.hide();
    };
    document.addEventListener('mouseover', track);
    document.addEventListener('focusin', track);
    document.addEventListener('focusout', Tip.hide);
    document.documentElement.addEventListener('mouseleave', Tip.hide);
    document.addEventListener('scroll', Tip.hide, true);
  },
  show(t) {
    if (Tip.cur === t) return;
    Tip.cur = t;
    const el = Tip.el;
    el.textContent = t.dataset.tip;
    el.classList.add('show');
    const r = t.getBoundingClientRect();
    const x = Math.max(8, Math.min(r.left + r.width / 2 - el.offsetWidth / 2, innerWidth - el.offsetWidth - 8));
    const below = r.bottom + 8;
    const y = below + el.offsetHeight > innerHeight - 8 ? r.top - el.offsetHeight - 8 : below;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  },
  hide() {
    Tip.cur = null;
    if (Tip.el) Tip.el.classList.remove('show');
  }
};

const helpTip = (text) => h('span', { class: 'help', tabindex: '0', 'data-tip': text, 'aria-label': text }, '?');

/* Solid status pill: ✓ good, ! warn, ✕ bad. A tip on a warn/bad pill adds a "?" marker. */
function pill(text, kind, tip) {
  const ic = { good: ICON.tick, warn: ICON.bang, bad: ICON.x }[kind];
  return h('span', { class: 'badge ' + (kind || ''), 'data-tip': tip || null, tabindex: tip ? '0' : null },
    ic ? h('span', { class: 'bi', html: ic }) : null,
    text,
    tip && (kind === 'bad' || kind === 'warn') ? h('span', { class: 'bq' }, '?') : null);
}

/* Small muted line under a row value; null when every child is empty. */
function mx(...children) {
  return children.flat().some((c) => c != null && c !== false && c !== '') ? h('div', { class: 'mx' }, ...children) : null;
}

/* Overview row: icon tile + title + help, pill on the right, value underneath. */
function metaRow({ icon: ic, title, help, pill: p, value, kind, copy, extra }) {
  return h('div', { class: 'mrow' },
    h('div', { class: 'mrow-h' },
      h('span', { class: 'mi', html: ICON[ic] }),
      h('span', { class: 'mt' }, title),
      help ? helpTip(help) : null,
      h('span', { class: 'spacer' }),
      copy ? copyBtn(copy, `Copy ${title}`) : null,
      p),
    h('div', { class: 'mv' + (kind ? ' ' + kind : '') }, value),
    extra);
}

/* =====================================================================
   App state
   ===================================================================== */
const params = new URLSearchParams(location.search);
const App = {
  embedded: params.get('embedded') === '1',
  tabId: params.get('tabId') ? Number(params.get('tabId')) : null,
  tab: null,
  url: '',
  host: '',
  restricted: false,
  settings: null,
  module: null,
  seo: null,
  seoTab: 'overview',
  net: null,
  links: { exclude: false, type: 'internal', follow: 'all', q: '', limit: 300 },
  imgFilter: 'all',
  assets: null,
  assetState: { filter: 'all', hideSmall: false, selected: new Set(), q: '' },
  density: null,
  tech: null,
  whois: null,
  dns: null,
  pageChanged: false
};

/* =====================================================================
   Theme
   ===================================================================== */
const darkMQ = window.matchMedia('(prefers-color-scheme: dark)');
function resolvedTheme() {
  const t = App.settings ? App.settings.theme : 'system';
  return t === 'system' ? (darkMQ.matches ? 'dark' : 'light') : t;
}
function applyTheme() {
  const t = resolvedTheme();
  document.documentElement.dataset.theme = t;
  $('#btnTheme').innerHTML = t === 'dark' ? ICON.sun : ICON.moon;
}
darkMQ.addEventListener('change', applyTheme);

/* Top-bar quick toggle mirrors settings.widget.enabled. */
function syncWidgetBtn() {
  const b = $('#btnWidget');
  const on = !!(App.settings && App.settings.widget.enabled);
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', String(on));
}

function saveSetting(key, value) {
  App.settings[key] = value;
  return chrome.storage.sync.set({ [key]: value });
}

/* =====================================================================
   Bootstrap
   ===================================================================== */
async function init() {
  if (App.embedded) document.body.classList.add('embedded');
  Tip.init();
  App.settings = await seosyncGetSettings();
  applyTheme();
  $('#version').textContent = 'v' + chrome.runtime.getManifest().version;

  // Rail icons
  const railIcons = { seo: 'seo', density: 'percent', tech: 'layers', whois: 'globe', highlighter: 'link', assets: 'image', inspector: 'type', settings: 'settings' };
  document.querySelectorAll('.rail-btn').forEach((b) => {
    b.querySelector('.ri').innerHTML = ICON[railIcons[b.dataset.module]];
    b.addEventListener('click', () => switchModule(b.dataset.module));
  });
  $('#btnRefresh').innerHTML = ICON.refresh;
  $('#btnExpand').innerHTML = ICON.expand;
  $('#btnClose').innerHTML = ICON.close;
  $('#btnTheme').addEventListener('click', () => {
    saveSetting('theme', resolvedTheme() === 'dark' ? 'light' : 'dark');
    applyTheme();
    if (App.module === 'settings') switchModule('settings');
  });
  $('#btnRefresh').addEventListener('click', refreshModule);
  $('#btnWidget .wt-ic').innerHTML = ICON.widget;
  syncWidgetBtn();
  $('#btnWidget').addEventListener('click', () => {
    const on = !App.settings.widget.enabled;
    saveSetting('widget', Object.assign({}, App.settings.widget, { enabled: on }));
    syncWidgetBtn();
    toast(on ? 'Floating widget on: shown on every page' : 'Floating widget off');
    if (App.module === 'settings') switchModule('settings');
  });
  $('#btnClose').addEventListener('click', () => sendTab({ type: 'widget:close' }).catch(() => {}));
  let expanded = false;
  $('#btnExpand').addEventListener('click', () => {
    expanded = !expanded;
    $('#btnExpand').innerHTML = expanded ? ICON.collapse : ICON.expand;
    sendTab({ type: 'widget:expand', on: expanded }).catch(() => {});
  });

  // Resolve the inspected tab
  try {
    App.tab = App.tabId ? await chrome.tabs.get(App.tabId) : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  } catch { App.tab = null; }
  if (App.tab) {
    App.tabId = App.tab.id;
    App.url = App.tab.url || App.tab.pendingUrl || '';
    try { App.host = new URL(App.url).hostname; } catch { App.host = ''; }
    $('#pageUrl').textContent = App.url || 'Unknown page';
    $('#pageUrl').title = App.url;
    if (App.tab.favIconUrl && isHttp(App.tab.favIconUrl)) $('#pageFav').src = App.tab.favIconUrl;
  }
  App.restricted = !App.tab || !isHttp(App.url);
  if (!App.restricted) {
    const r = await bg({ type: 'ensureContent', tabId: App.tabId }).catch(() => null);
    if (!r || !r.ok) App.restricted = true;
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg) return;
    if (msg.type === 'embedded:switch' && App.embedded && msg.tabId === App.tabId) switchModule(msg.module);
    if (msg.type === 'page:changed' && msg.tabId === App.tabId) onPageChanged();
  });

  const start = params.get('module') || App.settings.defaultModule || 'seo';
  switchModule(start);
}

function onPageChanged() {
  if (App.module === 'highlighter') { Highlighter.refreshList(); return; }
  App.pageChanged = true;
  $('#btnRefresh').title = 'Page content changed — click to re-scan';
  $('#btnRefresh').style.color = 'var(--primary)';
}

function restrictedState() {
  return h('div', { class: 'state-full' },
    h('div', { html: ICON.lock }),
    h('b', null, 'This page can’t be inspected'),
    h('div', null, 'Chrome blocks extensions on internal pages (chrome://, the Web Store, PDF viewer, local files). Open a regular website and try again.'));
}

function switchModule(name) {
  if (!Modules[name]) name = 'seo';
  App.module = name;
  document.querySelectorAll('.rail-btn').forEach((b) => b.classList.toggle('active', b.dataset.module === name));
  const main = $('#main');
  main.replaceChildren();
  if (App.restricted && name !== 'settings') { main.append(restrictedState()); return; }
  Modules[name].render(main);
}

async function refreshModule() {
  const btn = $('#btnRefresh');
  btn.classList.add('spin');
  btn.style.color = '';
  btn.title = 'Re-scan page';
  App.pageChanged = false;
  if (App.module === 'seo') { App.seo = null; App.net = null; }
  if (App.module === 'assets') { App.assets = null; App.assetState.selected.clear(); }
  if (App.module === 'density') App.density = null;
  if (App.module === 'tech') App.tech = null;
  if (App.module === 'whois') { App.whois = null; App.dns = null; }
  switchModule(App.module);
  setTimeout(() => btn.classList.remove('spin'), 600);
}

/* =====================================================================
   MODULE 1 — Detailed SEO
   ===================================================================== */
const SEO_TABS = [
  ['overview', 'Overview', 'book'], ['headings', 'Headings', 'doc'], ['links', 'Links', 'link'], ['images', 'Images', 'image'],
  ['schema', 'Schema', 'braces'], ['social', 'Social', 'share'], ['advanced', 'Advanced', 'gauge']
];

const SEO = {
  async render(main) {
    if (!App.seo) {
      main.append(loading('Auditing page…'));
      try {
        App.seo = await sendTab({ type: 'seo:collect' });
        if (!App.seo || App.seo.error) throw new Error(App.seo && App.seo.error);
      } catch (e) {
        main.replaceChildren(h('div', { class: 'state-full' }, h('div', { html: ICON.alert }), h('b', null, 'Could not read the page'), h('div', null, 'Reload the tab and try again.')));
        return;
      }
      App.net = SEO.loadNetwork(App.seo);
      if (App.module !== 'seo') return;
      main.replaceChildren();
    }
    const d = App.seo;
    const httpLinks = d.links.filter((l) => l.type !== 'other');
    const counts = {
      headings: d.headings.length,
      links: httpLinks.length,
      images: d.images.length,
      schema: d.schema.length
    };
    const tabs = h('div', { class: 'tabs' });
    const pane = h('div', { class: 'pane' });
    SEO_TABS.forEach(([id, label, ic]) => {
      const t = h('button', {
        class: 'tab' + (App.seoTab === id ? ' active' : ''), type: 'button',
        title: counts[id] !== undefined ? `${label}: ${fmtNum(counts[id])}` : null
      }, h('span', { class: 'tab-ic', html: ICON[ic] }), label);
      t.addEventListener('click', () => {
        App.seoTab = id;
        tabs.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
        t.classList.add('active');
        SEO.renderTab(pane);
      });
      tabs.append(t);
    });
    main.append(tabs, pane);
    SEO.renderTab(pane);
  },

  renderTab(pane) {
    pane.replaceChildren();
    pane.scrollTop = 0;
    const fn = { overview: tabOverview, headings: tabHeadings, links: tabLinks, images: tabImages, schema: tabSchema, social: tabSocial, advanced: tabAdvanced }[App.seoTab];
    pane.append(fn(App.seo, pane));
  },

  loadNetwork(d) {
    const sitemapUrl = d.origin + '/sitemap.xml';
    return Promise.all([
      bg({ type: 'inspectUrl', url: d.url }).catch(() => null),
      bg({ type: 'checkRobots', origin: d.origin, path: d.path }).catch(() => null),
      bg({ type: 'checkUrl', url: sitemapUrl }).catch(() => null)
    ]).then(([inspect, robots, sitemap]) => ({ inspect, robots, sitemap, sitemapUrl }));
  }
};

/* Re-render a slot once async network data is available. */
function asyncSlot(build, tag = 'div') {
  const slot = h(tag, tag === 'span' ? { class: 'slot' } : null);
  slot.append(build(null));
  if (App.net) App.net.then((net) => { if (slot.isConnected) slot.replaceChildren(build(net)); });
  return slot;
}

/* ---------------- Tab: Overview ---------------- */
function lengthStatus(len, min, max) {
  if (!len) return ['Missing', 'bad'];
  if (len < min) return ['Too Short', 'warn'];
  if (len > max) return ['Too Long', 'warn'];
  return ['Optimal', 'good'];
}

const HELP = {
  title: 'The <title> tag: the clickable headline in search results and the browser tab text. Aim for 30–60 characters.',
  description: 'The meta description: often shown as the snippet under the headline in search results. Aim for 120–160 characters.',
  url: 'The address of this page, and whether search engines are allowed to index it.',
  canonical: 'The rel="canonical" link tells search engines which URL is the main version of this page.',
  robots: 'Meta robots directives (e.g. noindex, nofollow) that control indexing and link following for this page.',
  xrobots: 'Robots directives sent in the HTTP response header instead of the HTML.',
  keywords: 'The meta keywords tag. Google ignores it, but some other tools still read it.',
  words: 'Visible words in the page body. Pages under ~300 words can be seen as thin content.',
  publisher: 'The publisher named in the page metadata or structured data.',
  lang: 'The lang attribute on <html>. It tells search engines and screen readers which language the page is in.',
  author: 'The author named in the page metadata.',
  reading: 'Estimated reading time at about 230 words per minute.',
  status: 'The HTTP status code returned when the page is requested.',
  robotsTxt: 'Whether robots.txt allows crawlers to fetch this URL, and the rule that matched.',
  viewport: 'The viewport meta tag. Without it, the page will not scale properly on mobile devices.',
  charset: 'The character encoding declared for the page.'
};

/* Why the page can't be indexed (empty = indexable), plus whether it canonicalizes elsewhere. */
function indexability(d, net) {
  const inspect = net && net.inspect;
  const directives = [d.robots, d.googlebot, inspect && inspect.xRobotsTag].filter(Boolean).join(',').toLowerCase();
  const reasons = [];
  if (/noindex|\bnone\b/.test(directives)) reasons.push('A noindex robots directive is set.');
  if (net && net.robots && net.robots.exists && !net.robots.allowed) reasons.push(`Blocked by robots.txt (${net.robots.rule}).`);
  if (inspect && inspect.status >= 400) reasons.push(`The page returns HTTP ${inspect.status}.`);
  const canonicalized = !!d.canonical && d.canonical.split('#')[0] !== d.url.split('#')[0];
  return { reasons, canonicalized };
}

function indexPill(d, net) {
  const { reasons, canonicalized } = indexability(d, net);
  if (reasons.length) return pill('Not Indexable', 'bad', reasons.join('\n'));
  if (!net) return pill('Checking…', '');
  if (canonicalized) return pill('Canonicalized', 'warn', 'Indexable, but the canonical tag points to another URL, so search engines will usually index that one instead.');
  return pill('Indexable', 'good', 'No noindex directive, allowed by robots.txt, and the page responds successfully.');
}

/* Colour for a robots directive value: noindex = bad, nofollow = warn. */
const directiveKind = (v) => /noindex|\bnone\b/i.test(v || '') ? 'bad' : /nofollow/i.test(v || '') ? 'warn' : '';

/* Compact item for the two-column cards: icon tile, title + help, small value underneath. */
function metaItem({ icon: ic, title, help, value, kind, sub }) {
  return h('div', { class: 'mitem' },
    h('span', { class: 'mi', html: ICON[ic] }),
    h('div', { class: 'mitem-b' },
      h('div', { class: 'mitem-h' }, h('span', { class: 'mt' }, title), help ? helpTip(help) : null),
      h('div', { class: 'mval' + (kind ? ' ' + kind : '') }, value, sub ? h('span', { class: 'sub' }, sub) : null)));
}
const missingItem = (props, val) => metaItem(Object.assign(props, val ? { value: val } : { value: 'Missing', kind: 'muted' }));

function tabOverview(d) {
  const wrap = h('div', { class: 'ov' });
  const norm = (u) => (u || '').split('#')[0];

  /* ---- Card 1: title, description, URL, canonical ---- */
  const tLen = chars(d.title);
  const [tStatus, tKind] = lengthStatus(tLen, 30, 60);
  const tPx = textWidth(d.title, '20px Arial');
  const titleRow = metaRow({
    icon: 'textT', title: 'Title', help: HELP.title, copy: d.title,
    pill: pill(`${tLen} characters`, tKind, d.title
      ? `${tStatus} · about ${tPx}px wide.\nRecommended: 30–60 characters (Google truncates around 580px).`
      : 'No <title> tag found on this page.'),
    value: d.title || 'Missing', kind: d.title ? '' : 'missing',
    extra: mx(tPx > 580 ? badge('May truncate in search results', 'warn', 'sm') : null,
      d.titleCount > 1 ? badge(`${d.titleCount} <title> tags found`, 'bad', 'sm') : null)
  });

  const dLen = chars(d.description);
  const [dStatus, dKind] = lengthStatus(dLen, 120, 160);
  const dPx = textWidth(d.description, '14px Arial');
  const descRow = metaRow({
    icon: 'message', title: 'Description', help: HELP.description, copy: d.description,
    pill: pill(`${dLen} characters`, dKind, d.description
      ? `${dStatus} · about ${dPx}px wide.\nRecommended: 120–160 characters (Google truncates around 920px).`
      : 'No meta description found on this page.'),
    value: d.description || 'Missing', kind: d.description ? '' : 'missing',
    extra: mx(d.descriptionCount > 1 ? badge(`${d.descriptionCount} description tags found`, 'bad', 'sm') : null)
  });

  const urlRow = metaRow({
    icon: 'link', title: 'URL', help: HELP.url, copy: d.url,
    pill: asyncSlot((net) => indexPill(d, net), 'span'),
    value: d.url,
    extra: mx(d.url.startsWith('https:') ? null : badge('Not served over HTTPS', 'warn', 'sm'))
  });

  const canon = d.canonical;
  const canonRow = metaRow({
    icon: 'target', title: 'Canonical', help: HELP.canonical, copy: canon,
    pill: !canon ? null : norm(canon) === norm(d.url)
      ? pill('Self-referencing', 'good', 'The canonical points to this same URL, which is the recommended setup.')
      : pill('Different URL', 'warn', 'The canonical points to another URL, so search engines will usually index that URL instead of this one.'),
    value: canon ? safeLink(canon) : 'Missing', kind: canon ? '' : 'missing',
    extra: asyncSlot((net) => net && net.inspect && net.inspect.linkCanonical
      ? mx(badge('HTTP Link header', 'info', 'sm'), h('span', { class: 'mono' }, net.inspect.linkCanonical))
      : '')
  });
  wrap.append(h('div', { class: 'card meta-card' }, titleRow, descRow, urlRow, canonRow));

  /* ---- Card 2: robots directives ---- */
  wrap.append(h('div', { class: 'card mgrid' },
    missingItem({
      icon: 'tag', title: 'Robots Tag', help: HELP.robots, kind: directiveKind([d.robots, d.googlebot].join(',')),
      sub: d.googlebot ? `googlebot: ${d.googlebot}` : null
    }, d.robots),
    asyncSlot((net) => {
      const x = net && net.inspect && net.inspect.xRobotsTag;
      const props = { icon: 'server', title: 'X-Robots-Tag', help: HELP.xrobots, kind: directiveKind(x) };
      return net ? missingItem(props, x) : metaItem(Object.assign(props, { value: 'Checking…', kind: 'muted' }));
    })));

  /* ---- Card 3: content details ---- */
  const readMin = Math.max(1, Math.round(d.wordCount / 230));
  wrap.append(h('div', { class: 'card mgrid' },
    missingItem({ icon: 'zap', title: 'Keywords', help: HELP.keywords }, d.keywords),
    metaItem({ icon: 'doc', title: 'Word Count', help: HELP.words, value: fmtNum(d.wordCount), kind: d.wordCount < 300 ? 'warn' : '' }),
    missingItem({ icon: 'idcard', title: 'Publisher', help: HELP.publisher }, d.publisher),
    missingItem({ icon: 'translate', title: 'Lang', help: HELP.lang }, d.lang),
    missingItem({ icon: 'user', title: 'Author', help: HELP.author }, d.author),
    metaItem({ icon: 'clock', title: 'Reading Time', help: HELP.reading, value: `${readMin} min` })));

  /* ---- Card 4: heading / image / link counts ---- */
  const hc = [1, 2, 3, 4, 5, 6].map((l) => d.headings.filter((x) => x.level === l).length);
  const httpLinks = d.links.filter((l) => l.type !== 'other');
  const count = (label, n, tab, cls) => h('button', { type: 'button', class: 'hc ' + (cls || ''), title: `Open the ${tab} tab`, onclick: () => gotoSeoTab(tab) },
    h('b', null, label), h('span', null, fmtNum(n)));
  wrap.append(h('div', { class: 'card hc-card' },
    h('span', { class: 'mi', html: ICON.list }),
    h('div', { class: 'hc-row' },
      hc.map((n, i) => count('H' + (i + 1), n, 'headings', i === 0 && n !== 1 ? (n ? 'warn' : 'bad') : '')),
      h('span', { class: 'spacer' }),
      count('Images', d.images.length, 'images', 'wide'),
      count('Links', httpLinks.length, 'links', 'wide'))));

  /* ---- Card 5: technical signals ---- */
  wrap.append(h('div', { class: 'card mgrid' },
    asyncSlot((net) => {
      const ins = net && net.inspect;
      const s = ins && ins.status;
      return metaItem({
        icon: 'pulse', title: 'HTTP Status', help: HELP.status,
        value: !net ? 'Checking…' : s ? `${s} ${ins.statusText || ''}`.trim() : 'Not available',
        kind: !s ? 'muted' : s < 300 ? 'good' : s < 400 ? 'warn' : 'bad',
        sub: ins && ins.redirected ? `Redirected to ${ins.finalUrl}` : null
      });
    }),
    asyncSlot((net) => {
      const r = net && net.robots;
      const props = { icon: 'file', title: 'robots.txt', help: HELP.robotsTxt };
      if (!net) return metaItem(Object.assign(props, { value: 'Checking…', kind: 'muted' }));
      if (!r || !r.exists) return metaItem(Object.assign(props, { value: 'No robots.txt found', kind: 'muted' }));
      return metaItem(Object.assign(props, r.allowed
        ? { value: 'Allowed', kind: 'good', sub: r.rule || 'No matching rule' }
        : { value: 'Disallowed', kind: 'bad', sub: r.rule }));
    }),
    metaItem({ icon: 'phone', title: 'Viewport', help: HELP.viewport, value: d.viewport || 'Missing', kind: d.viewport ? '' : 'bad' }),
    missingItem({ icon: 'code', title: 'Charset', help: HELP.charset }, d.charset),
    d.published ? metaItem({ icon: 'calendar', title: 'Published', value: d.published }) : null,
    d.modified ? metaItem({ icon: 'calendar', title: 'Modified', value: d.modified }) : null));

  /* ---- Card 6: technical files ---- */
  wrap.append(asyncSlot((net) => technicalCard(d, net)));
  return wrap;
}

function gotoSeoTab(id) {
  App.seoTab = id;
  switchModule('seo');
}

function technicalCard(d, net) {
  const statusBadge = (s) => !net ? badge('Checking…', '') : s && s.status ? badge(s.status === 200 || s.status === 'ok' ? 'Found · 200' : `HTTP ${s.status}`, s.status === 200 ? 'good' : 'bad') : badge('Unreachable', 'bad');
  const robotsUrl = d.origin + '/robots.txt';
  const sitemapUrl = d.origin + '/sitemap.xml';
  const extra = net && net.robots && net.robots.sitemaps ? net.robots.sitemaps.filter((s) => s !== sitemapUrl) : [];
  const line = (name, url, st) => h('div', { class: 'row', onclick: () => openTab(url) },
    h('span', { html: ICON.file, style: { width: '16px', color: 'var(--text-3)', flex: 'none', marginTop: '2px' } }),
    h('div', { class: 'main-col' }, h('div', { class: 'title' }, name), h('div', { class: 'sub' }, url)),
    st, h('span', { html: ICON.external, style: { width: '14px', color: 'var(--text-3)', flex: 'none', marginTop: '3px' } }));
  return h('div', { class: 'list' },
    line('robots.txt', robotsUrl, statusBadge(net && net.robots)),
    line('sitemap.xml', sitemapUrl, statusBadge(net && net.sitemap)),
    extra.slice(0, 5).map((s) => line('Sitemap (from robots.txt)', s, badge('Declared', 'info'))));
}

/* ---------------- Tab: Headings ---------------- */
function tabHeadings(d) {
  const frag = document.createDocumentFragment();
  const hs = d.headings;
  const h1 = hs.filter((x) => x.level === 1).length;
  const issues = [];
  if (!h1) issues.push(alertBox('bad', 'Missing H1 — every page should have exactly one H1 heading.'));
  if (h1 > 1) issues.push(alertBox('warn', `Multiple H1 headings found (${h1}). Consider using a single H1.`));
  const skipped = new Set();
  let prev = 0;
  hs.forEach((x, i) => { if (prev && x.level > prev + 1) skipped.add(i); prev = x.level; });
  if (hs.length && hs[0].level !== 1) issues.push(alertBox('warn', `First heading is an H${hs[0].level}, not an H1.`));
  if (skipped.size) issues.push(alertBox('warn', `${skipped.size} skipped heading level${skipped.size > 1 ? 's' : ''} (e.g. H2 → H4). Marked below.`));
  const empties = hs.filter((x) => !x.text).length;
  if (empties) issues.push(alertBox('warn', `${empties} empty heading${empties > 1 ? 's' : ''}.`));
  if (!issues.length && hs.length) issues.push(alertBox('good', 'Heading structure looks healthy.'));
  frag.append(...issues);

  const outline = () => hs.map((x) => '  '.repeat(x.level - 1) + `H${x.level}: ${x.text}`).join('\n');
  const md = () => hs.map((x) => `${'#'.repeat(x.level)} ${x.text}`).join('\n\n');
  frag.append(h('div', { class: 'toolbar', style: { margin: '10px 0' } },
    [1, 2, 3, 4, 5, 6].map((l) => h('span', { class: 'chip' }, h('span', { class: `hlvl l${l}`, style: { minWidth: '0', padding: '0 5px' } }, 'H' + l), ' ', hs.filter((x) => x.level === l).length)),
    h('span', { class: 'spacer' }),
    h('button', { class: 'btn sm', onclick: () => copyText(outline()) }, icon('copy'), 'Copy outline'),
    h('button', { class: 'btn sm', onclick: () => downloadBlob(new Blob([md()], { type: 'text/markdown' }), `${fileSafe(App.host)}-headings.md`) }, icon('download'), 'Markdown'),
    h('button', { class: 'btn sm', onclick: () => exportCSV([['Level', 'Text', 'Hidden'], ...hs.map((x) => ['H' + x.level, x.text, x.hidden ? 'yes' : ''])], 'headings') }, icon('download'), 'CSV')));

  if (!hs.length) { frag.append(emptyState('info', 'No headings found', 'This page has no H1–H6 elements.')); return frag; }
  const list = h('div', { class: 'list htree' });
  hs.forEach((x, i) => {
    const guides = [];
    for (let k = 1; k < x.level; k++) guides.push(h('span', { class: 'guide' }));
    list.append(h('div', { class: 'row', title: 'Click to scroll to this heading on the page', onclick: () => scrollToOnPage('heading', x.i) },
      guides,
      h('span', { class: `hlvl l${x.level}` }, 'H' + x.level),
      h('span', { class: 'htext' + (x.text ? '' : ' empty') }, x.text || '(empty heading)'),
      skipped.has(i) ? badge('Skipped level', 'warn', 'sm') : null,
      x.hidden ? badge('Hidden', '', 'sm') : null));
  });
  frag.append(list);
  return frag;
}

/* ---------------- Tab: Links ---------------- */
function tabLinks(d) {
  const wrap = h('div');
  const st = App.links;
  const all = d.links.filter((l) => l.type !== 'other');
  const other = d.links.length - all.length;

  const draw = () => {
    wrap.replaceChildren();
    const base = st.exclude ? all.filter((l) => !l.zone) : all;
    const internal = base.filter((l) => l.type === 'internal');
    const external = base.filter((l) => l.type === 'external');
    const uniq = new Set(base.map((l) => l.href.split('#')[0])).size;
    const dof = base.filter((l) => l.follow === 'dofollow').length;

    wrap.append(h('div', { class: 'grid g6' },
      stat('Total', fmtNum(base.length)), stat('Unique', fmtNum(uniq)),
      stat('Internal', fmtNum(internal.length)), stat('External', fmtNum(external.length)),
      stat('Dofollow', fmtNum(dof), 'good'), stat('Nofollow', fmtNum(base.length - dof), base.length - dof ? 'bad' : '')));

    let list = st.type === 'internal' ? internal : st.type === 'external' ? external : base;
    if (st.follow !== 'all') list = list.filter((l) => l.follow === st.follow);
    if (st.q) {
      const q = st.q.toLowerCase();
      list = list.filter((l) => l.href.toLowerCase().includes(q) || l.text.toLowerCase().includes(q));
    }

    const search = h('input', { class: 'input', placeholder: 'Filter by anchor or URL…', value: st.q });
    search.addEventListener('input', () => { st.q = search.value; clearTimeout(search._t); search._t = setTimeout(() => { draw(); const s = wrap.querySelector('.search input'); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }, 200); });

    const linkRows = (l) => [l.text, l.href, l.type, l.follow, l.rel.join(' '), l.zone || 'body', l.target];
    const header = ['Anchor', 'URL', 'Type', 'Follow', 'Rel', 'Zone', 'Target'];
    wrap.append(h('div', { class: 'sticky-bar' },
      h('div', { class: 'toolbar', style: { marginTop: '10px' } },
        toggle('Exclude Header & Footer', st.exclude, (v) => { st.exclude = v; draw(); }),
        h('span', { class: 'spacer' }),
        h('button', { class: 'btn sm', onclick: () => exportCSV([header, ...all.map(linkRows)], 'links-all') }, icon('download'), 'Export All (CSV)'),
        h('button', { class: 'btn sm', onclick: () => exportCSV([header, ...list.map(linkRows)], 'links-filtered') }, icon('download'), 'Export Filtered'),
        h('button', { class: 'btn sm', onclick: () => copyText(list.map((l) => l.href).join('\n')) }, icon('copy'), 'Copy URLs')),
      h('div', { class: 'toolbar' },
        seg([['internal', `Internal (${internal.length})`], ['external', `External (${external.length})`], ['all', 'All']], st.type, (v) => { st.type = v; st.limit = 300; draw(); }),
        seg([['all', 'Any rel'], ['dofollow', 'Dofollow'], ['nofollow', 'Nofollow']], st.follow, (v) => { st.follow = v; draw(); }),
        h('div', { class: 'search' }, h('span', { html: ICON.search }), search))));

    if (st.exclude) {
      const removed = all.length - base.length;
      wrap.append(h('div', { class: 'mode-note', style: { margin: '0 2px 8px' } }, icon('info'), `${removed} header / nav / footer link${removed === 1 ? '' : 's'} hidden — showing editorial body links only.`));
    }
    if (!list.length) { wrap.append(emptyState('link', 'No links match', 'Try another filter.')); return; }
    const box = h('div', { class: 'list' });
    list.slice(0, st.limit).forEach((l) => box.append(linkRow(l)));
    wrap.append(box);
    if (list.length > st.limit) wrap.append(h('div', { class: 'more' }, h('button', { class: 'btn', onclick: () => { st.limit += 500; draw(); } }, `Show more (${list.length - st.limit} remaining)`)));
    if (other) wrap.append(h('div', { class: 'mode-note', style: { margin: '8px 2px' } }, `${other} non-HTTP link${other === 1 ? '' : 's'} (mailto:, tel:, etc.) not counted.`));
  };
  draw();
  return wrap;
}

function anchorLabel(l) {
  if (l.kind === 'empty') return badge('[Empty Anchor]', 'bad', 'sm');
  if (l.kind === 'image') return h('span', null, badge('[Image Link]', 'info', 'sm'), l.text ? h('span', { class: 'muted' }, ' alt: ' + l.text) : null);
  if (l.kind === 'aria') return h('span', null, badge('aria-label', '', 'sm'), ' ', l.text);
  return l.text;
}

function linkRow(l) {
  const relBadges = l.rel.filter((r) => ['nofollow', 'sponsored', 'ugc'].includes(r)).map((r) => badge(r, 'bad', 'sm'));
  return h('div', { class: 'row', title: 'Click to scroll to & flash this link on the page', onclick: () => scrollToOnPage('link', l.i) },
    h('div', { class: 'main-col' },
      h('div', { class: 'title' }, anchorLabel(l)),
      h('div', { class: 'sub' }, safeLink(l.href)),
      h('div', { class: 'tags' },
        l.follow === 'dofollow' ? badge('dofollow', 'good', 'sm') : null,
        relBadges,
        l.rel.filter((r) => !['nofollow', 'sponsored', 'ugc'].includes(r)).map((r) => badge(r, '', 'sm')),
        l.zone ? badge(l.zone, 'info', 'sm') : null,
        l.target === '_blank' ? badge('new tab', '', 'sm') : null,
        l.hidden ? badge('hidden', '', 'sm') : null)),
    h('div', { class: 'actions' },
      (() => { const b = h('button', { class: 'copy-btn', title: 'Locate on page', html: ICON.locate }); b.onclick = (e) => { e.stopPropagation(); scrollToOnPage('link', l.i); }; return b; })(),
      (() => { const b = h('button', { class: 'copy-btn', title: 'Open in new tab', html: ICON.external }); b.onclick = (e) => { e.stopPropagation(); openTab(l.href); }; return b; })(),
      copyBtn(l.href, 'Copy URL')));
}

/* ---------------- Tab: Images ---------------- */
function tabImages(d) {
  const wrap = h('div');
  const imgs = d.images;
  const missingAlt = imgs.filter((i) => i.alt === null || !i.alt.trim());
  const absentAlt = imgs.filter((i) => i.alt === null).length;
  const missingTitle = imgs.filter((i) => i.title === null || !i.title.trim()).length;

  const draw = () => {
    wrap.replaceChildren();
    wrap.append(h('div', { class: 'grid g4' },
      stat('Total images', fmtNum(imgs.length)),
      stat('Missing alt', fmtNum(missingAlt.length), missingAlt.length ? 'bad' : 'good', `${absentAlt} without alt attribute, ${missingAlt.length - absentAlt} with empty alt=""`),
      stat('Missing title', fmtNum(missingTitle), missingTitle ? 'warn' : 'good'),
      stat('Lazy-loaded', fmtNum(imgs.filter((i) => i.loading === 'lazy').length))));
    const list = App.imgFilter === 'missing' ? missingAlt : imgs;
    wrap.append(h('div', { class: 'toolbar', style: { margin: '12px 0 10px' } },
      seg([['all', `Show All (${imgs.length})`], ['missing', `Missing Alt Only (${missingAlt.length})`]], App.imgFilter, (v) => { App.imgFilter = v; draw(); }),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn sm', onclick: () => exportCSV([['Src', 'Alt', 'Title', 'Natural size', 'Rendered size', 'Loading'],
        ...imgs.map((i) => [i.src, i.alt === null ? '[missing]' : i.alt, i.title || '', `${i.nw}x${i.nh}`, `${i.rw}x${i.rh}`, i.loading])], 'images') }, icon('download'), 'Export CSV')));
    if (!list.length) { wrap.append(emptyState('image', App.imgFilter === 'missing' ? 'Every image has alt text' : 'No images found')); return; }
    const box = h('div', { class: 'list' });
    list.slice(0, 600).forEach((i) => {
      const thumb = h('div', { class: 'thumb' });
      if (i.src) { const im = h('img', { loading: 'lazy', alt: '' }); im.src = i.src; im.onerror = () => im.remove(); thumb.append(im); }
      const altMissing = i.alt === null || !i.alt.trim();
      box.append(h('div', { class: 'row', onclick: () => scrollToOnPage('image', i.i), title: 'Click to locate on page' },
        thumb,
        h('div', { class: 'main-col' },
          h('div', { class: 'sub', style: { marginBottom: '2px' } }, safeLink(i.src, (i.src || '').startsWith('data:') ? '[inline data URI]' : i.src)),
          h('div', { class: 'kv' },
            h('span', { class: 'k' }, 'alt'), h('span', { class: 'v' + (altMissing ? ' missing' : ''), title: i.alt || '' }, i.alt === null ? 'Missing alt attribute' : i.alt.trim() ? i.alt : 'Empty alt="" (decorative)'),
            h('span', { class: 'k' }, 'title'), h('span', { class: 'v' + (i.title ? '' : ' muted') }, i.title || '—'),
            h('span', { class: 'k' }, 'size'), h('span', { class: 'v' }, `${i.nw}×${i.nh}px natural · ${i.rw}×${i.rh}px rendered`)),
          h('div', { class: 'tags' }, i.loading === 'lazy' ? badge('lazy', 'info', 'sm') : null, i.inLink ? badge('linked', '', 'sm') : null, i.hidden ? badge('hidden', '', 'sm') : null,
            i.nw && i.rw && i.nw > i.rw * 2.5 ? badge('oversized', 'warn', 'sm') : null)),
        h('div', { class: 'actions' }, i.src ? copyBtn(i.src, 'Copy URL') : null)));
    });
    wrap.append(box);
  };
  draw();
  return wrap;
}

/* ---------------- Tab: Schema ---------------- */
function schemaTypes(data) {
  const types = new Set();
  const walk = (v, depth) => {
    if (!v || typeof v !== 'object' || depth > 4) return;
    if (Array.isArray(v)) { v.forEach((x) => walk(x, depth + 1)); return; }
    if (v['@type']) [].concat(v['@type']).forEach((t) => types.add(String(t).replace(/^https?:\/\/schema\.org\//, '')));
    if (v['@graph']) walk(v['@graph'], depth + 1);
  };
  walk(data, 0);
  return [...types];
}

function jsonTree(value, key, isLast) {
  const wrap = h('div');
  const keyPart = key !== undefined ? [h('span', { class: 'jt-key' }, JSON.stringify(String(key))), h('span', { class: 'jt-punc' }, ': ')] : [];
  const comma = isLast ? '' : ',';
  if (value && typeof value === 'object') {
    const isArr = Array.isArray(value);
    const entries = isArr ? value.map((v, i) => [i, v]) : Object.entries(value);
    const [open, close] = isArr ? ['[', ']'] : ['{', '}'];
    if (!entries.length) {
      wrap.append(h('div', { class: 'jt-line' }, keyPart, h('span', { class: 'jt-punc' }, open + close + comma)));
      return wrap;
    }
    const tog = h('span', { class: 'jt-toggle' }, '▾');
    const ell = h('span', { class: 'jt-ellipsis' }, ` … ${entries.length} ${isArr ? 'items' : 'keys'} ${close}${comma}`);
    const flip = () => { wrap.classList.toggle('jt-collapsed'); tog.textContent = wrap.classList.contains('jt-collapsed') ? '▸' : '▾'; };
    tog.addEventListener('click', flip);
    ell.addEventListener('click', flip);
    const body = h('div', { class: 'jt-node' });
    entries.forEach(([k, v], i) => body.append(jsonTree(v, isArr ? undefined : k, i === entries.length - 1)));
    wrap.append(h('div', { class: 'jt-line' }, tog, keyPart, h('span', { class: 'jt-punc' }, open), ell), body,
      h('div', { class: 'jt-line jt-close' }, h('span', { class: 'jt-punc' }, close + comma)));
    return wrap;
  }
  let valNode;
  if (typeof value === 'string') {
    const isType = key === '@type';
    valNode = h('span', { class: isType ? 'jt-str jt-type' : 'jt-str' }, '"', isHttp(value) ? safeLink(value, value) : value, '"');
  } else if (typeof value === 'number') valNode = h('span', { class: 'jt-num' }, String(value));
  else if (typeof value === 'boolean') valNode = h('span', { class: 'jt-bool' }, String(value));
  else valNode = h('span', { class: 'jt-null' }, 'null');
  wrap.append(h('div', { class: 'jt-line' }, keyPart, valNode, h('span', { class: 'jt-punc' }, comma)));
  return wrap;
}

function tabSchema(d) {
  const frag = document.createDocumentFragment();
  const blocks = d.schema;
  const allTypes = [...new Set(blocks.flatMap((b) => b.data ? schemaTypes(b.data) : []))];
  const enc = encodeURIComponent(d.url);
  frag.append(h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('div', { class: 'card-t' }, 'Structured data summary'),
      h('div', { class: 'toolbar' },
        h('button', { class: 'btn sm', onclick: () => openTab(`https://search.google.com/test/rich-results?url=${enc}`) }, icon('external'), 'Rich Results Test'),
        h('button', { class: 'btn sm', onclick: () => openTab(`https://validator.schema.org/#url=${enc}`) }, icon('external'), 'Schema Validator'))),
    h('div', { class: 'meta-row' },
      ['JSON-LD', 'Microdata', 'RDFa'].map((f) => { const n = blocks.filter((b) => b.format === f).length; return badge(`${f}: ${n}`, n ? 'primary' : ''); })),
    allTypes.length ? h('div', { class: 'meta-row' }, h('span', { class: 'muted', style: { fontSize: '11.5px' } }, 'Types:'), allTypes.map((t) => badge(t, 'info', 'sm'))) : null));

  if (!blocks.length) {
    frag.append(emptyState('info', 'No structured data found', 'No JSON-LD, Microdata or RDFa detected on this page.'));
    return frag;
  }
  blocks.forEach((b, idx) => {
    const types = b.data ? schemaTypes(b.data) : [];
    const block = h('div', { class: 'card schema-block' + (idx < 3 ? ' open' : '') });
    const headEl = h('div', { class: 'schema-head' },
      h('span', { class: 'caret', html: ICON.caret }),
      badge(b.format, b.format === 'JSON-LD' ? 'primary' : 'info', 'sm'),
      h('b', { style: { flex: '1', minWidth: '0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, b.error ? 'Invalid JSON-LD' : (types.join(', ') || 'Untyped item')),
      b.error ? badge('Parse error', 'bad', 'sm') : null,
      copyBtn(() => b.error ? b.raw : JSON.stringify(b.data, null, 2), 'Copy JSON'));
    headEl.addEventListener('click', () => block.classList.toggle('open'));
    const body = h('div', { class: 'schema-body' });
    if (b.error) body.append(h('div', { style: { color: 'var(--bad)', marginBottom: '6px' } }, b.error), h('pre', { style: { margin: 0, whiteSpace: 'pre-wrap' } }, b.raw));
    else body.append(jsonTree(b.data, undefined, true));
    block.append(headEl, body);
    frag.append(block);
  });
  return frag;
}

/* ---------------- Tab: Social ---------------- */
function tabSocial(d) {
  const frag = document.createDocumentFragment();
  const og = {}, tw = {};
  d.social.og.forEach((m) => { if (!(m.key in og)) og[m.key] = m.value; });
  d.social.twitter.forEach((m) => { if (!(m.key in tw)) tw[m.key] = m.value; });
  const ogTitle = og['og:title'] || d.title;
  const ogDesc = og['og:description'] || d.description;
  const ogImg = og['og:image'] || og['og:image:url'] || og['og:image:secure_url'] || '';
  const domain = (og['og:url'] ? (() => { try { return new URL(og['og:url']).hostname; } catch { return d.host; } })() : d.host).replace(/^www\./, '');
  const twTitle = tw['twitter:title'] || ogTitle;
  const twImg = tw['twitter:image'] || tw['twitter:image:src'] || ogImg;
  const twCard = tw['twitter:card'] || (twImg ? 'summary_large_image' : 'summary');

  const imgBox = (url) => {
    const box = h('div', { class: 'img' });
    if (isHttp(url)) box.style.backgroundImage = `url(${JSON.stringify(url)})`;
    else box.textContent = 'No image';
    return box;
  };

  const fb = h('div', { class: 'fb-card' }, imgBox(ogImg),
    h('div', { class: 'body' }, h('div', { class: 'dom' }, domain), h('div', { class: 't' }, ogTitle || '(no title)'), h('div', { class: 'd' }, ogDesc || '')));
  let x;
  if (twCard === 'summary') {
    x = h('div', null, h('div', { class: 'x-card summary' }, imgBox(twImg),
      h('div', { class: 'body' }, h('div', { class: 'dom', style: { padding: 0 } }, domain), h('div', { class: 't' }, twTitle || '(no title)'), h('div', { class: 'd' }, tw['twitter:description'] || ogDesc || ''))));
  } else {
    x = h('div', null, h('div', { class: 'x-card' }, imgBox(twImg), h('div', { class: 'over' }, twTitle || '(no title)')), h('div', { class: 'dom' }, 'From ' + domain));
  }
  frag.append(h('div', { class: 'social-grid' },
    h('div', null, h('div', { class: 'preview-label' }, 'Facebook / LinkedIn (Open Graph)'), fb),
    h('div', null, h('div', { class: 'preview-label' }, `X / Twitter · ${twCard}`), x)));

  const required = [
    ['og:title', og], ['og:description', og], ['og:image', og], ['og:url', og], ['og:type', og],
    ['twitter:card', tw], ['twitter:title', tw], ['twitter:description', tw], ['twitter:image', tw]
  ];
  const missing = required.filter(([k, src]) => !src[k]);
  frag.append(h('div', { style: { marginTop: '12px' } },
    missing.length
      ? alertBox('warn', `Missing tags: ${missing.map(([k]) => k).join(', ')}.` + (missing.some(([k]) => k.startsWith('twitter:') && k !== 'twitter:card') ? ' X falls back to Open Graph values where available.' : ''))
      : alertBox('good', 'All core Open Graph and Twitter tags are present.')));

  const table = (title, rows, req) => {
    const present = new Set(rows.map((r) => r.key));
    const reqMissing = req.filter((k) => !present.has(k));
    return h('div', { class: 'card', style: { padding: 0, overflow: 'hidden', marginTop: '10px' } },
      h('div', { class: 'card-h', style: { padding: '10px 12px 4px' } }, h('div', { class: 'card-t' }, title, badge(String(rows.length), 'primary', 'sm'))),
      h('table', { class: 'table' },
        h('tbody', null,
          rows.map((r) => h('tr', null, h('td', null, r.key), h('td', null, isHttp(r.value) ? safeLink(r.value) : r.value))),
          reqMissing.map((k) => h('tr', { class: 'missing' }, h('td', null, k), h('td', null, 'Missing'))))));
  };
  frag.append(table('Open Graph tags', d.social.og, ['og:title', 'og:description', 'og:image', 'og:url', 'og:type']));
  frag.append(table('Twitter / X tags', d.social.twitter, ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']));
  if (d.social.other.length) frag.append(table('Article / Facebook tags', d.social.other, []));
  return frag;
}

/* ---------------- Tab: Advanced ---------------- */
/* Coloured letter tile for an external tool (no third-party logos are bundled). */
function toolIcon(color, abbr) {
  return h('span', { class: 'ti', style: { background: color }, 'aria-hidden': 'true' }, abbr);
}
function tabAdvanced(d) {
  const frag = document.createDocumentFragment();
  const u = encodeURIComponent(d.url);
  const host = d.host.replace(/^www\./, '');
  const hostEnc = encodeURIComponent(host);
  const tools = [
    ['PageSpeed Insights', 'Core Web Vitals', `https://pagespeed.web.dev/analysis?url=${u}`, '#4285F4', 'PS'],
    ['Rich Results Test', 'Structured data', `https://search.google.com/test/rich-results?url=${u}`, '#0F9D58', 'RR'],
    ['Mobile-Friendly', 'Lighthouse mobile audit', `https://pagespeed.web.dev/analysis?url=${u}&form_factor=mobile`, '#F4B400', 'MF'],
    ['Wayback Machine', 'Archive.org history', `https://web.archive.org/web/*/${d.url}`, '#5B6478', 'WB'],
    ['Ahrefs', 'Backlinks & DR', `https://app.ahrefs.com/site-explorer/overview/v2/subdomains/live?target=${hostEnc}`, '#FF8C00', 'AH'],
    ['Semrush', 'Domain overview', `https://www.semrush.com/analytics/overview/?q=${hostEnc}&searchType=domain`, '#FF642D', 'SR'],
    ['SimilarWeb', 'Traffic estimate', `https://www.similarweb.com/website/${hostEnc}/`, '#1B2B54', 'SW'],
    ['site: Google', 'Indexed pages', `https://www.google.com/search?q=${encodeURIComponent('site:' + host)}`, '#EA4335', 'G'],
    ['Schema Validator', 'schema.org', `https://validator.schema.org/#url=${u}`, '#7C3AED', 'SV'],
    ['W3C Validator', 'HTML markup', `https://validator.w3.org/nu/?doc=${u}`, '#005A9C', 'W3'],
    ['Security Headers', 'HTTP header grade', `https://securityheaders.com/?q=${u}&followRedirects=on`, '#0E7490', 'SH'],
    ['site: Bing', 'Bing index', `https://www.bing.com/search?q=${encodeURIComponent('site:' + host)}`, '#008373', 'B']
  ];
  frag.append(h('div', { class: 'section-title', style: { marginTop: '0' } }, 'External SEO tools', h('span', { class: 'muted', style: { fontWeight: 500 } }, 'Opens with this page pre-filled')));
  frag.append(h('div', { class: 'tool-grid' }, tools.map(([n, desc, url, color, abbr]) =>
    h('button', { class: 'tool', title: url, onclick: () => openTab(url) },
      toolIcon(color, abbr),
      h('span', { style: { minWidth: 0 } }, h('div', { class: 'tn' }, n), h('div', { class: 'td' }, desc))))));

  // Utilities
  frag.append(h('div', { class: 'section-title' }, 'On-page utilities'));
  const uaSelect = h('select', { class: 'input', style: { width: '200px' } },
    [['default', 'Default (browser)'], ['googlebot_mobile', 'Googlebot Smartphone'], ['googlebot_desktop', 'Googlebot Desktop'], ['bingbot', 'Bingbot'],
      ['iphone', 'iPhone Safari'], ['android', 'Android Chrome'], ['desktop_chrome', 'Desktop Chrome'], ['custom', 'Custom…']].map(([v, l]) => h('option', { value: v }, l)));
  const uaCustom = h('input', { class: 'input', placeholder: 'Custom user-agent string', style: { display: 'none', marginTop: '6px' } });
  const uaApply = h('button', { class: 'btn sm primary' }, 'Apply & reload');
  uaSelect.addEventListener('change', () => { uaCustom.style.display = uaSelect.value === 'custom' ? 'block' : 'none'; });
  bg({ type: 'ua:get', tabId: App.tabId }).then((r) => { if (r && r.preset) { uaSelect.value = r.preset; if (r.preset === 'custom') { uaCustom.value = r.value; uaCustom.style.display = 'block'; } } }).catch(() => {});
  uaApply.addEventListener('click', async () => {
    const r = await bg({ type: 'ua:set', tabId: App.tabId, preset: uaSelect.value === 'default' ? '' : uaSelect.value, custom: uaCustom.value });
    if (r && r.error) toast(r.error, 3000);
    else { toast('User-agent applied — reloading tab'); if (!App.embedded) setTimeout(() => window.close(), 800); }
  });

  const jsToggle = toggle('', true, async (v) => {
    const r = await bg({ type: 'js:set', url: d.url, enabled: v, tabId: App.tabId });
    if (r && r.error) toast(r.error, 3000);
    else toast(v ? 'JavaScript enabled — reloading' : 'JavaScript disabled for this site — reloading');
  });
  bg({ type: 'js:get', url: d.url }).then((r) => { if (r && 'enabled' in r) jsToggle.querySelector('input').checked = r.enabled; }).catch(() => {});

  const darkToggle = toggle('', false, (v) => sendTab({ type: 'darkmode:set', on: v }).catch(() => {}));
  sendTab({ type: 'darkmode:get' }).then((r) => { if (r) darkToggle.querySelector('input').checked = r.on; }).catch(() => {});

  frag.append(h('div', { class: 'card' },
    h('div', { class: 'util-row' },
      h('div', { class: 'lbl' }, h('b', null, 'User-Agent switcher'), h('span', null, 'Changes the UA header for this tab only (e.g. view as Googlebot).')),
      h('div', { style: { textAlign: 'right' } }, h('div', { class: 'toolbar', style: { justifyContent: 'flex-end' } }, uaSelect, uaApply), uaCustom)),
    h('div', { class: 'util-row' },
      h('div', { class: 'lbl' }, h('b', null, 'JavaScript'), h('span', null, `Disable JS for ${d.host} to see the raw, non-rendered page.`)), jsToggle),
    h('div', { class: 'util-row' },
      h('div', { class: 'lbl' }, h('b', null, 'Page dark mode'), h('span', null, 'Invert the page colours (remembered per site).')), darkToggle)));

  // HTTP response
  frag.append(h('div', { class: 'section-title' }, 'HTTP response'));
  frag.append(asyncSlot((net) => {
    if (!net) return h('div', { class: 'card muted' }, 'Fetching headers…');
    const ins = net.inspect;
    if (!ins || !ins.ok) return h('div', { class: 'card' }, alertBox('warn', 'Could not fetch response headers' + (ins && ins.error ? ': ' + ins.error : '.')));
    const keys = ['content-type', 'x-robots-tag', 'cache-control', 'last-modified', 'content-language', 'server', 'link', 'strict-transport-security', 'content-encoding', 'vary', 'age', 'cf-cache-status', 'x-cache'];
    const rows = keys.filter((k) => ins.headers[k]).map((k) => h('tr', null, h('td', null, k), h('td', null, ins.headers[k])));
    return h('div', { class: 'card', style: { padding: 0, overflow: 'hidden' } },
      h('div', { class: 'card-h', style: { padding: '10px 12px 6px' } },
        h('div', { class: 'card-t' }, 'Status', badge(`${ins.status} ${ins.statusText || ''}`.trim(), ins.status < 300 ? 'good' : ins.status < 400 ? 'warn' : 'bad'),
          ins.redirected ? badge('Redirected', 'warn') : null, badge(`${ins.timeMs} ms`, '')),
        copyBtn(() => Object.entries(ins.headers).map(([k, v]) => `${k}: ${v}`).join('\n'), 'Copy all headers')),
      ins.redirected ? h('div', { style: { padding: '0 12px 8px' }, class: 'mono muted' }, 'Final URL: ' + ins.finalUrl) : null,
      h('table', { class: 'table' }, h('tbody', null, rows)));
  }));

  // Hreflang
  frag.append(h('div', { class: 'section-title' }, `Hreflang (${d.hreflang.length})`));
  frag.append(d.hreflang.length
    ? h('div', { class: 'card', style: { padding: 0, overflow: 'hidden' } }, h('table', { class: 'table' }, h('tbody', null,
      d.hreflang.map((x) => h('tr', null, h('td', null, x.lang), h('td', null, safeLink(x.href)))))))
    : h('div', { class: 'card muted' }, 'No hreflang alternates declared.'));

  // Other technical
  frag.append(h('div', { class: 'section-title' }, 'Other technical signals'));
  frag.append(h('div', { class: 'card' }, h('div', { class: 'kvlist' },
    h('div', { class: 'k' }, 'Doctype'), h('div', { class: 'v mono' }, d.doctype || 'Missing'),
    h('div', { class: 'k' }, 'AMP version'), h('div', { class: 'v' }, d.amp ? safeLink(d.amp) : h('span', { class: 'muted' }, 'None')),
    h('div', { class: 'k' }, 'rel=prev / next'), h('div', { class: 'v' }, d.prev || d.next ? [d.prev ? safeLink(d.prev, 'prev') : null, ' ', d.next ? safeLink(d.next, 'next') : null] : h('span', { class: 'muted' }, 'None')),
    h('div', { class: 'k' }, 'Favicon'), h('div', { class: 'v' }, safeLink(d.favicon)))));

  // All meta tags
  const det = h('details', { class: 'collapse', style: { marginTop: '14px' } },
    h('summary', null, `All meta tags (${d.metaTags.length})`),
    h('div', { class: 'card', style: { padding: 0, overflow: 'hidden', marginTop: '6px' } },
      h('table', { class: 'table' }, h('tbody', null, d.metaTags.map((m) => h('tr', null, h('td', null, m.key), h('td', null, m.value)))))));
  frag.append(det);
  return frag;
}

/* =====================================================================
   MODULE 2 — Dofollow / Nofollow Highlighter
   ===================================================================== */
const Highlighter = {
  hs: null,
  listBox: null,
  statsBox: null,
  preview: null,
  q: '',
  filter: 'all',
  saveTimer: null,
  links: [],

  render(main) {
    const hs = Highlighter.hs = Object.assign({}, App.settings.highlighter);
    const layout = h('div', { class: 'hl-layout' });
    const controls = h('div', { class: 'hl-controls' });
    const listCol = h('div', { class: 'hl-list' });
    layout.append(controls, listCol);
    main.append(layout);

    // Mode
    const note = h('div', { class: 'mode-note' });
    const setNote = () => {
      note.replaceChildren(h('span', { class: 'live-dot' + (hs.mode === 'off' ? ' off' : '') }),
        hs.mode === 'off' ? 'Highlighter is off.' : 'Active on every tab & page you visit until turned off.');
    };
    setNote();
    controls.append(h('div', { class: 'ctrl' }, h('div', { class: 'lbl' }, 'Highlight mode'),
      seg([['off', 'Off'], ['all', 'All'], ['dofollow', 'Dofollow'], ['nofollow', 'Nofollow']], hs.mode, (v) => { Highlighter.update({ mode: v }); setNote(); }, 'full'),
      note));

    // Colours
    const colorCtrl = (label, key, def) => {
      const picker = h('input', { type: 'color', value: hs[key].toLowerCase() });
      const hex = h('input', { class: 'input', value: hs[key].toUpperCase(), maxlength: '7', spellcheck: 'false' });
      picker.addEventListener('input', () => { hex.value = picker.value.toUpperCase(); Highlighter.update({ [key]: picker.value.toUpperCase() }); });
      hex.addEventListener('input', () => {
        let v = hex.value.trim();
        if (!v.startsWith('#')) v = '#' + v;
        if (/^#[0-9a-f]{6}$/i.test(v)) { picker.value = v.toLowerCase(); Highlighter.update({ [key]: v.toUpperCase() }); }
      });
      const reset = h('button', { class: 'btn sm ghost', title: 'Reset to default' }, 'Reset');
      reset.addEventListener('click', () => { picker.value = def.toLowerCase(); hex.value = def; Highlighter.update({ [key]: def }); });
      return h('div', { class: 'ctrl' }, h('div', { class: 'lbl' }, label), h('div', { class: 'color-row' }, picker, hex, reset));
    };
    controls.append(colorCtrl('Dofollow border', 'dofollowColor', SEOSYNC_DEFAULTS.highlighter.dofollowColor));
    controls.append(colorCtrl('Nofollow / sponsored / ugc border', 'nofollowColor', SEOSYNC_DEFAULTS.highlighter.nofollowColor));

    // Style
    controls.append(h('div', { class: 'ctrl' }, h('div', { class: 'lbl' }, 'Border style & thickness'),
      h('div', { class: 'toolbar' },
        seg([['solid', 'Solid'], ['dashed', 'Dashed']], hs.style, (v) => Highlighter.update({ style: v })),
        seg([[2, '2px'], [3, '3px']], hs.width, (v) => Highlighter.update({ width: v })))));

    controls.append(h('div', { class: 'ctrl' },
      h('div', { style: { display: 'grid', gap: '10px' } },
        toggle('Subtle background tint', hs.tint, (v) => Highlighter.update({ tint: v })),
        toggle('Hover badge (rel + URL)', hs.badge, (v) => Highlighter.update({ badge: v })),
        toggle('Ignore header / nav / footer', hs.ignoreChrome, (v) => Highlighter.update({ ignoreChrome: v })))));

    // Preview
    Highlighter.preview = h('div', { class: 'hl-preview' });
    controls.append(h('div', { class: 'ctrl' }, h('div', { class: 'lbl' }, 'Preview'), Highlighter.preview));
    Highlighter.drawPreview();

    // List column
    Highlighter.statsBox = h('div', { class: 'grid g3' });
    const search = h('input', { class: 'input', placeholder: 'Search highlighted links…' });
    search.addEventListener('input', () => { Highlighter.q = search.value.toLowerCase(); Highlighter.drawList(); });
    listCol.append(h('div', { style: { padding: '12px 14px 0' } },
      Highlighter.statsBox,
      h('div', { class: 'toolbar', style: { marginTop: '10px' } },
        seg([['all', 'All'], ['dofollow', 'Dofollow'], ['nofollow', 'Nofollow']], Highlighter.filter, (v) => { Highlighter.filter = v; Highlighter.drawList(); }),
        h('div', { class: 'search' }, h('span', { html: ICON.search }), search),
        h('button', { class: 'btn sm', title: 'Copy visible URLs', onclick: () => copyText(Highlighter.visible().map((l) => l.href).join('\n')) }, icon('copy')))));
    Highlighter.listBox = h('div', { class: 'pane' });
    listCol.append(Highlighter.listBox);
    Highlighter.refreshList();
  },

  drawPreview() {
    const hs = Highlighter.hs;
    const mk = (follow, text) => {
      const show = hs.mode === 'all' || hs.mode === follow;
      const color = follow === 'dofollow' ? hs.dofollowColor : hs.nofollowColor;
      return h('a', {
        href: '#', onclick: (e) => e.preventDefault(), style: show ? {
          outline: `${hs.width}px ${hs.style} ${color}`, outlineOffset: '1px',
          boxShadow: hs.tint ? `inset 0 0 0 100vmax color-mix(in srgb, ${color} 16%, transparent)` : 'none'
        } : {}
      }, text);
    };
    Highlighter.preview.replaceChildren('Read our ', mk('dofollow', 'complete guide'), ' or see the ', mk('nofollow', 'sponsored partner'), ' offer.');
  },

  update(patch) {
    Object.assign(Highlighter.hs, patch);
    if (patch.mode && patch.mode !== 'off') Highlighter.hs.lastMode = patch.mode;
    Highlighter.drawPreview();
    // Instant preview on this tab, then persist (debounced) so every tab syncs via storage.onChanged.
    sendTab({ type: 'hl:preview', settings: Highlighter.hs }).then(() => Highlighter.refreshList()).catch(() => {});
    clearTimeout(Highlighter.saveTimer);
    Highlighter.saveTimer = setTimeout(() => saveSetting('highlighter', Object.assign({}, Highlighter.hs)), 300);
  },

  async refreshList() {
    if (!Highlighter.listBox || !Highlighter.listBox.isConnected) return;
    try {
      const r = await sendTab({ type: 'links:highlighted' });
      Highlighter.links = (r && r.links) || [];
    } catch { Highlighter.links = []; }
    Highlighter.drawStats();
    Highlighter.drawList();
  },

  drawStats() {
    const ls = Highlighter.links;
    const hs = Highlighter.hs;
    const dof = ls.filter((l) => l.hl === 'dofollow').length;
    const sw = (c) => h('span', { class: 'swatch', style: { background: c } });
    const lbl = (c, t) => h('span', { style: { display: 'inline-flex', gap: '5px', alignItems: 'center' } }, sw(c), t);
    Highlighter.statsBox.replaceChildren(
      stat('Highlighted', fmtNum(ls.length)),
      stat(lbl(hs.dofollowColor, 'Dofollow'), fmtNum(dof)),
      stat(lbl(hs.nofollowColor, 'Nofollow'), fmtNum(ls.length - dof)));
  },

  visible() {
    let ls = Highlighter.links;
    if (Highlighter.filter !== 'all') ls = ls.filter((l) => l.hl === Highlighter.filter);
    if (Highlighter.q) ls = ls.filter((l) => l.href.toLowerCase().includes(Highlighter.q) || l.text.toLowerCase().includes(Highlighter.q));
    return ls;
  },

  drawList() {
    const box = Highlighter.listBox;
    if (!box) return;
    box.replaceChildren();
    if (Highlighter.hs.mode === 'off') {
      box.append(emptyState('link', 'Highlighter is off', 'Choose All, Dofollow or Nofollow to outline links on the page.'));
      return;
    }
    const ls = Highlighter.visible();
    if (!ls.length) { box.append(emptyState('link', 'No highlighted links', 'Nothing matches the current mode / filter.')); return; }
    const list = h('div', { class: 'list' });
    ls.slice(0, 800).forEach((l) => {
      const color = l.hl === 'dofollow' ? Highlighter.hs.dofollowColor : Highlighter.hs.nofollowColor;
      const extraRel = l.rel.filter((r) => ['sponsored', 'ugc'].includes(r));
      const openBtn = h('button', { class: 'copy-btn', title: 'Open in new tab', html: ICON.external });
      openBtn.addEventListener('click', (e) => { e.stopPropagation(); openTab(l.href); });
      list.append(h('div', { class: 'row', title: 'Click to scroll to & flash on the page', onclick: () => scrollToOnPage('link', l.i) },
        h('span', { class: 'swatch', style: { background: color, marginTop: '4px' } }),
        h('div', { class: 'main-col' },
          h('div', { class: 'title' }, anchorLabel(l)),
          h('div', { class: 'sub' }, l.href),
          h('div', { class: 'tags' },
            badge(l.hl, l.hl === 'dofollow' ? 'good' : 'bad', 'sm'),
            extraRel.map((r) => badge(r, 'warn', 'sm')),
            badge(l.type, l.type === 'external' ? 'info' : '', 'sm'),
            l.zone ? badge(l.zone, '', 'sm') : null)),
        h('div', { class: 'actions' }, openBtn, copyBtn(l.href, 'Copy URL'))));
    });
    box.append(list);
    if (ls.length > 800) box.append(h('div', { class: 'more muted' }, `Showing first 800 of ${ls.length}`));
  }
};

/* =====================================================================
   MODULE 3 — Image & SVG Asset Downloader
   ===================================================================== */
const MIME_EXT = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/avif': 'avif',
  'image/svg+xml': 'svg', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico', 'image/bmp': 'bmp', 'image/tiff': 'tiff'
};
const KIND_LABEL = { img: 'IMG', picture: 'PICTURE', bg: 'CSS BG', 'svg-inline': 'INLINE SVG', poster: 'POSTER', meta: 'OG IMAGE', icon: 'ICON' };
const isSvgAsset = (a) => a.format === 'svg';

function svgDataUrl(markup) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup); }
function svgFile(markup) { return /^<\?xml/.test(markup) ? markup : '<?xml version="1.0" encoding="UTF-8"?>\n' + markup; }

function assetBaseName(a) {
  let base = '';
  if (a.url && isHttp(a.url)) {
    try { base = decodeURIComponent(new URL(a.url).pathname.split('/').filter(Boolean).pop() || ''); } catch { /* ignore */ }
  }
  base = base.replace(/\.[a-z0-9]{2,5}$/i, '');
  if (!base || base.length < 2) base = (a.markup ? 'inline-svg' : a.kind === 'bg' ? 'background' : 'image') + '-' + (a.id + 1);
  return fileSafe(base).slice(0, 80);
}

const Assets = {
  busy: false,
  progressBox: null,

  render(main) {
    if (!App.assets) {
      main.append(loading('Collecting images & SVGs…'));
      sendTab({ type: 'assets:collect' }).then((r) => {
        App.assets = (r && r.assets) || [];
        if (App.module === 'assets') { main.replaceChildren(); Assets.render(main); }
      }).catch(() => {
        main.replaceChildren(h('div', { class: 'state-full' }, h('div', { html: ICON.alert }), h('b', null, 'Could not scan assets'), h('div', null, 'Reload the tab and try again.')));
      });
      return;
    }
    const st = App.assetState;
    const top = h('div', { style: { padding: '12px 14px 10px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', flex: 'none' } });
    const pane = h('div', { class: 'pane' });
    main.append(top, pane);

    const draw = () => {
      const all = App.assets;
      const nImg = all.filter((a) => !isSvgAsset(a)).length;
      const nSvg = all.length - nImg;
      let list = st.filter === 'images' ? all.filter((a) => !isSvgAsset(a)) : st.filter === 'svg' ? all.filter(isSvgAsset) : all;
      if (st.hideSmall) list = list.filter((a) => !(a.w && a.h && a.w < 32 && a.h < 32));
      if (st.q) list = list.filter((a) => (a.url || '').toLowerCase().includes(st.q) || (a.alt || '').toLowerCase().includes(st.q) || (a.format || '').includes(st.q));
      const selCount = [...st.selected].filter((id) => all[id]).length;

      const search = h('input', { class: 'input', placeholder: 'Filter by URL, alt or format…', value: st.q });
      search.addEventListener('input', () => {
        st.q = search.value.toLowerCase();
        clearTimeout(search._t);
        search._t = setTimeout(() => { draw(); const s = top.querySelector('.search input'); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }, 200);
      });
      const zipBtn = h('button', { class: 'btn primary', onclick: () => Assets.zip(selCount ? all.filter((a) => st.selected.has(a.id)) : list) },
        icon('zip'), selCount ? `Download Selected (${selCount}) ZIP` : `Download All (${list.length}) ZIP`);
      Assets.progressBox = h('div', { class: 'toolbar', style: { marginTop: '8px', display: 'none' } });
      top.replaceChildren(
        h('div', { class: 'toolbar' },
          seg([['all', `All (${all.length})`], ['images', `Images (${nImg})`], ['svg', `SVGs (${nSvg})`]], st.filter, (v) => { st.filter = v; draw(); }),
          h('div', { class: 'search' }, h('span', { html: ICON.search }), search),
          zipBtn),
        h('div', { class: 'toolbar', style: { marginTop: '8px' } },
          toggle('Hide tiny (<32px)', st.hideSmall, (v) => { st.hideSmall = v; draw(); }),
          h('span', { class: 'spacer' }),
          h('button', { class: 'btn sm ghost', onclick: () => { list.forEach((a) => st.selected.add(a.id)); draw(); } }, 'Select all'),
          selCount ? h('button', { class: 'btn sm ghost', onclick: () => { st.selected.clear(); draw(); } }, 'Clear selection') : null,
          h('span', { class: 'muted', style: { fontSize: '11.5px' } }, 'Click a card to download')),
        Assets.progressBox);

      pane.replaceChildren();
      if (!list.length) { pane.append(emptyState('image', 'No assets found', all.length ? 'Nothing matches this filter.' : 'This page has no images or SVGs.')); return; }
      const grid = h('div', { class: 'asset-grid' + (selCount ? ' assets-selecting' : '') });
      list.forEach((a) => grid.append(Assets.card(a, draw)));
      pane.append(grid);
    };
    draw();
  },

  card(a, redraw) {
    const st = App.assetState;
    const dim = h('span', { class: 'dim' }, a.w && a.h ? `${a.w} × ${a.h}` : '— × —');
    const pv = h('div', { class: 'pv' });
    const img = h('img', { loading: 'lazy', alt: a.alt || '', decoding: 'async' });
    img.onload = () => {
      if ((!a.w || !a.h) && img.naturalWidth) { a.w = img.naturalWidth; a.h = img.naturalHeight; dim.textContent = `${a.w} × ${a.h}`; }
    };
    img.onerror = () => { img.replaceWith(h('div', { class: 'noprev' }, 'Preview blocked', h('br'), 'still downloadable')); };
    img.src = a.markup ? svgDataUrl(a.markup) : a.url;
    pv.append(img);
    if (a.count > 1) pv.append(h('span', { class: 'count-pill', title: 'Times used on the page' }, `×${a.count}`));

    const fmt = (a.format || 'img').toUpperCase();
    const card = h('div', {
      class: 'asset' + (st.selected.has(a.id) ? ' selected' : ''),
      title: (a.url && !a.url.startsWith('data:') ? a.url : (a.alt || KIND_LABEL[a.kind] || '')) + '\nClick to download'
    },
      h('div', { class: 'check', title: 'Select', html: ICON.check }),
      h('div', { class: 'hover-actions' },
        h('button', { title: 'Download', html: ICON.download, 'data-act': 'dl' }),
        a.url && isHttp(a.url) ? h('button', { title: 'Open in new tab', html: ICON.external, 'data-act': 'open' }) : null,
        h('button', { title: a.markup ? 'Copy SVG code' : 'Copy URL', html: ICON.copy, 'data-act': 'copy' }),
        h('button', { title: 'Locate on page', html: ICON.locate, 'data-act': 'locate' })),
      pv,
      h('div', { class: 'info' },
        h('span', { class: 'fmt ' + (a.format || '') }, fmt),
        dim,
        h('span', { class: 'kind' }, KIND_LABEL[a.kind] || '')));

    card.addEventListener('click', (e) => {
      if (e.target.closest('.check')) {
        if (st.selected.has(a.id)) st.selected.delete(a.id); else st.selected.add(a.id);
        redraw();
        return;
      }
      const actBtn = e.target.closest('[data-act]');
      const act = actBtn ? actBtn.dataset.act : 'dl';
      if (act === 'open') openTab(a.url);
      else if (act === 'copy') copyText(a.markup ? svgFile(a.markup) : a.url);
      else if (act === 'locate') scrollToOnPage('asset', a.id);
      else Assets.downloadOne(a);
    });
    return card;
  },

  async downloadOne(a) {
    const folder = `SEO Sync/${fileSafe(App.host)}/`;
    try {
      if (a.markup) {
        downloadBlob(new Blob([svgFile(a.markup)], { type: 'image/svg+xml' }), `${folder}${assetBaseName(a)}.svg`);
      } else {
        let url = a.url;
        if (url.startsWith('blob:')) url = (await sendTab({ type: 'assets:blob', url })).dataUrl;
        // Known format → name it with its real extension; unknown → let Chrome pick from Content-Type.
        const filename = a.format ? `${folder}${assetBaseName(a)}.${a.format}` : undefined;
        const r = await bg({ type: 'download', url, filename });
        if (r && r.error) throw new Error(r.error);
      }
      toast('Download started');
    } catch (e) {
      toast('Download failed: ' + (e.message || e), 3000);
    }
  },

  async fetchBytes(a) {
    if (a.markup) return { bytes: new TextEncoder().encode(svgFile(a.markup)), ext: 'svg' };
    let url = a.url;
    if (url.startsWith('blob:')) url = (await sendTab({ type: 'assets:blob', url })).dataUrl;
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const ct = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const buf = await res.arrayBuffer();
    return { bytes: new Uint8Array(buf), ext: MIME_EXT[ct] || a.format || 'bin' };
  },

  async zip(list) {
    if (!list.length) { toast('Nothing to download'); return; }
    if (Assets.busy) return;
    Assets.busy = true;
    const box = Assets.progressBox;
    const bar = h('span', { style: { width: '0%' } });
    const label = h('span', { class: 'muted', style: { fontSize: '12px', whiteSpace: 'nowrap' } }, `Fetching 0 / ${list.length}`);
    let cancelled = false;
    box.replaceChildren(h('div', { class: 'progress' }, bar), label, h('button', { class: 'btn sm ghost', onclick: () => { cancelled = true; } }, 'Cancel'));
    box.style.display = 'flex';

    const zip = new SeoSyncZip();
    const failed = [];
    let done = 0, idx = 0;
    const worker = async () => {
      while (idx < list.length && !cancelled) {
        const a = list[idx++];
        try {
          const { bytes, ext } = await Assets.fetchBytes(a);
          zip.add(`${assetBaseName(a)}.${ext}`, bytes);
        } catch (e) {
          failed.push(`${a.url || 'inline svg #' + (a.id + 1)}  —  ${e.message || e}`);
        }
        done++;
        bar.style.width = (done / list.length * 100) + '%';
        label.textContent = `Fetching ${done} / ${list.length}`;
      }
    };
    try {
      await Promise.all(Array.from({ length: 6 }, worker));
    } finally {
      Assets.busy = false;
      box.style.display = 'none';
    }
    if (cancelled) { toast('ZIP cancelled'); return; }
    if (failed.length) zip.add('_failed-downloads.txt', 'These assets could not be fetched (hotlink protection, auth or network):\n\n' + failed.join('\n'));
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlob(zip.toBlob(), `${fileSafe(App.host)}-assets-${stamp}.zip`);
    toast(failed.length ? `ZIP ready — ${list.length - failed.length} saved, ${failed.length} failed` : `ZIP ready — ${list.length} assets`, 3000);
  }
};

/* =====================================================================
   MODULE 4 — Quick Settings
   ===================================================================== */
const Settings = {
  render(main) {
    const s = App.settings;
    const pane = h('div', { class: 'pane' });
    const wrap = h('div', { class: 'settings-wrap' });
    pane.append(wrap);
    main.append(pane);

    const row = (title, desc, control) => h('div', { class: 'util-row' }, h('div', { class: 'lbl' }, h('b', null, title), h('span', null, desc)), control);
    const saveWidget = (patch) => saveSetting('widget', Object.assign({}, App.settings.widget, patch));

    wrap.append(h('div', { class: 'section-title', style: { marginTop: 0 } }, 'Floating side widget'));
    wrap.append(h('div', { class: 'card set-card' },
      row('Enable Floating Side Widget', 'Shows a draggable 48px button on every web page for one-click access to all tools.',
        toggle('', s.widget.enabled, (v) => { saveWidget({ enabled: v }); syncWidgetBtn(); toast(v ? 'Widget enabled on all pages' : 'Widget disabled'); })),
      row('Dock side', 'You can also drag the button across the screen to switch sides.',
        seg([['left', 'Left'], ['right', 'Right']], s.widget.side, (v) => saveWidget({ side: v }))),
      row('Reset position', 'Move the button back to the vertical centre.',
        h('button', { class: 'btn sm', onclick: () => { saveWidget({ top: 50 }); toast('Position reset'); } }, 'Reset'))));

    wrap.append(h('div', { class: 'section-title' }, 'Appearance & behaviour'));
    const modSel = h('select', { class: 'input', style: { width: '180px' } },
      [['seo', 'Detailed SEO'], ['density', 'Keyword Density'], ['tech', 'Technologies'], ['whois', 'Whois & DNS'], ['highlighter', 'Link Highlighter'], ['assets', 'Asset Downloader'], ['inspector', 'Font Inspector'], ['settings', 'Quick Settings']].map(([v, l]) => h('option', { value: v }, l)));
    modSel.value = s.defaultModule;
    modSel.addEventListener('change', () => { saveSetting('defaultModule', modSel.value); toast('Saved'); });
    wrap.append(h('div', { class: 'card set-card' },
      row('Theme', 'Applies to the popup and the floating panel.',
        seg([['light', 'Light'], ['dark', 'Dark'], ['system', 'System']], s.theme, (v) => { saveSetting('theme', v); applyTheme(); })),
      row('Open on', 'Module shown when the toolbar popup opens.', modSel)));

    wrap.append(h('div', { class: 'section-title' }, 'Link highlighter'));
    const hl = s.highlighter;
    wrap.append(h('div', { class: 'card set-card' },
      row('Current mode', hl.mode === 'off' ? 'Off' : `Highlighting ${hl.mode === 'all' ? 'all links' : hl.mode + ' links'} on every page.`,
        h('button', { class: 'btn sm', onclick: () => switchModule('highlighter') }, 'Configure')),
      row('Turn off everywhere', 'Removes highlights from all open tabs.',
        h('button', { class: 'btn sm danger', onclick: () => { saveSetting('highlighter', Object.assign({}, App.settings.highlighter, { mode: 'off' })); toast('Highlighter turned off'); switchModule('settings'); } }, 'Turn off')),
      row('Reset colours & style', 'Yellow dofollow, red nofollow, 2px solid.',
        h('button', { class: 'btn sm', onclick: () => { saveSetting('highlighter', Object.assign({}, SEOSYNC_DEFAULTS.highlighter, { mode: App.settings.highlighter.mode, lastMode: App.settings.highlighter.lastMode })); toast('Highlighter style reset'); } }, 'Reset'))));

    wrap.append(h('div', { class: 'section-title' }, 'Keyboard shortcuts'));
    wrap.append(h('div', { class: 'card set-card' },
      row('Open SEO Sync', 'Opens the toolbar popup.', h('span', { class: 'chip mono' }, 'Alt+Shift+S')),
      row('Toggle highlighter', 'Switches between Off and All links.', h('span', { class: 'chip mono' }, 'Alt+Shift+H')),
      row('Toggle floating widget', 'Shows / hides the side button.', h('span', { class: 'chip mono' }, 'Alt+Shift+W')),
      row('Toggle font inspector', 'Turns the text & font inspector on / off.', h('span', { class: 'chip mono' }, 'Alt+Shift+F')),
      row('Customise shortcuts', 'Opens Chrome’s shortcut manager.',
        h('button', { class: 'btn sm', onclick: () => openTab('chrome://extensions/shortcuts') }, icon('external'), 'Open'))));

    wrap.append(h('div', { class: 'section-title' }, 'Data'));
    wrap.append(h('div', { class: 'card set-card' },
      row('Reset all settings', 'Restores every preference to its default value.',
        h('button', {
          class: 'btn sm danger', onclick: async () => {
            await chrome.storage.sync.set(JSON.parse(JSON.stringify(SEOSYNC_DEFAULTS)));
            App.settings = seosyncMerge({});
            applyTheme();
            toast('All settings reset');
            switchModule('settings');
          }
        }, 'Reset all'))));
    wrap.append(h('div', { class: 'muted', style: { textAlign: 'center', fontSize: '11.5px', margin: '16px 0 4px' } },
      `SEO Sync v${chrome.runtime.getManifest().version} · Settings sync across your Chrome profile`));
  }
};

/* =====================================================================
   MODULE 5 — Text & Font Inspector
   ===================================================================== */
const Inspector = {
  render(main) {
    const pane = h('div', { class: 'pane' });
    main.append(pane);
    const save = (patch) => saveSetting('inspector', Object.assign({}, App.settings.inspector, patch));
    const s = App.settings.inspector;

    const status = h('div', { class: 'mode-note', style: { marginTop: '8px' } });
    const setStatus = (on) => status.replaceChildren(h('span', { class: 'live-dot' + (on ? '' : ' off') }),
      on ? 'Active on every page. Select or click any text to inspect it. Press Esc on the page to exit.' : 'Inspector is off.');
    setStatus(s.enabled);

    const mainToggle = toggle('', s.enabled, (v) => {
      save({ enabled: v });
      setStatus(v);
      toast(v ? 'Inspector on — select any text on the page' : 'Inspector off');
      if (v && App.embedded) setTimeout(() => sendTab({ type: 'widget:close' }).catch(() => {}), 600);
    });

    const row = (title, desc, control) => h('div', { class: 'util-row' }, h('div', { class: 'lbl' }, h('b', null, title), h('span', null, desc)), control);
    pane.append(h('div', { class: 'card insp-hero' },
      h('div', { class: 'insp-hero-top' },
        h('div', { class: 'insp-icon', html: ICON.type }),
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('b', { style: { fontSize: '14px' } }, 'Text & Font Inspector'),
          h('div', { class: 'muted', style: { fontSize: '12px' } }, 'Shows font name, size, weight, line-height, colour, contrast and more for any text on the page.')),
        mainToggle),
      status));

    pane.append(h('div', { class: 'card set-card', style: { marginTop: '10px' } },
      row('Hover preview', 'Outline the element under the cursor with a mini font label.', toggle('', s.hover, (v) => save({ hover: v }))),
      row('Click to inspect', 'Click any element to open its card. Link clicks are paused while the inspector is on.', toggle('', s.click, (v) => save({ click: v }))),
      row('Select to inspect', 'Highlight text with the mouse to inspect exactly that selection.', badge('Always on', 'good'))));

    // Page typography
    const fontsBox = h('div', null, h('div', { class: 'card muted', style: { textAlign: 'center' } }, 'Analysing typography…'));
    const scaleBox = h('div');
    pane.append(h('div', { class: 'section-title' }, 'Fonts used on this page'), fontsBox,
      h('div', { class: 'section-title' }, 'Typography scale'), scaleBox);

    sendTab({ type: 'typo:collect' }).then((r) => {
      if (!r || r.error) throw new Error(r && r.error);
      Inspector.drawFonts(fontsBox, r);
      Inspector.drawScale(scaleBox, r);
    }).catch(() => fontsBox.replaceChildren(h('div', { class: 'card' }, alertBox('warn', 'Could not analyse this page. Reload the tab and try again.'))));
  },

  drawFonts(box, r) {
    if (!r.fonts.length) { box.replaceChildren(emptyState('type', 'No visible text found')); return; }
    const list = h('div', { class: 'list' });
    r.fonts.forEach((f) => {
      const pct = Math.round(f.share * 1000) / 10;
      list.append(h('div', { class: 'row', title: 'Click to locate a sample on the page', onclick: () => f.sampleIdx >= 0 && scrollToOnPage('typo', f.sampleIdx) },
        h('div', { class: 'font-badge' }, 'Aa'),
        h('div', { class: 'main-col' },
          h('div', { class: 'title' }, f.name, f.generic ? h('span', { class: 'muted', style: { fontWeight: 500 } }, ' (system default)') : null),
          h('div', { class: 'sub', title: f.stack }, f.stack),
          h('div', { class: 'tags' },
            badge(`${pct}% of text`, 'primary', 'sm'),
            badge(`${f.elements} element${f.elements === 1 ? '' : 's'}`, '', 'sm'),
            f.weights.map((w) => badge(String(w), 'info', 'sm')),
            f.italic ? badge('italic', 'warn', 'sm') : null),
          h('div', { class: 'font-sizes' }, 'Sizes: ', f.sizes.slice(0, 8).map((s) => `${s}px`).join(' · ') + (f.sizes.length > 8 ? ` +${f.sizes.length - 8}` : '')),
          f.sample ? h('div', { class: 'font-sample' }, '“' + f.sample + '”') : null),
        h('div', { class: 'actions' }, copyBtn(`font-family: ${f.stack};`, 'Copy font-family'))));
    });
    box.replaceChildren(list);
  },

  drawScale(box, r) {
    if (!r.scale.length) { box.replaceChildren(h('div', { class: 'card muted' }, 'No headings or paragraphs found.')); return; }
    const tbl = h('table', { class: 'table scale-table' },
      h('thead', null, h('tr', null, ['Element', 'Font', 'Size', 'Weight', 'Line height', 'Colour'].map((t) => h('th', null, t)))),
      h('tbody', null, r.scale.map((x) => h('tr', { style: { cursor: 'pointer' }, title: 'Click to locate on the page', onclick: () => scrollToOnPage('typo', x.idx) },
        h('td', null, `<${x.tag}>`, h('span', { class: 'muted' }, ` ×${x.count}`)),
        h('td', null, x.font),
        h('td', null, `${x.size}px`, h('span', { class: 'muted' }, ` ${x.rem}rem`)),
        h('td', null, String(x.weight)),
        h('td', null, x.lineHeight === 'normal' ? 'normal' : `${x.lineHeight}px`),
        h('td', null, h('span', { class: 'swatch', style: { background: x.color, marginRight: '6px', verticalAlign: '-1px' } }), x.color)))));
    const css = r.scale.map((x) => `${x.tag} { font-family: ${x.font}; font-size: ${x.size}px; font-weight: ${x.weight}; line-height: ${x.lineHeight === 'normal' ? 'normal' : x.lineHeight + 'px'}; color: ${x.color}; }`).join('\n');
    box.replaceChildren(h('div', { class: 'card', style: { padding: 0, overflow: 'hidden' } },
      h('div', { class: 'card-h', style: { padding: '10px 12px 6px' } }, h('div', { class: 'card-t' }, 'First visible instance of each element'), copyBtn(css, 'Copy as CSS')),
      tbl));
  }
};

function errorState(title, text) {
  return h('div', { class: 'state-full' }, h('div', { html: ICON.alert }), h('b', null, title), text ? h('div', null, text) : null);
}

/* =====================================================================
   MODULE 6 — Keyword Density
   ===================================================================== */
function foundIn(x) {
  if (!x.t && !x.d && !x.h1) return h('span', { class: 'muted' }, '–');
  const chip = (on, label, tip) => h('span', { class: 'fi-chip' + (on ? '' : ' off'), 'data-tip': on ? tip : null }, label);
  return h('span', { class: 'fi-set' }, chip(x.t, 'T', 'In the title'), chip(x.d, 'D', 'In the meta description'), chip(x.h1, 'H1', 'In the H1 heading'));
}

const Density = {
  n: 1,
  q: '',
  exclude: false,
  limit: 200,

  render(main) {
    if (!App.density) {
      main.append(loading('Counting keywords…'));
      sendTab({ type: 'density:collect', excludeChrome: Density.exclude }).then((r) => {
        if (!r || r.error || !r.lists) throw new Error(r && r.error);
        App.density = r;
        if (App.module === 'density') { main.replaceChildren(); Density.render(main); }
      }).catch(() => {
        if (App.module === 'density') main.replaceChildren(errorState('Could not read the page', 'Reload the tab and try again.'));
      });
      return;
    }
    const d = App.density;
    const top = h('div', { class: 'dens-top' });
    const pane = h('div', { class: 'pane' });
    main.append(top, pane);

    const list = () => d.lists[Density.n - 1];
    const pct = (c) => (d.totalWords ? (c / d.totalWords * 100).toFixed(2) : '0.00') + '%';
    const visible = () => { const items = list().items; return Density.q ? items.filter((x) => x.k.includes(Density.q)) : items; };

    const tabs = h('div', { class: 'ngram-tabs', role: 'tablist' });
    d.lists.forEach((l) => {
      const b = h('button', { type: 'button', role: 'tab', class: 'ngram' + (l.n === Density.n ? ' active' : '') },
        h('span', null, `${l.n} word${l.n > 1 ? 's' : ''}`), h('b', null, fmtNum(l.total)));
      b.addEventListener('click', () => {
        Density.n = l.n;
        Density.limit = 200;
        tabs.querySelectorAll('.ngram').forEach((x) => x.classList.toggle('active', x === b));
        draw();
      });
      tabs.append(b);
    });

    const search = h('input', { class: 'input', placeholder: 'Search keyword…', value: Density.q });
    search.addEventListener('input', () => { Density.q = search.value.trim().toLowerCase(); Density.limit = 200; draw(); });
    const copyLabel = h('span');
    const copyAll = h('button', { class: 'btn sm', title: 'Copy keyword, count and density for the rows shown' }, icon('copy'), copyLabel);
    copyAll.addEventListener('click', () => copyText(visible().map((x) => `${x.k}\t${x.c}\t${pct(x.c)}`).join('\n')));
    const note = h('div', { class: 'dens-note' });
    top.append(tabs,
      h('div', { class: 'toolbar', style: { marginTop: '10px' } },
        h('div', { class: 'search' }, h('span', { html: ICON.search }), search),
        toggle('Exclude header & footer', Density.exclude, (v) => { Density.exclude = v; App.density = null; switchModule('density'); }),
        copyAll,
        h('button', { class: 'btn sm', title: 'Export every list (1–5 words) as CSV', onclick: () => Density.exportCSV() }, icon('download'), 'CSV')),
      note);

    const draw = (keepScroll) => {
      const l = list();
      const rows = visible();
      copyLabel.textContent = `Copy ${fmtNum(rows.length)}`;
      note.replaceChildren(...[
        Density.n > 1 ? h('span', null, 'Phrases used at least twice ·') : null,
        h('span', null, 'Density = count ÷ ', h('b', null, fmtNum(d.totalWords)), ' words',
          d.excludeChrome ? ` (${fmtNum(d.excludedWords)} header, nav & footer words left out)` : ''),
        helpTip('How often a word or phrase appears, as a share of all words on the page. Stop words such as "the" and "and" are not counted as keywords.\nT = in the title, D = in the meta description, H1 = in the main heading.')
      ].filter(Boolean));
      pane.replaceChildren();
      if (!keepScroll) pane.scrollTop = 0;
      if (!rows.length) {
        pane.append(emptyState('search', Density.q ? 'No keywords match' : 'No keywords found',
          Density.q ? 'Try another search.' : Density.n > 1 ? 'No phrase of this length repeats on the page.' : 'This page has no readable text.'));
        return;
      }
      const max = rows.reduce((m, x) => Math.max(m, x.c), 1);
      const tbody = h('tbody');
      rows.slice(0, Density.limit).forEach((x) => tbody.append(h('tr', null,
        h('td', { class: 'kw' }, x.k),
        h('td', { class: 'fi' }, foundIn(x)),
        h('td', { class: 'num' }, fmtNum(x.c)),
        h('td', { class: 'num' }, h('span', { class: 'dbar' }, h('i', { style: { width: Math.max(4, x.c / max * 100) + '%' } })), pct(x.c)))));
      pane.append(h('div', { class: 'card dcard' }, h('table', { class: 'dtable' },
        h('thead', null, h('tr', null, h('th', null, 'Keyword'), h('th', { class: 'fi' }, 'Found in'), h('th', { class: 'num' }, 'Count'), h('th', { class: 'num' }, 'Density'))),
        tbody)));
      if (rows.length > Density.limit) {
        pane.append(h('div', { class: 'more' }, h('button', { class: 'btn', onclick: () => { Density.limit += 500; draw(true); } },
          `Show more (${fmtNum(rows.length - Density.limit)} remaining)`)));
      } else if (!Density.q && l.total > l.items.length) {
        pane.append(h('div', { class: 'more muted' }, `Showing the top ${fmtNum(l.items.length)} of ${fmtNum(l.total)}.`));
      }
    };
    draw();
  },

  exportCSV() {
    const d = App.density;
    if (!d) return;
    const rows = [['Keyword', 'Words', 'Count', 'Density %', 'In title', 'In description', 'In H1']];
    d.lists.forEach((l) => l.items.forEach((x) => rows.push([x.k, l.n, x.c, d.totalWords ? (x.c / d.totalWords * 100).toFixed(2) : '0',
      x.t ? 'yes' : '', x.d ? 'yes' : '', x.h1 ? 'yes' : ''])));
    exportCSV(rows, 'keyword-density');
  }
};

/* =====================================================================
   MODULE 7 — Technologies
   ===================================================================== */
function techInitials(name) {
  const w = name.split(/\s+/).filter(Boolean);
  const second = w.slice(1).find((x) => /^[A-Z0-9]/.test(x));
  return ((w[0] || '?')[0] + (second ? second[0] : '')).toUpperCase();
}

// Bundled brand logo (lib/tech-icons.js), or coloured initials when there is none.
const SVG_NS = 'http://www.w3.org/2000/svg';
function techLogo(t) {
  const entry = (globalThis.SEOSYNC_TECH_ICONS || {})[t.name];
  if (!entry) return h('span', { class: 'tech-logo tech-ic', style: { color: t.color } }, techInitials(t.name));
  const [hex, d] = entry;
  const n = parseInt(hex, 16);
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  const tone = lum > 0.62 ? ' hi' : ''; // near-white logos get a dark fill (see .tech-logo.hi)
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return h('span', { class: 'tech-logo' + tone, style: `--brand:#${hex}` }, svg);
}

const Tech = {
  render(main) {
    if (!App.tech) {
      main.append(loading('Detecting technologies…'));
      bg({ type: 'tech:detect', tabId: App.tabId, url: App.url }).then((r) => {
        if (!r || r.error || !r.techs) throw new Error((r && r.error) || 'No response from the page.');
        App.tech = r;
        if (App.module === 'tech') { main.replaceChildren(); Tech.render(main); }
      }).catch((e) => {
        if (App.module === 'tech') main.replaceChildren(errorState('Could not analyse this page', String(e.message || e)));
      });
      return;
    }
    const list = App.tech.techs;
    const pane = h('div', { class: 'pane' });
    main.append(pane);
    const csvRows = () => [['Category', 'Technology', 'Version', 'Detected from', 'Website'],
      ...list.map((t) => [t.cat, t.name, t.version, t.via.join('; '), t.web])];
    pane.append(h('div', { class: 'card tech-head' },
      h('div', { class: 'card-t' }, 'Technologies', badge(`${list.length} detected`, 'primary', 'sm')),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn sm', onclick: () => copyText(list.map((t) => `${t.cat}: ${t.name}${t.version ? ' ' + t.version : ''}`).join('\n')) }, icon('copy'), 'Copy'),
      h('button', { class: 'btn sm', onclick: () => exportCSV(csvRows(), 'technologies') }, icon('download'), 'Export CSV')));
    if (!list.length) {
      pane.append(emptyState('layers', 'No technologies detected', 'SEO Sync found no known scripts, frameworks or server signatures on this page.'));
      return;
    }
    const groups = new Map();
    list.forEach((t) => { if (!groups.has(t.cat)) groups.set(t.cat, []); groups.get(t.cat).push(t); });
    const cols = h('div', { class: 'tech-cols' });
    for (const [cat, items] of groups) {
      cols.append(h('div', { class: 'tech-group' },
        h('div', { class: 'tech-cat' }, cat),
        items.map((t) => h('div', { class: 'tech-item', 'data-tip': 'Detected from ' + t.via.join(', ') },
          techLogo(t),
          h('span', { class: 'tech-name' },
            t.web ? h('a', { href: t.web, onclick: (e) => { e.preventDefault(); openTab(t.web); } }, t.name) : h('span', null, t.name),
            t.version ? h('span', { class: 'tech-ver' }, t.version) : null)))));
    }
    pane.append(cols, h('div', { class: 'mode-note', style: { margin: '2px 2px 4px' } }, icon('info'),
      App.tech.headersChecked
        ? 'Detected from this page’s scripts, markup and HTTP headers. Tools that leave no trace on the page can’t be detected.'
        : 'Detected from this page’s scripts and markup. The HTTP headers could not be fetched, so servers and hosting may be missing.'));
  }
};

/* =====================================================================
   MODULE 8 — Whois & DNS
   ===================================================================== */
const RDAP_STATUS = {
  'active': 'The domain is registered and active.',
  'client transfer prohibited': 'The registrar has locked the domain against transfers. This is normal protection.',
  'client delete prohibited': 'The registrar blocks deletion of the domain.',
  'client update prohibited': 'The registrar blocks changes to the domain record.',
  'client renew prohibited': 'The registrar blocks renewal of the domain.',
  'client hold': 'The registrar has suspended the domain, so it does not resolve.',
  'server transfer prohibited': 'The registry has locked the domain against transfers.',
  'server delete prohibited': 'The registry blocks deletion of the domain.',
  'server update prohibited': 'The registry blocks changes to the domain record.',
  'server renew prohibited': 'The registry blocks renewal of the domain.',
  'server hold': 'The registry has suspended the domain, so it does not resolve.',
  'redemption period': 'The registration has expired. The owner can still restore it before it is deleted.',
  'pending delete': 'The domain will be deleted and released soon.',
  'pending transfer': 'A transfer to another registrar is in progress.',
  'auto renew period': 'The registration was just renewed automatically.',
  'inactive': 'The domain has no name servers, so it does not resolve.'
};
const WHOIS_HELP = {
  domain: 'The registered domain this page belongs to.',
  registrar: 'The company the domain is registered through.',
  ianaId: 'The registrar’s accreditation number at IANA.',
  created: 'When the domain was first registered. Older domains are not ranked higher for their age alone, but the date shows the site’s history.',
  expires: 'When the current registration ends unless it is renewed.',
  updated: 'When the domain record was last changed at the registry.',
  status: 'EPP status codes set by the registrar or registry. Hover a status for its meaning.',
  ns: 'The DNS servers that answer for this domain.',
  dnssec: 'Whether the domain’s DNS records are cryptographically signed.',
  registrant: 'The domain owner, where the registrar publishes it. Most owners are hidden for privacy.',
  abuse: 'Where to report abuse (spam, phishing, malware) to the registrar.'
};

function vcardValue(ent, key) {
  const props = ent && Array.isArray(ent.vcardArray) && ent.vcardArray[1];
  const p = Array.isArray(props) && props.find((x) => x[0] === key);
  if (!p) return '';
  return Array.isArray(p[3]) ? p[3].filter(Boolean).join(', ') : String(p[3] || '');
}
function vcardCountry(ent) {
  const props = ent && Array.isArray(ent.vcardArray) && ent.vcardArray[1];
  const p = Array.isArray(props) && props.find((x) => x[0] === 'adr');
  if (!p) return '';
  return (p[1] && p[1].cc) || (Array.isArray(p[3]) ? p[3][6] || '' : '');
}
function findEntity(entities, role) {
  for (const e of entities || []) {
    if ((e.roles || []).includes(role)) return e;
    const inner = findEntity(e.entities, role);
    if (inner) return inner;
  }
  return null;
}

function rdapSummary(j, rel) {
  const ev = (a) => {
    const e = (j.events || []).find((x) => x.eventAction === a) || ((rel && rel.events) || []).find((x) => x.eventAction === a);
    return e ? e.eventDate : '';
  };
  const registrar = findEntity(j.entities, 'registrar') || findEntity(rel && rel.entities, 'registrar');
  const abuse = findEntity(registrar && registrar.entities, 'abuse') || findEntity(rel && rel.entities, 'abuse') || findEntity(j.entities, 'abuse');
  const registrant = findEntity(rel && rel.entities, 'registrant') || findEntity(j.entities, 'registrant');
  const iana = registrar && (registrar.publicIds || []).find((p) => /iana/i.test(p.type || ''));
  const org = registrant ? (vcardValue(registrant, 'org') || vcardValue(registrant, 'fn')) : '';
  return {
    name: (j.ldhName || '').toLowerCase(),
    unicode: j.unicodeName && j.unicodeName.toLowerCase() !== (j.ldhName || '').toLowerCase() ? j.unicodeName : '',
    registrar: vcardValue(registrar, 'fn') || (registrar && registrar.handle) || '',
    ianaId: iana ? String(iana.identifier) : '',
    created: ev('registration'), expires: ev('expiration'), updated: ev('last changed'),
    status: j.status || [],
    ns: (j.nameservers || []).map((n) => (n.ldhName || n.unicodeName || '').toLowerCase().replace(/\.$/, '')).filter(Boolean),
    dnssec: j.secureDNS ? (j.secureDNS.delegationSigned ? 'signed' : 'unsigned') : '',
    registrantOrg: org && !/redact|privacy|withheld|not disclosed|data protected/i.test(org) ? org : '',
    registrantCountry: registrant ? vcardCountry(registrant) : '',
    hasRegistrant: !!registrant,
    abuseEmail: vcardValue(abuse, 'email'),
    abusePhone: vcardValue(abuse, 'tel').replace(/^tel:/i, '')
  };
}

function fmtUtc(s) {
  const d = new Date(s);
  return isNaN(d) ? String(s) : d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}
function domainAge(s) {
  const d = new Date(s), now = new Date();
  if (isNaN(d)) return '';
  let months = (now.getUTCFullYear() - d.getUTCFullYear()) * 12 + now.getUTCMonth() - d.getUTCMonth();
  if (now.getUTCDate() < d.getUTCDate()) months--;
  const y = Math.floor(months / 12), m = months % 12;
  const part = (n, u) => `${n} ${u}${n === 1 ? '' : 's'}`;
  return y ? part(y, 'year') + (m ? ', ' + part(m, 'month') : '') : part(Math.max(0, m), 'month');
}

const NS_PROVIDERS = [
  [/\.ns\.cloudflare\.com$/, 'Cloudflare'], [/awsdns/, 'Amazon Route 53'], [/domaincontrol\.com$/, 'GoDaddy'],
  [/googledomains\.com$|^ns-cloud-[a-z]\d/, 'Google Cloud DNS'], [/azure-dns\./, 'Azure DNS'], [/nsone\.net$/, 'NS1'],
  [/dnsimple/, 'DNSimple'], [/digitalocean\.com$/, 'DigitalOcean'], [/vercel-dns\.com$/, 'Vercel'], [/netlify/, 'Netlify'],
  [/registrar-servers\.com$/, 'Namecheap'], [/dns-parking\.com$|hostinger/, 'Hostinger'], [/wixdns\.net$/, 'Wix'],
  [/squarespacedns|squarespace/, 'Squarespace'], [/shopify/, 'Shopify'], [/dynect\.net$/, 'Oracle Dyn'], [/ultradns/, 'UltraDNS'],
  [/akam\.net$/, 'Akamai'], [/bluehost\.com$/, 'Bluehost'], [/siteground/, 'SiteGround'], [/namebright/, 'NameBright'],
  [/name-services\.com$/, 'Enom'], [/hover\.com$/, 'Hover'], [/porkbun\.com$/, 'Porkbun'], [/dns\.he\.net$/, 'Hurricane Electric'],
  [/linode\.com$/, 'Linode'], [/ovh\.net$/, 'OVHcloud'], [/hetzner/, 'Hetzner'], [/gandi\.net$/, 'Gandi'], [/name\.com$/, 'Name.com'],
  [/ui-dns\.|ionos/, 'IONOS'], [/webflow/, 'Webflow']
];
const MX_PROVIDERS = [
  [/google\.com$|googlemail\.com$/, 'Google Workspace'], [/outlook\.com$/, 'Microsoft 365'], [/zoho\./, 'Zoho Mail'],
  [/protonmail|proton\.me/, 'Proton Mail'], [/mimecast/, 'Mimecast'], [/pphosted\.com|ppe-hosted/, 'Proofpoint'],
  [/mailgun\.org$/, 'Mailgun'], [/sendgrid\.net$/, 'SendGrid'], [/amazonaws\.com$|amazonses/, 'Amazon SES'],
  [/secureserver\.net$/, 'GoDaddy'], [/registrar-servers\.com$|privateemail\.com$/, 'Namecheap'], [/yandex/, 'Yandex Mail'],
  [/icloud\.com$/, 'iCloud Mail'], [/messagingengine\.com$|fastmail/, 'Fastmail'], [/barracudanetworks/, 'Barracuda'],
  [/titan\.email$/, 'Titan'], [/hostinger/, 'Hostinger']
];
const dnsProvider = (hosts, list) => { for (const x of hosts) for (const [re, name] of list) if (re.test(x)) return name; return ''; };
const txtValue = (v) => {
  const parts = String(v || '').match(/"((?:[^"\\]|\\.)*)"/g);
  return parts ? parts.map((p) => p.slice(1, -1).replace(/\\(.)/g, '$1')).join('') : String(v || '');
};
const TXT_KINDS = [
  [/^v=spf1/i, 'SPF'], [/^v=DMARC1/i, 'DMARC'], [/^google-site-verification=/i, 'Google verification'], [/^MS=/, 'Microsoft verification'],
  [/^facebook-domain-verification=/i, 'Meta verification'], [/^apple-domain-verification=/i, 'Apple verification'],
  [/^(?:atlassian|stripe|docusign|zoom|adobe-idp-site|openai|anthropic)[\w-]*-verification|^[\w-]+-site-verification=/i, 'Site verification'],
  [/^v=DKIM1/i, 'DKIM']
];

const Whois = {
  tab: 'whois',

  render(main) {
    const pane = h('div', { class: 'pane' });
    main.append(pane);
    const body = h('div');
    const tabs = h('div', { class: 'subtabs', role: 'tablist' });
    [['whois', 'Whois', 'userSearch'], ['dns', 'DNS', 'server']].forEach(([id, label, ic]) => {
      const b = h('button', { type: 'button', role: 'tab', class: 'subtab' + (Whois.tab === id ? ' active' : '') },
        h('span', { class: 'tab-ic', html: ICON[ic] }), label);
      b.addEventListener('click', () => {
        Whois.tab = id;
        tabs.querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x === b));
        Whois.draw(body);
      });
      tabs.append(b);
    });
    pane.append(tabs, body);
    Whois.draw(body);
  },

  draw(body) {
    body.replaceChildren();
    if (Whois.tab === 'dns') Whois.drawDns(body); else Whois.drawWhois(body);
  },

  // Fetch once per popup session; redraw if the user is still on the same sub-tab.
  load(key, type, body, tab) {
    body.append(loading(type === 'rdap:lookup' ? 'Looking up Whois / RDAP…' : 'Resolving DNS records…'));
    bg({ type, host: App.host }).then((r) => r || { ok: false, reason: 'error' })
      .catch((e) => ({ ok: false, reason: 'error', error: String(e.message || e) }))
      .then((r) => {
        if (r.error && !r.reason) r = { ok: false, reason: 'error', error: r.error };
        App[key] = r;
        if (body.isConnected && Whois.tab === tab) Whois.draw(body);
      });
  },

  lookupBar(domain, buttons) {
    return h('div', { class: 'toolbar', style: { marginBottom: '10px' } },
      h('span', { class: 'mono', style: { fontWeight: 600, fontSize: '13px' } }, domain),
      h('span', { class: 'spacer' }),
      buttons.map(([label, url]) => h('button', { class: 'btn sm', onclick: () => openTab(url) }, icon('external'), label)));
  },

  drawWhois(body) {
    const r = App.whois;
    if (!r) { Whois.load('whois', 'rdap:lookup', body, 'whois'); return; }
    const domain = r.domain || seosyncRegistrableDomain(App.host);
    const enc = encodeURIComponent(domain);
    const bar = Whois.lookupBar(domain, [['ICANN Lookup', `https://lookup.icann.org/en/lookup?name=${enc}`], ['who.is', `https://who.is/whois/${enc}`]]);
    if (!r.ok) {
      if (r.reason === 'not-domain') {
        body.append(emptyState('globe', 'Whois isn’t available here', 'This page is not on a registered domain name (for example an IP address or localhost).'));
        return;
      }
      const [title, text] = {
        'no-rdap': [`No RDAP service for .${r.tld}`, `The .${r.tld} registry doesn’t publish RDAP data, so SEO Sync can’t look this domain up directly. Use one of the lookup sites above.`],
        'not-found': ['No record found', `The registry has no record for ${domain}. It may not be registered.`]
      }[r.reason] || ['Lookup failed', r.error || 'The RDAP server did not respond. Try the refresh button in a moment.'];
      body.append(bar, emptyState('globe', title, text));
      return;
    }

    const s = rdapSummary(r.json, r.related && r.related.json);
    const row = (label, help, ...value) => h('tr', null,
      h('th', null, h('span', { class: 'wl' }, label, help ? helpTip(help) : null)),
      h('td', null, ...value));
    const days = s.expires ? Math.ceil((new Date(s.expires) - Date.now()) / 864e5) : null;
    const expPill = days == null || isNaN(days) ? null
      : days < 0 ? badge('Expired', 'bad', 'sm')
      : days <= 30 ? badge(`Expires in ${days} day${days === 1 ? '' : 's'}`, 'warn', 'sm')
      : h('span', { class: 'wsub' }, `in ${fmtNum(days)} days`);
    const dash = () => h('span', { class: 'muted' }, '—');

    const rows = [
      row('Domain', WHOIS_HELP.domain, s.name || domain, s.unicode ? h('span', { class: 'wsub' }, s.unicode) : null),
      row('Registrar', WHOIS_HELP.registrar, s.registrar || dash()),
      s.ianaId ? row('Registrar IANA ID', WHOIS_HELP.ianaId, s.ianaId) : null,
      row('Created', WHOIS_HELP.created, s.created ? fmtUtc(s.created) : dash(), s.created ? h('span', { class: 'wsub' }, domainAge(s.created) + ' old') : null),
      row('Expires', WHOIS_HELP.expires, s.expires ? fmtUtc(s.expires) : dash(), ' ', expPill),
      row('Last updated', WHOIS_HELP.updated, s.updated ? fmtUtc(s.updated) : dash()),
      row('Status', WHOIS_HELP.status, s.status.length
        ? h('span', { class: 'wstat' }, s.status.map((st) => {
          const tip = RDAP_STATUS[String(st).toLowerCase()];
          return h('span', { class: 'badge sm' + (/hold|redemption|pending delete/i.test(st) ? ' bad' : ''), 'data-tip': tip || null }, st);
        }))
        : dash()),
      row('Name servers', WHOIS_HELP.ns, s.ns.length ? h('span', { class: 'wlist mono' }, s.ns.map((n) => h('span', null, n))) : dash()),
      row('DNSSEC', WHOIS_HELP.dnssec, s.dnssec === 'signed' ? badge('Signed', 'good', 'sm') : s.dnssec === 'unsigned' ? 'Unsigned' : dash()),
      s.hasRegistrant ? row('Registrant', WHOIS_HELP.registrant, s.registrantOrg || h('span', { class: 'muted' }, 'Hidden for privacy'),
        s.registrantCountry ? h('span', { class: 'wsub' }, s.registrantCountry) : null) : null,
      s.abuseEmail || s.abusePhone ? row('Abuse contact', WHOIS_HELP.abuse, h('span', { class: 'wlist' },
        s.abuseEmail ? h('span', null, s.abuseEmail) : null, s.abusePhone ? h('span', { class: 'muted' }, s.abusePhone) : null)) : null
    ];
    body.append(bar, h('div', { class: 'card whois-card' }, h('table', { class: 'wtable' }, h('tbody', null, rows))));

    body.append(h('div', { class: 'section-title' }, 'Raw RDAP response',
      h('div', { class: 'toolbar' },
        copyBtn(() => JSON.stringify(r.json, null, 2), 'Copy JSON'),
        h('button', { class: 'btn sm', onclick: () => openTab(r.url) }, icon('external'), 'Open'))));
    body.append(h('div', { class: 'raw-json' }, jsonTree(r.json, undefined, true)));
    if (r.related) {
      body.append(h('details', { class: 'collapse', style: { marginTop: '12px' } },
        h('summary', null, 'Registrar RDAP response'),
        h('div', { class: 'raw-json', style: { marginTop: '6px' } }, jsonTree(r.related.json, undefined, true))));
    }
    let relHost = '';
    try { relHost = r.related ? new URL(r.related.url).hostname : ''; } catch { /* ignore */ }
    body.append(h('div', { class: 'mode-note', style: { margin: '10px 2px 2px' } }, icon('info'),
      `Live RDAP data from ${r.server} (registry)${relHost ? ` and ${relHost} (registrar)` : ''}.`));
  },

  drawDns(body) {
    const r = App.dns;
    if (!r) { Whois.load('dns', 'dns:lookup', body, 'dns'); return; }
    if (!r.ok) {
      body.append(r.reason === 'not-domain'
        ? emptyState('server', 'DNS isn’t available here', 'This page is not on a registered domain name (for example an IP address or localhost).')
        : emptyState('server', 'DNS lookup failed', r.error || 'Try the refresh button in a moment.'));
      return;
    }
    const enc = encodeURIComponent(r.domain);
    body.append(Whois.lookupBar(r.host, [['Google Dig', `https://toolbox.googleapps.com/apps/dig/#A/${enc}`], ['DNS Checker', `https://dnschecker.org/#A/${encodeURIComponent(r.host)}`]]));

    const sec = (label) => r.sections.find((x) => x.label === label) || { records: [] };
    const clean = (v) => String(v || '').replace(/\.$/, '').toLowerCase();
    const ns = sec('NS').records.map((x) => clean(x.data));
    const mxRecords = sec('MX').records;
    const mx = mxRecords.map((x) => clean(String(x.data).split(/\s+/).pop())).filter(Boolean); // "0 ." is a null MX: no mail
    const txts = sec('TXT').records.map((x) => txtValue(x.data));
    const spf = txts.find((t) => /^v=spf1/i.test(t));
    const dmarc = sec('DMARC').records.map((x) => txtValue(x.data)).find((t) => /^v=DMARC1/i.test(t));
    const policy = dmarc ? ((dmarc.match(/\bp=(\w+)/i) || [])[1] || '?') : '';
    const v4 = sec('A').records.length, v6 = sec('AAAA').records.length;
    const dnsHost = dnsProvider(ns, NS_PROVIDERS), mail = dnsProvider(mx, MX_PROVIDERS);

    body.append(h('div', { class: 'card mgrid' },
      metaItem({ icon: 'server', title: 'DNS hosting', value: dnsHost || (ns.length ? 'Other provider' : 'No NS records'), kind: ns.length ? '' : 'muted', sub: ns[0] || null }),
      metaItem({ icon: 'message', title: 'Email provider', value: mail || (mx.length ? 'Other provider' : mxRecords.length ? 'Accepts no email' : 'No MX records'), kind: mx.length ? '' : 'muted', sub: mx[0] || null }),
      metaItem({ icon: 'globe', title: 'IP addresses', value: `${v4} IPv4 · ${v6} IPv6`, kind: v4 + v6 ? '' : 'bad', sub: v6 ? null : 'No IPv6 (AAAA) record' }),
      metaItem({ icon: 'lock', title: 'Email authentication', value: `${spf ? 'SPF ✓' : 'No SPF'} · ${dmarc ? 'DMARC p=' + policy : 'No DMARC'}`,
        kind: spf && dmarc ? 'good' : 'warn', sub: 'Protects the domain from email spoofing' })));

    const zone = [];
    const tbody = h('tbody');
    for (const s of r.sections) {
      if (s.error) {
        tbody.append(h('tr', null, h('td', null, s.label), h('td', { class: 'muted' }, `${s.name} · lookup failed`), h('td', null, '')));
        continue;
      }
      if (!s.records.length) {
        tbody.append(h('tr', { class: 'dns-empty' }, h('td', null, s.label), h('td', { class: 'muted' }, s.status === 3 ? `${s.name} does not exist` : `No records for ${s.name}`), h('td', null, '')));
        continue;
      }
      s.records.forEach((rec) => {
        const isTxt = s.type === 'TXT';
        const value = isTxt ? txtValue(rec.data) : String(rec.data);
        zone.push(`${rec.name}\t${rec.ttl}\tIN\t${s.type}\t${rec.data}`);
        const kind = isTxt ? (TXT_KINDS.find(([re]) => re.test(value)) || [])[1] : '';
        tbody.append(h('tr', null,
          h('td', null, s.label),
          h('td', { class: 'dns-val' }, kind ? badge(kind, 'info', 'sm') : null, kind ? ' ' : null, h('span', { class: 'mono' }, value)),
          h('td', { class: 'dns-ttl' }, fmtNum(rec.ttl) + 's')));
      });
    }
    body.append(h('div', { class: 'section-title' }, 'DNS records', copyBtn(() => zone.join('\n'), 'Copy all records')));
    body.append(h('div', { class: 'card', style: { padding: 0, overflow: 'hidden' } },
      h('table', { class: 'table dns-table' },
        h('thead', null, h('tr', null, h('th', null, 'Type'), h('th', null, 'Value'), h('th', null, 'TTL'))),
        tbody)));
    body.append(h('div', { class: 'mode-note', style: { margin: '10px 2px 2px' } }, icon('info'),
      `Resolved live with ${r.resolver} over HTTPS. Web records are for ${r.host}; NS, MX, TXT, CAA and SOA are for ${r.domain}.`));
  }
};

/* =====================================================================
   Module registry & start
   ===================================================================== */
const Modules = {
  seo: SEO,
  density: Density,
  tech: Tech,
  whois: Whois,
  highlighter: { render: (main) => Highlighter.render(main) },
  assets: Assets,
  inspector: Inspector,
  settings: Settings
};

// Keep local settings in sync with changes made elsewhere (another popup, widget drag, shortcuts).
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync' || !App.settings) return;
  for (const k of Object.keys(changes)) if (k in App.settings) App.settings[k] = seosyncMerge({ [k]: changes[k].newValue })[k];
  if (changes.theme) applyTheme();
  if (changes.widget) syncWidgetBtn();
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
