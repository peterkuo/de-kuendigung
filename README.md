# Germany Cancellation Letter (DIN 5008)

Calculate German statutory notice deadlines (**BGB**, **TKG**, **VVG**) and output a print-ready **DIN 5008 Form B** formal cancellation letter aligned for German window envelopes (*Fensterbriefumschlag* DIN Lang / C6/5).

Live app: [https://peterkuo.github.io/de-kuendigung/](https://peterkuo.github.io/de-kuendigung/)
Public directory: [TaiOne Web Apps](https://peterkuo.github.io/webApps/)

> **Region-specific tool (DE):** Built for German statutory law and DIN 5008 envelopes. UI supports German (`de`) and English (`en`, fallback). Local calculation only — not legal advice.

## Features

- **Statutory deadline calculator (`calc.js`):**
  - **Apartment / Residential Lease (§ 573c Abs. 1 BGB):** Computes the 3rd working day (*3. Werktag*, counting Saturdays per BGH VIII ZR 206/04 and excluding Sundays and German nationwide public holidays) and the effective end-of-overnext-month termination date.
  - **Gym / Consumer Subscriptions (§ 309 Nr. 9 BGB):** 1-month or 3-month notice with optional initial-term end date.
  - **Telecom / Mobile / Internet (§ 56 Abs. 3 TKG):** 1-month notice with optional minimum-term end date.
  - **Insurance (§ 11 VVG):** 3-month standard or 1-month (e.g. German car insurance Nov 30 cutoff) annual cycle calculation.
- **DIN 5008 Form B print-ready A4 sheet:**
  - Exact `45 mm` window-envelope address box (`85 mm × 45 mm`) with sender return line and optional *Einschreiben Einwurf* zone.
  - Fold marks (`105 mm`, `210 mm`) and hole-punch mark (`148.5 mm`) on the left margin.
  - One-click **Print / Save PDF**, **Copy letter text**, and **Share deadline** (shares non-personal deadline summary only).
- **100% local & offline:** Zero server uploads, zero runtime CDNs, `localStorage` draft persistence with Undo on reset, and downloadable single-file `offline.html` (`Ctrl+S` / `⌘S`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/de-kuendigung/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S` or **? → Download offline HTML** to save a fixed offline single-file HTML copy.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs de-kuendigung
node ../webapp-kit/tools/stability-smoke.mjs de-kuendigung
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
