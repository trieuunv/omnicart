# Taobao Web Shopping & Research Extension — Feature Specification

## 1. Overview
A comprehensive **Manifest V3** browser extension designed to streamline product research, price comparison, translation, and order tracking on **Taobao Web** (with compatibility for **Tmall** and future extensibility to **1688**). Built with **TypeScript** (and optionally React + Vite + Tailwind CSS for the Popup, Options page, and Side Panel UI).

---

## 2. Feature Matrix by Module

| Module | Detailed Features | Practical Benefit | Tier |
| :--- | :--- | :--- | :--- |
| **1. Multi-Currency & Cost Calculator** | • **Multi-Currency Conversion:** Automatically converts base **CNY (¥)** prices into target currencies such as **VND (₫), USD ($), JPY (¥), EUR (€), KRW (₩), GBP (£)**, etc.<br>• **Multi-Display Mode:** Displays 1 or 2 target currencies inline alongside the original price (e.g., `¥199` $\rightarrow$ `~700,000₫ \| $27.50`)<br>• **Dual Exchange Rate Management:** Supports both **Live API** rates (auto-cached daily to reduce requests) and **Custom Manual Rates** (for accurate proxy/shipping agency rates)<br>• **Landed Cost Estimator:** Automatically adds domestic shipping + estimated international freight (by weight or % service fee) in the selected target currency | Know the exact real-world cost instantly without manual calculation | Tier 1 (Basic) |
| **2. Bi-Directional Translation & Search** | • **Flexible Target Language (`VI` / `EN`):** Quick toggle in the popup/toolbar to switch translation output between **Vietnamese (`VI`)** and **English (`EN`)** (with optional bilingual view for technical specs)<br>• **ZH $\rightarrow$ VI / EN Page Translation:** Translates product titles, SKU variants, technical specifications, size charts, and customer reviews (per comment or entire thread)<br>• **Reverse Search Translation (`VI` / `EN` $\rightarrow$ `ZH`):** Type Vietnamese or English directly into the Taobao search bar; automatically translates into accurate e-commerce Simplified Chinese keywords before submitting<br>• **Offline E-Commerce Glossary:** Built-in local dictionary for instant, API-free translation of common Taobao terms (e.g., `包邮`, `现货`, `预售`) and automatic unit conversion (`斤` $\rightarrow$ `0.5 kg`) | Find the right products accurately and avoid ordering wrong sizes or variants | Tier 2 (Intermediate) |
| **3. Shop Trust & Review Research** | • **Shop Trust Summary Card:** Visually highlights the 3 core ratings (description, service, shipping), years in operation, crown/diamond level, and repeat-buyer rate<br>• **Real Review Quick Filter:** One-click filters for reviews with actual photos/videos or negative feedback to quickly inspect quality issues<br>• **Review Pros & Cons Summary:** Aggregates key takeaways from dozens/hundreds of Chinese reviews into concise Vietnamese or English bullet points | Avoid low-quality products and unreliable sellers | Tier 2 – 3 |
| **4. Product Comparison & Wishlist** | • **Comparison Board (Side Panel):** Pin multiple similar products from different shops to compare converted prices, shop ratings, sales volume, and shipping side-by-side<br>• **Custom Bookmarking & Tags:** Save items locally with personal notes and custom categories (e.g., *Setup Gear*, *Apparel*, *Accessories*) separate from Taobao's native favorites<br>• **Local Price Tracker:** Records the price at the time of saving to track real price drops or increases over time | Choose the best value shop before placing an order | Tier 2 – 3 |
| **5. Media Downloader & Order Tracking** | • **Clean Media Downloader:** One-click download of product description images, individual SKU variant photos, and customer review videos<br>• **Quick Copy for Agents:** Copies formatted order details (link, selected SKU, quantity, converted price) for easy sharing with forwarding/proxy agents<br>• **Order & Tracking Notebook:** Locally stores purchased items, purchase prices, and domestic Chinese tracking numbers for reconciliation at intermediate warehouses | Simplify saving references, sending order lists, and tracking packages | Tier 3 (Advanced) |

---

## 3. Recommended Tech Stack & Architecture
* **Standard:** Chrome Extension Manifest V3 (compatible with Chrome, Brave, Edge)
* **Language:** TypeScript
* **UI Framework:** React + Vite + Tailwind CSS (for Popup, Options page, and Side Panel)
* **Storage:** `chrome.storage.local` (for exchange rate caches, custom rates, glossary, saved comparison items, tags, and order tracking logs)
* **Key Browser APIs:**
  * `content_scripts`: Price parsing and inline currency injection, DOM translation buttons, search bar interception, shop rating extraction, and media URL detection on `taobao.com` / `tmall.com`.
  * `background` (Service Worker): Fetching & caching daily exchange rates, translation API calls, download orchestration (`chrome.downloads`), and message passing.
  * `sidePanel`: Hosting the interactive Product Comparison Board, Wishlist, and Order Tracking Notebook.

---

## 4. Phased Implementation Roadmap

### Phase 1 — Core Pricing & Glossary (Tier 1 / MVP)
1. Set up the Manifest V3 + TypeScript + Vite project structure.
2. Build the **Multi-Currency Converter** (`CNY` $\rightarrow$ `VND`, `USD`, `JPY`, etc.) with inline display, live rate caching, and manual rate overrides.
3. Add the **Offline E-Commerce Glossary** and automatic unit conversion (`斤` $\rightarrow$ `kg`).
4. Implement the **Landed Cost Estimator** calculator in the popup/options.

### Phase 2 — Smart Translation & Search (Tier 2)
1. Integrate a translation service/API supporting `ZH` $\leftrightarrow$ `VI` / `EN` with a quick language toggle.
2. Build **Reverse Search Translation** on the Taobao search bar.
3. Add inline translation buttons for **product titles, SKU options, size charts, and customer reviews**.
4. Implement the **Shop Trust Summary Card** and **Real Review Quick Filters**.

### Phase 3 — Side Panel, Media & Tracking (Tier 3)
1. Build the **Side Panel UI** for the **Product Comparison Board**, **Custom Bookmarks/Tags**, and **Local Price Tracker**.
2. Add **Clean Media Downloading** (description images, SKU photos, review videos).
3. Implement **Quick Copy for Agents** and the **Order & Tracking Notebook** with optional CSV/JSON export.