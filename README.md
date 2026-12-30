# OmniCart

A shopping assistant for Taobao, Tmall and 1688: prices in your currency, page translation, landed cost, shop trust, reviews, comparison and an order book. The interface is in Vietnamese; pages can be translated to Vietnamese or English.

<p><img src="docs/screenshots/page.png" width="640" alt="Product page with converted prices and the OmniCart bar"></p>
<p><img src="docs/screenshots/panel-product.png" width="260" alt="Product tab of the side panel"> <img src="docs/screenshots/panel-reviews.png" width="260" alt="Reviews tab"> <img src="docs/screenshots/panel-compare.png" width="260" alt="Comparison tab"></p>

## Features

- **Prices** in one or two currencies next to the original, with automatic or manual rates. Automatically fetches missing exchange rates when enabled, and falls back to a compact inline label (with the full price on hover) on narrow cards without modifying page text nodes.
- **Page translation** with a built-in glossary for shopping terms, and a bilingual mode.
- **Search in your language**: the query is translated to Chinese before the search opens.
- **Landed cost**: item, domestic shipping, service fee and international shipping by weight.
- **Shop trust**: the three shop ratings, credit level, years open and repeat customers.
- **Reviews**: filter, translate and count recurring pros and cons.
- **Comparison and saved items** with notes, tags and price history.
- **Order book** with tracking numbers and status.
- **Images and videos**: download originals one by one or as a ZIP.

## Install

Requires Node.js 22+ and Chrome 120+.

```sh
npm install
npm run build
```

Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the `dist` folder. Reload pages that were already open.

## Privacy

Saved items, orders and settings stay in this browser. Text you ask to translate is sent to Google Translate. Exchange rates are downloaded without any user data.

| Permission | Why |
|---|---|
| Taobao, Tmall, 1688, `alicdn.com`, `tbcdn.cn` | Read product pages and media |
| `translate.googleapis.com` | Translation |
| `open.er-api.com` | Exchange rates |
| `storage`, `sidePanel`, `downloads`, `alarms` | Saved data, the panel, media files, rate updates |

Rates By [Exchange Rate API](https://www.exchangerate-api.com), for reference only.

## Limitations

- Product pages open only when you are signed in to Taobao. Reading of products, shops, reviews and media was tested on sample pages, not with a real account. Price conversion, translation and search were also tested on the live public pages.
- On 1688, prices and page translation work; product reading is not supported.
- Only reviews the page has already loaded are shown. Pros and cons are counted from keywords, without AI.
- Text inside images is not translated.
- Price history grows only when you open the product again.
- The translation endpoint is unofficial and may limit requests.

## Development

```sh
npm run dev        # rebuild on change
npm test           # unit tests
npx playwright install chromium
npm run test:e2e   # builds, then tests in Chromium
node scripts/screenshots.mjs
```

| Path | Contents |
|---|---|
| `src/shared` | Product parsing, money, glossary, reviews, storage |
| `src/injected` | Reads the product data the page loads |
| `src/content` | Prices, translation, search and the bar |
| `src/background` | Rates, translation requests, downloads |
| `src/ui` | Popup, side panel and settings (React) |

Design document (Vietnamese): [docs/DESIGN.md](docs/DESIGN.md)

## Repository

Source code: <https://github.com/trieuunv/omnicart>
