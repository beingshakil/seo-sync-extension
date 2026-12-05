# SEO Sync: SEO Checker & Link Highlighter

Manifest V3 Chrome extension. Plain HTML, CSS and JavaScript, so there is no build step.

## Install (Load unpacked)

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top-right switch).
3. Click **Load unpacked** and select this folder (`SEO SYNC`, the one containing `manifest.json`).
4. Pin **SEO Sync** from the puzzle-piece menu in the toolbar.
5. **Reload the tabs that were already open.** The extension also injects itself automatically the first time you open the popup on a tab.

After editing any file, click the **↻ reload** icon on the SEO Sync card in `chrome://extensions`, then reload the page you're testing.

## How to test each feature

| Feature | How to test |
|---|---|
| **Detailed SEO** | Open any article, click the toolbar icon, then go through Overview → Headings → Links → Images → Schema → Social → Advanced. |
| **Keyword Density** | **Density** in the left rail → switch between 1–5 word tabs, search, toggle *Exclude header & footer*. T / D / H1 chips show whether a phrase is in the title, meta description or H1. |
| **Technologies** | **Tech** in the left rail. Try a WordPress site, a Shopify store and a Next.js site; hover an item to see what it was detected from. |
| **Whois & DNS** | **Whois** in the left rail → *Whois* (RDAP registry data + raw JSON) and *DNS* (A, AAAA, CNAME, NS, MX, TXT, DMARC, CAA, SOA). Try a `.com`, a `.co.uk` and a ccTLD without RDAP (e.g. `.de`) to see the fallback links. |
| **Exclude Header & Footer** | SEO → Links → toggle it on. Counts and lists update instantly to show only body links. |
| **Link Highlighter** | **Links** in the left rail → choose *All / Dofollow / Nofollow*, then change colours, style and thickness. Open another tab: highlights follow you until you pick *Off*. Click a list item to scroll to and flash the link on the page. **Quick toggle:** *Highlight Links* in the floating widget menu (or `Alt+Shift+H`) turns highlighting on or off in one click, using the last mode you picked (All, Dofollow only or Nofollow only). |
| **Asset Downloader** | **Assets** in the left rail → click a card to download that file in its original format, or use **Download All (ZIP)**. Use the checkbox on a card to select several. |
| **Font Inspector** | **Inspect** in the left rail (or the floating widget menu, or `Alt+Shift+F`) → turn it on. On the page, **select any text** or **click any element** to see a card with the font actually rendered (not just the declared stack), size (px/rem/pt), weight, line-height, letter-spacing, colour, background, WCAG contrast, element and box size. **Copy CSS** copies the styles. While it's on, link clicks are paused. Press **Esc** to close the card, then Esc again to exit. The Inspect tab also lists every font used on the page and the H1–H6 / p / a typography scale. |
| **Floating widget** | **Settings → Enable Floating Side Widget**. A 48px button appears on every page. Drag it up or down, or across to the other side. Click it, pick a tool, and the full panel opens on the page. |
| **Utilities** | SEO → Advanced → User-Agent switcher (e.g. Googlebot), Disable JavaScript per site, page Dark Mode. |

Keyboard shortcuts: `Alt+Shift+S` opens the popup, `Alt+Shift+H` toggles the highlighter, `Alt+Shift+W` toggles the widget, `Alt+Shift+F` toggles the font inspector. Change them at `chrome://extensions/shortcuts`.

## File structure

```
manifest.json      MV3 manifest (permissions, content script, commands)
shared.js          Default settings + helpers shared by every context
background.js      Service worker: header inspection (X-Robots-Tag, status), robots.txt rules,
                   sitemap check, downloads, UA switcher (declarativeNetRequest), JS toggle (contentSettings),
                   technology detection, Whois (RDAP) and DNS (DNS-over-HTTPS) lookups
content.js         Page scraping, keyword density, assets, highlighter, Shadow-DOM floating widget, MutationObserver
content.css        Highlight outlines (outline/box-shadow only, no layout shift), flash + dark mode
popup.html/css/js  The UI; also loaded inside the floating panel as an iframe (?embedded=1)
lib/zip.js         Small dependency-free ZIP writer used by "Download All"
lib/tech.js        Technology fingerprints, the read-only page probe and the matcher
lib/tech-icons.js  Bundled technology logos (Simple Icons, CC0) for the Technologies panel
icons/             Toolbar icons
store/             Chrome Web Store privacy policy + submission guide (not packaged)
```

To build the upload ZIP, see `store/submission-guide.md`.

## Notes & limits

- Chrome blocks every extension on `chrome://` pages, the Chrome Web Store and the built-in PDF viewer. The popup shows a notice there.
- **ZIP:** a built-in writer replaces JSZip. Images are already compressed, so storing them uncompressed in the archive gives near-identical sizes with no third-party code. Assets that can't be fetched (hotlink protection, login-only files) are listed in `_failed-downloads.txt` inside the ZIP.
- **User-Agent switcher:** changes the HTTP `User-Agent` header for that tab only, which is what servers see. It does not change `navigator.userAgent` inside page JavaScript. The setting clears when the tab closes.
- **Disable JavaScript:** applies to the whole site (hostname) until you switch it back on.
- **Mobile-Friendly Test:** Google retired the standalone tool in Dec 2023. The button opens the PageSpeed Insights mobile audit instead.
- **Whois:** uses RDAP, the official successor to Whois, through IANA's list of registry servers. Some country-code registries (for example `.de`) don't offer RDAP; the tab then links to ICANN Lookup and who.is. DNS is resolved with Google Public DNS over HTTPS. Only the domain name is sent, and only when the Whois tab is opened.
- **Technologies:** detected from the page's script URLs, JavaScript globals, markup, meta tags, cookies and response headers. Tools that leave no trace in the page (databases, back-end languages behind a proxy) can't be seen. Logos come from [Simple Icons](https://simpleicons.org) (CC0) and are bundled in `lib/tech-icons.js`, so the popup never loads images from the web. The few icons under their own licence (MIT, Apache-2.0, CC-BY) are credited in that file; icons with non-commercial or custom licences are left out and show initials instead. Logos are trademarks of their owners and are shown only to identify a detected technology.
- **Keyword density:** counts visible body text. Stop words are never counted as keywords, and phrases of 2–5 words must appear at least twice.
- **Pixel widths:** estimated with the fonts Google uses in search results (title 20px Arial ≈ 580px limit, description 14px Arial ≈ 920px).
