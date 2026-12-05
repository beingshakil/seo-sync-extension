# SEO Sync Privacy Policy

**Effective date:** 1 December 2026
**Developer:** Md Shakil Hossen
**Contact:** being.shakill@gmail.com

SEO Sync is a Chrome extension for inspecting the on-page SEO of the web page you are viewing. This policy explains what the extension accesses and what happens to it.

## Summary

- SEO Sync does **not** collect, store on any server, sell, or share your personal data.
- Everything the extension analyses is processed **locally in your browser**.
- The only exception is the optional **Whois** tool: when you open it, the current site's domain name is looked up on public domain-registration and DNS services (details below).
- There are no accounts, analytics, tracking, advertising, or third-party scripts.

## What the extension accesses, and why

| What | Why | Where it goes |
|---|---|---|
| The content of the page you are viewing (title, meta tags, headings, links, images, structured data, fonts) | To show the SEO audit, highlight links, list images, and inspect fonts | Stays in your browser. Shown only in the extension's own panel |
| The address (URL) of the current tab | To label the report and run the checks below | Stays in your browser |
| The current site's HTTP response headers, `robots.txt` and `sitemap.xml` | To report status codes, `X-Robots-Tag`, crawl rules and sitemap availability | Requested directly from **the website you are already viewing**, the same way your browser loads it. Your browser's normal cookies for that site may be included. Nothing is sent to us |
| Words on the page | To count keywords for **Density** | Stays in your browser |
| Scripts, page markup and response headers of the current page | To list the technologies the site uses in **Tech** | Read inside your browser. Nothing is sent to us |
| The **domain name** of the current site (for example `example.com`), never the full page address or page content | Only when you open **Whois**: to show registration details and DNS records | Sent to the official RDAP server of the domain's registry (found through IANA's public list at `data.iana.org`), to the registrar's RDAP server named in that answer, and to Google Public DNS (`dns.google`). These public services answer the lookup under their own privacy policies. Nothing is sent to us |
| Images and SVGs on the page | Only when you click **Download** or **Download All (ZIP)** | Saved to your computer's Downloads folder |

## Data stored on your device

- **Settings** such as theme, highlighter colours and widget position are saved with `chrome.storage.sync`. If you have Chrome Sync turned on, Google syncs these settings between your own browsers. They contain no browsing data.
- **Sites where you turned on "Page dark mode"** are remembered as a list of hostnames in `chrome.storage.local` on your device only.
- **IANA's list of RDAP servers** (which registry serves which domain ending) is cached in `chrome.storage.local` for up to a week. It contains no browsing data.
- **User-Agent override** for a tab is held in memory and cleared when the tab closes.
- **"Disable JavaScript for this site"** is saved as a normal Chrome site setting, which you can change at `chrome://settings/content/javascript`.

You can delete all of this by removing the extension.

## Third-party websites

The **External SEO tools** buttons (for example PageSpeed Insights, Wayback Machine, Ahrefs, Semrush) open the selected website in a new tab with the current page address pre-filled. This happens **only when you click a button**. The website you open then handles that request under its own privacy policy. SEO Sync is not affiliated with these services.

## Permissions

| Permission | Used for |
|---|---|
| Access to websites (`<all_urls>`) | Reading the page you are viewing for the audit, keyword density, technology detection, link highlighter, floating widget and font inspector; fetching that site's headers, `robots.txt` and `sitemap.xml`; and the Whois / DNS lookups described above |
| `scripting` | Adding the page script to tabs that were open before the extension was installed, and reading the page's own script variables (for example a framework's version number) for technology detection |
| `storage` | Saving your settings |
| `downloads` | Saving images, SVGs, ZIP files and CSV exports that you choose to download |
| `contentSettings` | The optional "Disable JavaScript for this site" tool |
| `declarativeNetRequestWithHostAccess` | The optional User-Agent switcher, applied only to the tab you choose |

## Children

SEO Sync is a professional web tool. It is not directed at children and does not knowingly collect any information from anyone.

## Changes

If this policy changes, the updated version will be published at this address with a new effective date.

## Contact

Questions about this policy: being.shakill@gmail.com
