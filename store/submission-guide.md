# Chrome Web Store submission guide

Copy-paste answers for the Chrome Web Store Developer Dashboard. This folder (`store/`) is not part of the extension and must not go in the upload ZIP.

---

## 1. Package

Run this in PowerShell from the `SEO SYNC` folder. It builds a ZIP containing only the extension files:

```powershell
tar -a -c -f seo-sync-1.1.0.zip manifest.json background.js content.js content.css popup.html popup.css popup.js shared.js icons lib
```

Upload `seo-sync-1.1.0.zip`. It is git-ignored. For each new version, raise `"version"` in `manifest.json` (e.g. `1.1.1`) and rename the ZIP to match.

---

## 2. Store listing tab

**Name:** SEO Sync: SEO Checker & Link Highlighter (taken from the manifest, 40 characters)

**Summary** (from the manifest, 126 of 132 characters):
> On-page SEO checker: meta tags, headings, schema, dofollow/nofollow link highlighter, font inspector and image/SVG downloader.

**Category:** Developer Tools

**Description** (edit freely):

> SEO Sync is an on-page SEO checker and nofollow link highlighter. Open it on any page to see what search engines see.
>
> DETAILED SEO AUDIT
> • Title and meta description with length and pixel-width checks
> • Canonical, robots meta, X-Robots-Tag, indexability
> • Heading outline (H1–H6) with skipped-level warnings
> • Internal / external / nofollow / sponsored / UGC links, with CSV export
> • Image alt-text audit
> • Structured data viewer (JSON-LD, Microdata, RDFa)
> • Open Graph and Twitter Card preview
> • HTTP status, response headers, robots.txt rules and sitemap check, hreflang
>
> KEYWORD DENSITY
> See the most used words and 2–5 word phrases on the page, with count, density and whether each one appears in the title, meta description and H1. Leave out header and footer text with one switch, and export to CSV.
>
> TECHNOLOGIES
> Find the CMS, frameworks, analytics, hosting, CDN, web server and other tools a site uses, with version numbers where the page exposes them.
>
> WHOIS & DNS
> Registrar, creation and expiry dates, domain age, status codes and name servers from official RDAP registry data, plus live A, AAAA, MX, NS, TXT, CAA and DMARC records.
>
> LINK HIGHLIGHTER
> Outline every dofollow and nofollow link on the page in your own colours. Hover a link to see its rel attributes.
>
> ASSET DOWNLOADER
> List every image, CSS background and inline SVG on the page. Download one, or all as a ZIP.
>
> FONT INSPECTOR
> Click or select any text to see the font actually rendered, size, weight, line-height, colour and WCAG contrast.
>
> UTILITIES
> View the page as Googlebot (User-Agent switcher), disable JavaScript per site to see the raw HTML, and open the page in PageSpeed Insights, Rich Results Test and other tools with one click.
>
> PRIVATE BY DESIGN
> All analysis runs locally in your browser. No accounts, no analytics, no tracking, and no data sent to us. The Whois tab looks up only the site's domain name on public registry and DNS services, and only when you open it.
>
> Keyboard shortcuts: Alt+Shift+S open · Alt+Shift+H highlighter · Alt+Shift+W widget · Alt+Shift+F font inspector.

**Images** (ready in `store/images/`, all 24-bit PNG with no transparency, as the store requires):

The store allows up to 5 screenshots (1280×800). Upload them in this order:
1. `1-seo-audit.png`
2. `2-link-highlighter.png`
3. `4-structured-data.png`
4. `5-font-inspector.png`
5. `6-asset-downloader.png`

`3-links-report.png` is a spare. Swap it in for any of the above if you prefer.

