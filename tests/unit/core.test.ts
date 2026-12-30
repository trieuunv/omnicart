import { describe, expect, it } from 'vitest';
import { isInteresting, itemId, itemUrl, mediaUrl, originalImage, readDescription, readProduct, readReviews, shopLabels, skuFor, skuName } from '../../src/shared/extract';
import { convertJin, isLatinQuery, parseGlossary, translateOffline } from '../../src/shared/glossary';
import { continuesPrice, compactLabel, convertLabel, findPrices, formatMoney, landedCost, parseRates, rateOf } from '../../src/shared/money';
import { shopLevel, summarize } from '../../src/shared/reviews';
import { DEFAULTS } from '../../src/shared/settings';
import { addSaved, agentText, dropFlag, ordersCsv, parseBackup, recordPrice, toSaved } from '../../src/shared/store';
import { packLines, unpackLines } from '../../src/shared/translate';
import type { Review } from '../../src/shared/types';
import { DESCRIPTION, DETAIL, RATES, REVIEWS } from '../sample';

const HREF = 'https://detail.tmall.com/item.htm?id=683486837498&skuId=5001';
const product = readProduct(DETAIL, HREF)!;
const none = new Map<string, string>();

describe('money', () => {
  it('finds prices in one run of text', () => {
    expect(findPrices('¥199')).toEqual([199]);
    expect(findPrices('￥1,299.50 起')).toEqual([1299.5]);
    expect(findPrices('¥12.5-30')).toEqual([12.5, 30]);
    expect(findPrices('¥1.2万')).toEqual([12000]);
    expect(findPrices('券后 ¥88 原价 ¥120')).toEqual([88, 120]);
    expect(findPrices('约 199 元')).toEqual([199]);
    expect(findPrices('100元店大促销')).toEqual([]);
    expect(findPrices('1000+人付款')).toEqual([]);
  });
  it('joins split prices without swallowing the buyer count', () => {
    expect(continuesPrice('¥', '35.0')).toBe(true);
    expect(continuesPrice('¥35.0', '1000+人付款')).toBe(false);
    expect(continuesPrice('¥35.0', '1000')).toBe(false);
    expect(continuesPrice('¥35', '1000')).toBe(false);
    expect(continuesPrice('¥35', '.90')).toBe(true);
    expect(continuesPrice('¥35.', '90')).toBe(true);
  });
  it('converts to one or two currencies, with manual rates first', () => {
    const settings = { ...DEFAULTS, second: 'USD' };
    expect(convertLabel(199, settings, RATES)).toBe('~697,000₫ | $27.46');
    expect(convertLabel(199, { ...settings, rateMode: 'custom', customRates: { VND: 3700 } }, RATES)).toBe('~736,000₫ | $27.46');
    expect(convertLabel(199, { ...settings, second: 'VND' }, RATES)).toBe('~697,000₫');
    expect(convertLabel(199, settings, null)).toBe('');
    expect([compactLabel(13999, settings, RATES), compactLabel(199, settings, RATES), compactLabel(1, settings, RATES), compactLabel(199, { ...settings, currency: 'USD' }, RATES)]).toEqual(['~49tr₫', '~696.5k₫', '~3,500₫', '~$27.46']);
    expect(rateOf('VND', { rateMode: 'live', customRates: { VND: 9 } }, RATES)).toBe(3500);
    expect(formatMoney(1.5, 'VND')).toBe('2₫');
  });
  it('reads the rate table and rejects anything else', () => {
    expect(parseRates({ result: 'success', rates: { CNY: 7, VND: 26000, USD: 1 }, time_last_update_unix: 1, time_next_update_unix: 2 })).toMatchObject({ rates: { USD: 1 / 7 }, updated: 1000, next: 2000 });
    expect(parseRates({ result: 'success', rates: { VND: 26000 } })).toBeNull();
    expect(parseRates(null)).toBeNull();
  });
  it('adds up the landed cost', () => {
    const cost = landedCost({ price: 100, quantity: 2, weightKg: 1.5, rate: 3500, domestic: 10, feePercent: 3, perKg: 30000 });
    expect(cost).toEqual({ goods: 700000, domestic: 35000, fee: 22050, freight: 45000, total: 802050, each: 401025 });
    expect(landedCost({ price: NaN, quantity: 0, weightKg: -1, rate: 3500, domestic: 0, feePercent: 0, perKg: 0 }).total).toBe(0);
  });
});

