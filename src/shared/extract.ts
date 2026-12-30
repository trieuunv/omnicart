import { parsePrice } from './money';
import type { Product, Review, Shop, Sku, SkuProp, Spec } from './types';

// Everything here comes from the page, so types are checked, lengths are capped and only the site's own media hosts pass.
type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const object = (value: unknown): Json => (isObject(value) ? value : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown, max = 300): string =>
  (typeof value === 'string' || typeof value === 'number' ? String(value) : '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

const MEDIA_HOSTS = ['alicdn.com', 'tbcdn.cn', 'taobao.com', 'taobaocdn.com', 'tmall.com'];
export function mediaUrl(value: unknown): string {
  if (typeof value !== 'string' || !value) return '';
  try {
    const url = new URL(value.trim(), 'https://www.taobao.com');
    if (url.protocol === 'http:') url.protocol = 'https:';
    return url.protocol === 'https:' && MEDIA_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`)) ? url.href : '';
  } catch {
    return '';
  }
}
/** alicdn puts the resized version's name after the original's: "a.jpg_640x640q90.jpg_.webp". */
export const originalImage = (value: unknown) => mediaUrl(value).replace(/(\.(?:jpe?g|png|gif|webp))_[^/?]*(\?.*)?$/i, '$1');
const unique = (urls: string[]) => [...new Set(urls.filter(Boolean))];

/** Breadth-first search for the first object that matches, within sane limits. */
export function find(root: unknown, matches: (o: Json) => boolean, limit = 20_000): Json | null {
  const queue: unknown[] = [root];
  for (let i = 0; i < queue.length && i < limit; i++) {
    const node = queue[i];
    if (Array.isArray(node)) queue.push(...node.slice(0, 500));
    else if (isObject(node)) {
      if (matches(node)) return node;
      queue.push(...Object.values(node).filter((v) => typeof v === 'object' && v));
    }
  }
  return null;
}
const findProductData = (body: unknown) => find(body, (o) => isObject(o.item) && (isObject(o.skuBase) || isObject(o.skuCore)));
const findReviewData = (body: unknown) => find(body, (o) => Array.isArray(o.rateList) && o.rateList.length > 0);
const findDescription = (body: unknown) => find(body, (o) => isObject(o.componentData) || isObject(o.wdescContent) || typeof o.pcDescContent === 'string');
export const isInteresting = (body: unknown) => !!(findProductData(body) ?? findReviewData(body) ?? findDescription(body));

export const itemId = (href: string): string => {
  try {
    const url = new URL(href);
    return /(^|\.)(taobao|tmall)\.com$/.test(url.hostname) && /\/item\.htm/.test(url.pathname) ? /^\d{5,20}$/.exec(url.searchParams.get('id') ?? '')?.[0] ?? '' : '';
  } catch {
    return '';
  }
};
export const itemUrl = (id: string, tmall: boolean, skuId = '') =>
  `https://${tmall ? 'detail.tmall.com' : 'item.taobao.com'}/item.htm?id=${id}${/^\d+$/.test(skuId) && skuId !== '0' ? `&skuId=${skuId}` : ''}`;

export const EMPTY_SHOP: Shop = { name: '', url: '', tmall: false, description: null, service: null, shipping: null, level: null, years: null, repeatRate: null, goodRate: null };
const within = (value: number | null, min: number, max: number) => (value !== null && value >= min && value <= max ? value : null);
const match = (source: string, ...patterns: RegExp[]): number | null => {
  for (const pattern of patterns) {
    const m = pattern.exec(source);
    if (m) return Number(m[1]);
  }
  return null;
};
/** Years, repeat buyers and approval appear as labels whose place in the data changes, so they are read from the text. */
export function shopLabels(source: string): Pick<Shop, 'years' | 'repeatRate' | 'goodRate'> {
  return {
    years: within(match(source, /(\d{1,2})\s*年(?:老店|店)/, /开店\s*(\d{1,2})\s*年/), 1, 40),
    repeatRate: within(match(source, /(?:回头客?率?|复购率)[^\d%]{0,8}(\d{1,3}(?:\.\d+)?)\s*%/, /(\d{1,3}(?:\.\d+)?)\s*%\s*(?:的)?回头客/), 0, 100),
    goodRate: within(match(source, /好评率[^\d%]{0,8}(\d{1,3}(?:\.\d+)?)\s*%/, /(\d{1,3}(?:\.\d+)?)\s*%\s*好评/), 0, 100),
  };
}

function readShop(seller: Json, store: Json, tmall: boolean): Shop {
  const score = (type: string, title: RegExp) => {
    const row = [...list(seller.evaluates), ...list(store.evaluates)].map(object).find((e) => e.type === type || title.test(text(e.title)));
    return within(row ? parsePrice(text(row.score)) : null, 1, 5);
  };
  const shopUrl = mediaUrl(seller.pcShopUrl ?? seller.shopUrl ?? seller.taoShopUrl);
  return {
    name: text(seller.shopName ?? store.shopName ?? seller.sellerNick, 80),
    url: shopUrl,
    tmall,
    description: score('desc', /描述/),
    service: score('serv', /服务/),
    shipping: score('post', /物流|发货/),
    level: within(parsePrice(text(seller.creditLevel)), 1, 20),
    ...shopLabels(JSON.stringify([seller, store]).slice(0, 60_000)),
  };
}

export function readProduct(body: unknown, href: string): Product | null {
  const data = findProductData(body);
  if (!data) return null;
  const item = object(data.item);
  const id = /^\d{5,20}$/.exec(text(item.itemId))?.[0] ?? itemId(href);
  if (!id || (itemId(href) && itemId(href) !== id)) return null;
  const parts = object(data.componentsVO);
  const seller = object(data.seller);
  const tmall = /(^|\.)tmall\.com$/.test(new URL(href).hostname) || seller.sellerType === 'B';

  const base = object(data.skuBase);
  const props: SkuProp[] = list(base.props).slice(0, 8).map(object).map((p) => ({
    id: text(p.pid), name: text(p.name, 60),
    values: list(p.values).slice(0, 200).map(object).map((v) => ({ id: text(v.vid), name: text(v.name, 120), image: originalImage(v.image) })),
  })).filter((p) => p.id && p.values.length);
  const info = object(object(data.skuCore).sku2info);
  const priceOf = (entry: Json) => parsePrice(object(entry.subPrice).priceText) ?? parsePrice(object(entry.price).priceText);
  const count = (value: unknown) => (/^\d+$/.test(text(value)) ? Number(value) : null);
  const skus: Sku[] = list(base.skus).slice(0, 1000).map(object).map((s) => {
    const path = new Map(text(s.propPath, 500).split(';').map((pair) => pair.split(':') as [string, string]));
    const entry = object(info[text(s.skuId)]);
    return { id: text(s.skuId), values: props.map((p) => path.get(p.id) ?? ''), price: priceOf(entry), stock: count(entry.quantity) };
  }).filter((s) => s.id);
  const prices = skus.flatMap((s) => (s.price !== null && s.stock !== 0 ? [s.price] : []));
  const priceVO = object(parts.priceVO);
  const price = prices.length ? Math.min(...prices)
    : priceOf(object(info['0'])) ?? parsePrice(object(priceVO.extraPrice).priceText) ?? parsePrice(object(priceVO.price).priceText);

  const specs: Spec[] = [];
  for (const group of list(object(parts.extensionInfoVO).infos).map(object)) {
    if (group.type !== 'BASE_PROPS' && !/参数/.test(text(group.title))) continue;
    for (const row of list(group.items).map(object)) {
      const value = list(row.text).map((t) => text(t)).join(', ') || text(row.text);
      if (text(row.title) && value && specs.length < 60) specs.push({ name: text(row.title, 60), value });
    }
  }
  const delivery = object(parts.deliveryVO);
  return {
    id, url: itemUrl(id, tmall), title: text(item.title), price, props, skus, specs,
    images: unique(list(item.images).map(originalImage)).slice(0, 30),
    videos: unique(list(item.videos).map((v) => mediaUrl(object(v).url))).slice(0, 10),
    sold: text(item.vagueSellCount ?? item.sellCount, 40),
    shipping: text(delivery.freight, 80),
    shipsFrom: text(delivery.deliveryFromAddr, 60),
    shop: readShop(seller, object(parts.storeCardVO), tmall),
    partial: false,
  };
}

const NEGATIVE = /差评|很差|太差|质量差|退货|退款|假货|骗|失望|垃圾|后悔|不值|别买|破损|开裂|坏了|异味大/;
export const soundsNegative = (value: string) => NEGATIVE.test(value);
export function readReviews(body: unknown): Review[] {
  return list(findReviewData(body)?.rateList).slice(0, 100).map(object).flatMap((r) => {
    const appended = object(r.appendedFeed ?? r.appendedFeedback);
    const main = text(r.feedback ?? r.rateContent ?? r.content, 2000);
    const extra = text(appended.appendedFeedback ?? appended.content ?? appended.feedback, 1000);
    const picture = (p: unknown) => originalImage(typeof p === 'string' ? p : object(p).thumbnail ?? object(p).url ?? object(p).picPath);
    const images = unique([...list(r.feedPicPathList), ...list(r.feedPicList), ...list(r.pics), ...list(appended.appendFeedPicPathList), ...list(appended.feedPicPathList)].map(picture)).slice(0, 20);
    const videos = unique([r.video, ...list(r.videos), ...list(r.videoList)].map(object).map((v) => mediaUrl(v.cloudVideoUrl ?? v.videoUrl ?? v.url))).slice(0, 5);
    const content = [main, extra].filter(Boolean).join(' ');
    if (!content && !images.length && !videos.length) return [];
    const rate = text(r.rateType);
    const star = Number(text(r.userStar ?? r.star)) || null;
    const sku = isObject(r.skuMap) ? Object.entries(r.skuMap).map(([k, v]) => `${k}: ${text(v, 60)}`).join('; ') : text(r.skuValueStr ?? r.sku ?? r.auctionSku, 120);
    return [{
      id: text(r.id ?? r.rateId ?? r.feedId, 40) || `${text(r.feedbackDate ?? r.date, 30)}|${content.slice(0, 40)}`,
      user: text(r.userNick ?? r.reduceUserNick ?? r.displayUserNick, 40), text: content, date: text(r.feedbackDate ?? r.createTime ?? r.date, 30), sku: sku.slice(0, 200), images, videos,
      negative: rate === '-1' ? true : star !== null ? star <= 2 : rate === '1' ? false : null,
    }];
  });
}

/** Pictures of the long description, whatever the layout they come in. */
export function readDescription(body: unknown): string[] {
  const data = findDescription(body);
  if (!data) return [];
  const source = JSON.stringify(data).replaceAll('\\/', '/').replaceAll('\\"', '"');
  const urls = source.match(/(?:https?:)?\/\/[\w.-]+\/[^\s"'<>\\)]+?\.(?:jpe?g|png|webp)(?:_[^\s"'<>\\)]*)?/gi) ?? [];
  return unique(urls.map(originalImage)).slice(0, 200);
}

export const skuFor = (product: Product, selected: string[]): Sku | null =>
  product.skus.find((s) => s.values.length === selected.length && s.values.every((v, i) => v === selected[i])) ?? null;
export const skuName = (product: Product, selected: string[]): string =>
  product.props.flatMap((p, i) => { const value = p.values.find((v) => v.id === selected[i]); return value ? [`${p.name}: ${value.name}`] : []; }).join('; ');
