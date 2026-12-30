import { EMPTY_SHOP, itemId, itemUrl, mediaUrl, originalImage, readDescription, readProduct, readReviews, shopLabels } from '../shared/extract';
import { BRIDGE } from '../shared/messages';
import { findPrices } from '../shared/money';
import type { Product, Review, Snapshot } from '../shared/types';
import { SELECTORS, selectedValue } from './selectors';

const text = (el: Element | null | undefined, max = 300) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const MAX_REVIEWS = 300;

/** Collects what is known about the open product page and reports each change. */
export class ProductReader {
  private product: Product | null = null;
  private reviews = new Map<string, Review>();
  private description: string[] = [];
  private sent = '';

  constructor(private report: (snapshot: Snapshot) => void) {
    window.addEventListener('message', (event) => {
      const data = event.data as { channel?: string; body?: unknown } | null;
      if (event.source !== window || data?.channel !== BRIDGE || !itemId(location.href)) return;
      const product = readProduct(data.body, location.href);
      // A later answer may hold only part of the data, so it never replaces a fuller one.
      if (product && (!this.product || this.product.partial || product.skus.length >= this.product.skus.length)) this.product = product;
      for (const review of readReviews(data.body)) if (this.reviews.size < MAX_REVIEWS) this.reviews.set(review.id, review);
      this.description = [...new Set([...this.description, ...readDescription(data.body)])].slice(0, 200);
      this.update();
    });
  }
  /** `final` allows the visible page to stand in for data that never came. */
  update(final = false) {
    if (!itemId(location.href)) return;
    if (!this.product && final) this.product = readFromPage();
    if (!this.product) return;
    if (!this.product.shop.name) this.product = { ...this.product, shop: { ...this.product.shop, name: text(document.querySelector(SELECTORS.shop), 80) } };
    const onPage = [...document.querySelectorAll<HTMLImageElement>(SELECTORS.description)].map((img) => originalImage(img.dataset.src ?? img.dataset.ksLazyload ?? img.src)).filter((url) => url && !/spaceball|\.gif/.test(url));
    const reviews = this.reviews.size ? [...this.reviews.values()] : readPageReviews();
    const snapshot: Snapshot = { product: this.product, reviews, description: [...new Set([...this.description, ...onPage])], selected: readSelected(this.product) };
    const key = JSON.stringify(snapshot);
    if (key === this.sent) return;
    this.sent = key;
    this.report(snapshot);
  }
}

function readSelected(product: Product): string[] {
  const fromUrl = product.skus.find((s) => s.id === new URLSearchParams(location.search).get('skuId'));
  return product.props.map((prop, i) => prop.values.find((v) => document.querySelector(selectedValue(v.id)))?.id ?? fromUrl?.values[i] ?? (prop.values.length === 1 ? prop.values[0]!.id : ''));
}

function readFromPage(): Product | null {
  const id = itemId(location.href);
  // The page may already be translated, but its <title> is not.
  const title = document.title.replace(/[-_–|\s]*(?:淘宝网|tmall\.com天猫|天猫Tmall\.com|天猫).*$/i, '').trim() || text(document.querySelector(SELECTORS.title));
  if (!id || !title) return null;
  const tmall = /(^|\.)tmall\.com$/.test(location.hostname);
  const priceText = [...document.querySelectorAll(SELECTORS.price)].map((el) => text(el, 60)).find((t) => /[¥￥]\s*\d/.test(t)) ?? '';
  const shop = document.querySelector(SELECTORS.shop);
  return {
    id, url: itemUrl(id, tmall), title: title.slice(0, 300), price: findPrices(priceText)[0] ?? null, props: [], skus: [], specs: [], videos: [], sold: '', shipping: '', shipsFrom: '', partial: true,
    images: [...new Set([...document.querySelectorAll<HTMLImageElement>(SELECTORS.gallery)].map((img) => originalImage(img.src)).filter(Boolean))].slice(0, 30),
    shop: { ...EMPTY_SHOP, name: text(shop, 80), url: mediaUrl(shop?.closest('a')?.href ?? shop?.querySelector('a')?.href), tmall, ...shopLabels(text(shop, 2000)) },
  };
}
function readPageReviews(): Review[] {
  return [...document.querySelectorAll(SELECTORS.review)].slice(0, MAX_REVIEWS).flatMap((el, i) => {
    const content = text(el.querySelector(SELECTORS.reviewText), 2000);
    const meta = text(el.querySelector(SELECTORS.reviewMeta), 200);
    const images = [...el.querySelectorAll<HTMLImageElement>(SELECTORS.reviewPhotos)].map((img) => originalImage(img.src)).filter(Boolean);
    const date = /\d{4}年\d{1,2}月\d{1,2}日|\d{4}-\d{1,2}-\d{1,2}/.exec(meta)?.[0] ?? '';
    return content || images.length ? [{ id: `${i}|${content.slice(0, 40)}`, user: text(el.querySelector(SELECTORS.reviewUser), 40), text: content, date, sku: /已购[:：]\s*(.*)$/.exec(meta)?.[1] ?? '', images, videos: [], negative: null }] : [];
  });
}