describe('glossary', () => {
  it('translates known terms, patterns and combinations', () => {
    expect(translateOffline('包邮', 'vi', none)).toBe('Miễn phí ship nội địa');
    expect(translateOffline(' 现货 ', 'en', none)).toBe('In stock');
    expect(translateOffline('1万+人付款', 'vi', none)).toBe('10,000+ đã mua');
    expect(translateOffline('超1000人买过', 'vi', none)).toBe('1,000+ đã mua');
    expect(translateOffline('100+人收货', 'en', none)).toBe('100+ received');
    expect(translateOffline('48小时内发货', 'en', none)).toBe('Ships within 48 h');
    expect(translateOffline('8.5折', 'vi', none)).toBe('Giảm 15%');
    expect(translateOffline('找同款', 'vi', none)).toBe('Tìm tương tự');
    expect(translateOffline('颜色分类：黑色', 'vi', none)).toBe('Phân loại màu: đen');
    expect(translateOffline('黑色/白色', 'en', none)).toBe('Black/white');
    expect(translateOffline('无线机械键盘', 'vi', none)).toBeNull();
    expect(translateOffline('hello', 'vi', none)).toBeNull();
  });
  it('turns 斤 into kilograms, and leaves 公斤 whole', () => {
    expect(convertJin('80-90斤')).toBe('40–45 kg');
    expect(convertJin('净重1斤')).toBe('净重0.5 kg');
    expect(convertJin('2公斤')).toBe('2 kg');
    expect(translateOffline('毛重：2.4斤', 'vi', none)).toBe('Trọng lượng cả bì: 1.2 kg');
  });
  it('puts the user terms first', () => {
    const own = parseGlossary('包邮 = freeship\n# note\n磁轴＝switch từ');
    expect([...own.keys()]).toEqual(['包邮', '磁轴']);
    expect(translateOffline('包邮', 'vi', own)).toBe('freeship');
  });
  it('knows which searches to translate', () => {
    expect(['bàn phím cơ', 'mouse', '键盘 rgb', '12345', ''].map(isLatinQuery)).toEqual([true, true, false, false, false]);
  });
});

describe('page data', () => {
  it('reads the product', () => {
    expect(product).toMatchObject({ id: '683486837498', title: '无线机械键盘 静音红轴 三模', price: 199, sold: '1万+', shipping: '快递: 包邮', partial: false, url: 'https://detail.tmall.com/item.htm?id=683486837498' });
    expect(product.images).toEqual(['https://img.alicdn.com/imgextra/i1/a.jpg', 'https://img.alicdn.com/imgextra/i1/b.png']);
    expect(product.specs).toEqual([{ name: '品牌', value: '示例' }, { name: '毛重', value: '2.4斤' }]);
    expect(product.shop).toMatchObject({ tmall: true, description: 4.9, service: 4.7, shipping: 4.5, level: 14, years: 7, repeatRate: 36, goodRate: 98 });
    expect(skuFor(product, ['2', '10'])).toMatchObject({ id: '5002', price: 229, stock: 0 });
    expect(skuFor(product, ['1', ''])).toBeNull();
    expect(skuName(product, ['1', '10'])).toBe('颜色分类: 黑色; 套餐类型: 官方标配');
  });
  it('ignores data about another product and survives odd shapes', () => {
    expect(readProduct(DETAIL, 'https://detail.tmall.com/item.htm?id=11111111')).toBeNull();
    expect(readProduct({ item: { itemId: '683486837498' }, skuBase: { props: 'x', skus: [null, 3] } }, HREF)).toMatchObject({ props: [], skus: [], price: null });
    for (const odd of [null, 1, 'x', [], {}]) expect(isInteresting(odd)).toBe(false);
  });
  it('reads reviews and description pictures', () => {
    const reviews = readReviews(REVIEWS);
    expect(reviews.map((r) => r.negative)).toEqual([false, true, null]);
    expect(reviews[0]!.images).toEqual(['https://img.alicdn.com/bao/uploaded/r1.jpg']);
    expect(reviews[2]!.videos).toHaveLength(1);
    expect(readDescription(DESCRIPTION)).toEqual(['https://img.alicdn.com/imgextra/i3/d1.jpg', 'https://img.alicdn.com/imgextra/i3/d2.jpg']);
  });
  it('accepts media only from the site, and links only to products', () => {
    expect(mediaUrl('https://evil.test/a.jpg')).toBe('');
    expect(mediaUrl('javascript:alert(1)')).toBe('');
    expect(mediaUrl('https://alicdn.com.evil.test/a.jpg')).toBe('');
    expect(originalImage('//gw.alicdn.com/i4/O1_!!0-item_pic.jpg_Q75.jpg_.webp')).toBe('https://gw.alicdn.com/i4/O1_!!0-item_pic.jpg');
    expect(itemId('https://item.taobao.com/item.htm?id=123456')).toBe('123456');
    expect(itemId('https://evil.test/item.htm?id=123456')).toBe('');
    expect(itemUrl('123456', false, '0')).toBe('https://item.taobao.com/item.htm?id=123456');
  });
  it('reads shop labels in either order', () => {
    expect(shopLabels('95%好评 12年老店 复购率 20.5%')).toEqual({ years: 12, repeatRate: 20.5, goodRate: 95 });
    expect(shopLabels('99年店')).toMatchObject({ years: null });
  });
});