- **Small promo tile (440×280):** `promo-tile-440x280.png`
- **Store icon (128×128):** `store-icon-128.png` (96×96 artwork with 16px transparent padding, per Google's icon guideline)

**Links:**
- **Official URL:** `https://www.mdshakilhossen.info/` (after verifying the site in Google Search Console with the same Google account as the developer account)
- **Homepage URL:** `https://github.com/beingshakil/seo-sync-extension` (switch to a page on your site, e.g. `/seo-sync`, if you make one)
- **Support URL:** `https://www.mdshakilhossen.info/contact`

All screenshots show the real extension running on a demo blog at `example.com` (a domain reserved for examples), with original illustrations and no third-party logos.

---

## 3. Privacy practices tab

### Single purpose description

> SEO Sync is an on-page SEO and webpage inspection tool. It analyses the page the user is viewing (meta tags, headings, keyword density, links, structured data, images, fonts, technologies, HTTP headers, robots rules and the site's Whois / DNS records) and shows the results in a panel, with visual aids such as dofollow/nofollow link highlighting and helpers for testing how the page is served (User-Agent switcher, per-site JavaScript toggle).

### Permission justifications

**scripting**
> Used to inject the extension's content script into tabs that were already open before the extension was installed or updated, so the SEO audit works without the user reloading the page. The Technologies tool also uses it to run a bundled, read-only function in the page that reads framework version variables (for example `window.next.version`); it changes nothing on the page.

**storage**
> Stores the user's preferences (theme, highlighter colours and mode, floating widget position, font inspector options) and the list of sites where the user turned on page dark mode. No browsing data is stored.

**downloads**
> Saves images, SVG files, ZIP archives and CSV reports that the user explicitly chooses to download from the Assets and SEO panels.

**contentSettings**
> Powers the optional "Disable JavaScript for this site" tool, which lets SEO users see the page as it renders without JavaScript. It only changes the JavaScript setting for the site the user selects, and only when the user turns the toggle on or off.

**declarativeNetRequestWithHostAccess**
> Powers the optional User-Agent switcher. When the user picks a user agent (for example Googlebot) it adds a session rule that changes the User-Agent request header for that single tab only. The rule is removed when the user resets it or closes the tab. No other headers are modified and no requests are blocked.

**Host permission (`<all_urls>`)**
> The extension is an SEO inspector meant to work on any website the user visits. Host access is needed to (1) run the content script that reads the current page's meta tags, headings, links, images and structured data, and draws the optional dofollow/nofollow link highlights and floating widget on any page; (2) request the current site's HTTP headers, robots.txt and sitemap.xml to report indexability and detect its server and hosting; and (3) for the optional Whois tab, look up the site's domain name on the registry's public RDAP server (found through IANA's list at data.iana.org) and on Google Public DNS. Page content is processed locally; only the domain name is sent, only for the Whois tab, and nothing is sent to the developer.

### Remote code

> **No, I am not using remote code.** All JavaScript is included in the package.

### Data usage

Leave **all data categories unticked**. SEO Sync reads page content only to display it locally and never sends it to the developer, which is what the store means by "collect".

> **Since v1.1.0:** the Whois tab sends the current site's domain name (not the URL or page content) straight from the user's browser to public RDAP and DNS services, and only when the user opens that tab. This is a lookup the user asks for, nothing reaches the developer, and the privacy policy discloses it. If a reviewer treats it as "Web history", tick that category; the policy already covers it.

Tick all three certifications:
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:**
> https://github.com/beingshakil/seo-sync-extension/blob/main/store/privacy-policy.md

---

## 4. Hosting the privacy policy

Done: the policy is public in the GitHub repo (link above). It updates whenever you push a change to `store/privacy-policy.md` on `main`. Keep the repo public, or the link stops working and the store can unpublish the extension.

---

## 5. Before you press Submit

- [x] Placeholders in `store/privacy-policy.md` filled in, and the policy hosted publicly
- [ ] ZIP built with the command above, from the latest code
- [ ] Loaded the ZIP's contents once with **Load unpacked** and clicked through each panel
- [x] Screenshots and promo tile made (`store/images/`), no third-party logos
- [ ] Developer account registered (one-time US$5 fee) and contact email verified
- [ ] Expect an in-depth review: `<all_urls>`, `contentSettings` and header modification usually add a few days
