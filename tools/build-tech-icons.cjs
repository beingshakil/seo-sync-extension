/* Rebuilds lib/tech-icons.js from Simple Icons. Not part of the extension package.
   Run from the repo root:  npm i --no-save simple-icons && node tools/build-tech-icons.cjs */
const path = require('path');
const root = path.join(__dirname, '..');
const techPath = path.join(root, 'lib/tech.js');
const outPath = path.join(root, 'lib/tech-icons.js');
globalThis.self = globalThis;
require(techPath);
const rules = globalThis.SEOSYNC_TECH.RULES;
const si = require('simple-icons');
const all = Object.values(si).filter(x => x && x.path);
const bySlug = new Map(all.map(i => [i.slug, i]));
const norm = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const byTitle = new Map(all.map(i => [norm(i.title), i]));
// Sub-products that use their parent brand's own logo.
const ALIAS = {
  'HubSpot CMS': 'hubspot', 'HubSpot Meetings': 'hubspot', SvelteKit: 'svelte', 'ASP.NET': 'dotnet', Kestrel: 'dotnet',
  AngularJS: 'angular', SolidJS: 'solid', 'Hotwire Turbo': 'hotwire', 'jQuery UI': 'jquery', 'jQuery Migrate': 'jquery',
  'Bunny Fonts': 'bunnydotnet', 'Bunny CDN': 'bunnydotnet', 'Vercel Analytics': 'vercel', 'Vercel Speed Insights': 'vercel',
  Plausible: 'plausibleanalytics', 'Meta Pixel': 'meta', 'TikTok Pixel': 'tiktok', 'X Pixel': 'x', 'Twitter Cards': 'x',
  'Pinterest Tag': 'pinterest', 'Cloudflare Web Analytics': 'cloudflare', 'Cloudflare Zaraz': 'cloudflare',
  'Cloudflare Turnstile': 'cloudflare', 'Cloudflare Rocket Loader': 'cloudflare', 'Google Publisher Tag': 'google',
  'Google Programmable Search': 'google', 'Google Hosted Libraries': 'google', 'Kit (ConvertKit)': 'kit',
  'WhatsApp Business Chat': 'whatsapp', DocSearch: 'algolia', 'Datadog RUM': 'datadog', 'Yoast SEO': 'yoast',
  'Apache HTTP Server': 'apache', Envoy: 'envoyproxy'
};
const out = {}, odd = [], lic = [], credits = [];
for (const r of rules) {
  const i = ALIAS[r.name] ? bySlug.get(ALIAS[r.name]) : byTitle.get(norm(r.name));
  if (!i) continue;
  if (!ALIAS[r.name] && i.title !== r.name) odd.push(`${r.name} -> ${i.title}`);
  const L = i.license && i.license.type;
  if (L && (/NC/.test(L) || L === 'custom')) { lic.push('SKIP ' + r.name + ' ' + L); continue; }
  if (L && L !== 'CC0-1.0') credits.push(`${i.title} (${L})`);
  out[r.name] = [i.hex, i.path];
}
if (outPath) {
  const v = JSON.parse(require('fs').readFileSync(path.join(path.dirname(require.resolve('simple-icons')), 'package.json'), 'utf8')).version;
  const body = Object.entries(out).map(([k, [hex, p]]) => `  ${JSON.stringify(k)}: ['${hex}', '${p}']`).join(',\n');
  require('fs').writeFileSync(outPath,
`/* SEO Sync — technology logos for the Technologies module (popup only).
   Single-colour 24x24 SVG paths and brand colours from Simple Icons v${v} (https://simpleicons.org), CC0-1.0.
   Icons under their own licence: ${[...new Set(credits)].join(', ')}.
   Logos are trademarks of their owners and are shown only to identify a detected technology.
   Bundled so the popup never loads images from the web. Regenerate with tools/build-tech-icons.cjs when rules are added to lib/tech.js. */
globalThis.SEOSYNC_TECH_ICONS = {
${body}
};
`);
}
console.log('icons', Object.keys(out).length, 'of', rules.length);
console.log('TITLE DIFFS:\n' + odd.join('\n'));
console.log('LICENSED:\n' + lic.join('\n'));