describe('reviews', () => {
  const review = (text: string): Review => ({ id: text, user: '', text, date: '', sku: '', images: [], videos: [], negative: null });
  it('sums up pros and cons, minding negations', () => {
    const s = summarize(readReviews(REVIEWS), 'vi');
    expect(s.read).toBe(3);
    expect(s.pros.map((t) => t.label)).toEqual(expect.arrayContaining(['Chất lượng tốt', 'Không có mùi lạ', 'Giao hàng nhanh']));
    expect(s.cons.map((t) => t.label)).toEqual(expect.arrayContaining(['Shop phục vụ kém', 'Có mùi khó chịu', 'Đóng gói sơ sài, hư hỏng', 'Lỗi hoặc khó dùng']));
    expect(s.cons.find((t) => t.label === 'Có mùi khó chịu')).toMatchObject({ count: 1, sample: '有异味' });
  });
  it.each([['没有破损，没有任何异味，无色差', []], ['不舒服，不好看', ['Khó chịu khi dùng', 'Không đẹp']], ['质量不好', ['Chất lượng kém']], ['不值得购买', ['Không đáng tiền']]])('%s', (text, cons) => {
    const s = summarize([review(text)], 'vi');
    expect(s.cons.map((t) => t.label).sort()).toEqual([...cons].sort());
    if (cons.length) expect(s.pros).toEqual([]);
  });
  it('names shop levels', () => {
    expect([1, 5, 6, 14, 20].map((l) => shopLevel(l, 'vi')?.label)).toEqual(['1 tim', '5 tim', '1 kim cương', '4 vương miện', '5 vương miện vàng']);
    expect(shopLevel(0, 'vi')).toBeNull();
  });
});

describe('store', () => {
  const kept = toSaved(product, ['1', '10'], 1000, 'kept');
  it('keeps one entry per product with two independent flags', () => {
    let list = addSaved([], kept);
    list = [{ ...list[0]!, note: 'mine' }];
    list = addSaved(list, toSaved(product, ['2', '10'], 2000, 'compare'));
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ note: 'mine', kept: true, compare: true, skuId: '5001' });
    expect(dropFlag(list, product.id, 'compare')).toHaveLength(1);
    expect(dropFlag(dropFlag(list, product.id, 'compare'), product.id, 'kept')).toEqual([]);
  });
  it('records a price only when it changes, for the saved variant', () => {
    const list = [kept];
    expect(recordPrice(list, product, 2000)).toBe(list);
    const cheaper = { ...product, skus: product.skus.map((s) => (s.id === '5001' ? { ...s, price: 150 } : s)) };
    expect(recordPrice(list, cheaper, 3000)[0]!.history).toEqual([{ at: 1000, price: 199 }, { at: 3000, price: 150 }]);
    expect(recordPrice(list, { ...cheaper, partial: true }, 3000)).toBe(list);
  });
  const order = { id: 'x', createdAt: 0, title: '=HYPERLINK("x")', url: kept.url, sku: 'a, b', quantity: 2, price: 199, tracking: 'YT1', status: 'shipped' as const, note: '' };
  it('writes text for agents and a safe CSV', () => {
    expect(agentText({ ...order, title: '键盘' }, DEFAULTS, RATES)).toBe(`键盘\nLink: ${kept.url}\nPhân loại: a, b\nSố lượng: 2\nGiá: ¥199 × 2 = ¥398 (~1,393,000₫)`);
    const row = ordersCsv([order]).split('\r\n')[1]!;
    expect(row).toContain(`"'=HYPERLINK(""x"")"`);
    expect(row).toContain('"a, b",2,199,398,YT1,Shop đã gửi');
  });
  it('checks backups', () => {
    expect(() => parseBackup('{}')).toThrow('OmniCart');
    expect(() => parseBackup('x')).toThrow('OmniCart');
    const good = parseBackup(JSON.stringify({ app: 'omnicart', version: 1, settings: {}, saved: [kept, { ...kept, url: 'javascript:1' }], orders: [order, { ...order, status: 'no' }] }));
    expect([good.saved.length, good.orders.length]).toEqual([1, 1]);
  });
});

it('packs and unpacks translation lines', () => {
  expect(packLines(['a'.repeat(1000), 'b'.repeat(1000), 'c']).map((g) => g.length)).toEqual([1, 2]);
  expect(unpackLines('một\nhai', 2)).toEqual(['một', 'hai']);
  expect(unpackLines('một', 2)).toBeNull();
});
