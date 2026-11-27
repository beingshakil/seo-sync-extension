# SEO Sync Privacy Policy

**Effective date:** 27 November 2026
**Developer:** Md Shakil Hossen
**Contact:** being.shakill@gmail.com

SEO Sync is a Chrome extension for inspecting the on-page SEO of the web page you are viewing. This policy explains what the extension accesses and what happens to it.

## Summary

- SEO Sync does **not** collect, store on any server, sell, or share your personal data.
- Everything the extension analyses is processed **locally in your browser**.
- There are no accounts, analytics, tracking, advertising, or third-party scripts.

## What the extension accesses, and why

| What | Why | Where it goes |
|---|---|---|
| The content of the page you are viewing (title, meta tags, headings, links, images, structured data, fonts) | To show the SEO audit, highlight links, list images, and inspect fonts | Stays in your browser. Shown only in the extension's own panel |
| The address (URL) of the current tab | To label the report and run the checks below | Stays in your browser |
| The current site's HTTP response headers, `robots.txt` and `sitemap.xml` | To report status codes, `X-Robots-Tag`, crawl rules and sitemap availability | Requested directly from **the website you are already viewing**, the same way your browser loads it. Your browser's normal cookies for that site may be included. Nothing is sent to us |
| Images and SVGs on the page | Only when you click **Download** or **Download All (ZIP)** | Saved to your computer's Downloads folder |

## Data stored on your device

- **Settings** such as theme, highlighter colours and widget position are saved with `chrome.storage.sync`. If you have Chrome Sync turned on, Google syncs these settings between your own browsers. They contain no browsing data.
- **Sites where you turned on "Page dark mode"** are remembered as a list of hostnames in `chrome.storage.local` on your device only.
- **User-Agent override** for a tab is held in memory and cleared when the tab closes.
- **"Disable JavaScript for this site"** is saved as a normal Chrome site setting, which you can change at `chrome://settings/content/javascript`.

You can delete all of this by removing the extension.

## Third-party websites

The **External SEO tools** buttons (for example PageSpeed Insights, Wayback Machine, Ahrefs, Semrush) open the selected website in a new tab with the current page address pre-filled. This happens **only when you click a button**. The website you open then handles that request under its own privacy policy. SEO Sync is not affiliated with these services.

## Permissions

| Permission | Used for |
|---|---|
| Access to websites (`<all_urls>`) | Reading the page you are viewing for the audit, link highlighter, floating widget and font inspector, and fetching that site's headers, `robots.txt` and `sitemap.xml` |
| `scripting` | Adding the page script to tabs that were open before the extension was installed |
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
