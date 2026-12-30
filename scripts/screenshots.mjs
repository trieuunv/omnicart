// Regenerates docs/screenshots from a sample product page, after a build: node scripts/screenshots.mjs
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
const out = 'docs/screenshots';
const dist = resolve('dist');
const ctx = await chromium.launchPersistentContext('', { channel: 'chromium', deviceScaleFactor: 2, colorScheme: 'light', viewport: { width: 1100, height: 700 }, args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`] });
const w = ctx.serviceWorkers()[0] ?? await ctx.waitForEvent('serviceworker');
const id = w.url().split('/')[2];
for (let i = 0; i < 20 && !(await w.evaluate(async () => (await chrome.storage.local.get('rates')).rates)); i++) await new Promise((r) => setTimeout(r, 500));
const art = (hue, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="${hue}"/><g fill="${label}">${[0, 1, 2, 3].map((r) => Array.from({ length: 9 }, (_, c) => `<rect x="${20 + c * 18}" y="${62 + r * 20}" width="15" height="16" rx="3"/>`).join('')).join('')}</g></svg>`;
await ctx.route(/alicdn\.com/, (r) => { const u = r.request().url(); r.fulfill({ contentType: 'image/svg+xml', body: /white/.test(u) ? art('#dfe3e6', '#fff') : /b\d/.test(u) ? art('#cfd9d2', '#5c7a66') : art('#d9d5cd', '#33363a') }); });
const IMG = 'https://img.alicdn.com/imgextra/i1/';
const seller = { shopName: '静音外设旗舰店', sellerType: 'B', creditLevel: '14', pcShopUrl: '//shop123.taobao.com', evaluates: [{ type: 'desc', score: '4.9' }, { type: 'serv', score: '4.7' }, { type: 'post', score: '4.5' }] };
const data = { seller, item: { itemId: '683486837498', title: '无线机械键盘 静音红轴 三模蓝牙办公游戏', vagueSellCount: '1万+', images: [`${IMG}a.jpg`, `${IMG}a2.jpg`, `${IMG}a3.jpg`], videos: [{ url: 'https://cloud.video.taobao.com/play/v.mp4' }] },
  skuBase: { props: [{ pid: '1', name: '颜色分类', values: [{ vid: '11', name: '黑色', image: `${IMG}black.jpg` }, { vid: '12', name: '白色', image: `${IMG}white.jpg` }] }, { pid: '2', name: '套餐类型', values: [{ vid: '21', name: '静音红轴' }, { vid: '22', name: '茶轴' }] }], skus: [['5001', '11', '21'], ['5002', '11', '22'], ['5003', '12', '21'], ['5004', '12', '22']].map(([skuId, a, b]) => ({ skuId, propPath: `1:${a};2:${b}` })) },
  skuCore: { sku2info: { 5001: { price: { priceText: '199' }, quantity: '120' }, 5002: { price: { priceText: '209' }, quantity: '80' }, 5003: { price: { priceText: '199' }, quantity: '9' }, 5004: { price: { priceText: '209' }, quantity: '0' } } },
  componentsVO: { deliveryVO: { freight: '快递: 包邮', deliveryFromAddr: '广东深圳' }, extensionInfoVO: { infos: [{ type: 'BASE_PROPS', items: [['品牌', '示例'], ['键数', '87键'], ['连接方式', '蓝牙、2.4G、有线'], ['毛重', '2.4斤'], ['材质', '塑料']].map(([title, t]) => ({ title, text: [t] })) }] }, storeCardVO: { labelList: ['7年老店', '回头客36%', '好评率98%'] } } };
const texts = ['质量很好，手感舒服，声音很安静', '物流很快，包装严实，和描述一样', '用了三天就坏了，客服不理人', '性价比很高，值得购买，质量不错', '有点异味，放了两天就好了', '键盘很好看，做工精细', '发货太慢了，等了一个星期', '安静，办公室用很合适，质量好'];
const rateList = texts.map((feedback, i) => ({ id: String(i), userNick: `${'abcdefgh'[i]}**${i}`, feedback, feedbackDate: `2026-12-${10 + i}`, skuValueStr: '颜色分类:黑色', rateType: i === 2 || i === 6 ? '-1' : '1', feedPicPathList: i % 3 === 0 ? [`${IMG}b${i}.jpg`, `${IMG}b${i + 1}.jpg`] : [] }));
const page = await ctx.newPage();
await ctx.route(/item\.htm/, (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang=zh-CN><meta charset=utf8><title>无线机械键盘-tmall.com天猫</title><style>body{font:14px/1.6 "Microsoft YaHei",sans-serif;margin:36px;display:grid;grid-template-columns:400px 1fr;gap:32px;color:#222}img{width:100%;border-radius:12px}h1{font-size:20px;margin:0 0 12px}.p{color:#ff5000;font-size:28px;font-weight:700}.k{color:#888;width:80px;display:inline-block}.v{display:inline-block;padding:6px 12px;margin:0 8px 8px 0;background:#f4f4f4;border-radius:8px}.isSelected{outline:1px solid #ff5000}</style><body><img src="${IMG}a.jpg"><div><h1>无线机械键盘 静音红轴 三模蓝牙办公游戏</h1><div class=p><span>¥</span><span>199</span></div><p><span class=k>优惠</span><span>满300减30</span></p><p><span class=k>运费</span><span>包邮</span> <span>48小时内发货</span></p><p><span class=k>颜色分类</span><span class="v isSelected" data-vid=11>黑色</span><span class=v data-vid=12>白色</span></p><p><span class=k>套餐类型</span><span class="v isSelected" data-vid=21>静音红轴</span><span class=v data-vid=22>茶轴</span></p><p><span class=k>毛重</span><span>2.4斤</span></p><p><span class=k>保障</span><span>7天无理由退换</span></p></div><script>window.__ICE_APP_CONTEXT__=${JSON.stringify({ loaderData: { res: data, rate: { rateList } } })}</script>` }));
await w.evaluate(() => chrome.storage.local.set({ settings: { second: 'USD', cost: { domestic: 8, feePercent: 3, perKg: 32000 } } }));
await page.goto('https://detail.tmall.com/item.htm?id=683486837498');
const bar = page.locator('omnicart-bar');
await bar.getByRole('button', { name: 'Lưu' }).click(); await bar.getByRole('button', { name: 'So sánh' }).click(); await bar.getByRole('button', { name: 'Dịch trang' }).click();
await page.waitForTimeout(3500);
await page.screenshot({ path: `${out}/page.png` });
await w.evaluate(async (images) => {
  const { saved } = await chrome.storage.local.get('saved');
  const day = 864e5, now = Date.now(), one = saved[0];
  one.history = [[40, 249], [28, 229], [15, 259], [6, 199]].map(([d, price]) => ({ at: now - d * day, price })); one.tags = ['Bàn phím']; one.note = 'Chờ thêm mã giảm giá đầu tháng.';
  const more = (n, title, price, shop, image, sold) => ({ ...one, id: String(1000000 + n), title, image, sold, sku: '', compare: true, note: '', tags: ['Bàn phím', 'Quà tặng'], history: [{ at: now - 9 * day, price: price + 6 }, { at: now - 2 * day, price }], shop: { ...one.shop, ...shop } });
  await chrome.storage.local.set({ saved: [one, more(1, '客制化机械键盘 铝合金', 389, { name: '键盘工坊', tmall: false, description: 4.8, service: 4.9, shipping: 4.8, level: 11, years: 4, repeatRate: 52 }, images[0], '3000+')],
    orders: [['无线机械键盘 静音红轴', '颜色分类: 黑色', 2, 199, 'YT8812345678901', 'warehouse'], ['显示器支架', '', 1, 128, 'SF1300245', 'shipped'], ['桌垫 90x40', '颜色: 灰色', 1, 35, '', 'ordered']].map(([title, sku, quantity, price, tracking, status], i) => ({ id: String(i), createdAt: now - i * day, title, url: '', sku, quantity, price, tracking, status, note: '' })) });
}, [`${IMG}b1.jpg`]);
const panel = await ctx.newPage(); await panel.setViewportSize({ width: 420, height: 820 });
await panel.addInitScript(() => { const q = chrome.tabs.query.bind(chrome.tabs); chrome.tabs.query = async () => (await q({})).filter((t) => t.url?.includes('item.htm')); });
await panel.goto(`chrome-extension://${id}/panel.html`);
const shot = async (p, name, full = false) => { await p.waitForTimeout(3500); await p.screenshot({ path: `${out}/${name}.png`, fullPage: full }); };
await panel.getByLabel('Cân nặng cả đơn').fill('1.2');
await panel.setViewportSize({ width: 420, height: 1500 }); await shot(panel, 'panel-product'); await panel.setViewportSize({ width: 420, height: 820 });
for (const [tab, name] of [['Đánh giá', 'panel-reviews'], ['So sánh', 'panel-compare'], ['Đã lưu', 'panel-saved'], ['Đơn hàng', 'panel-orders']]) { await panel.getByRole('tab', { name: new RegExp(tab) }).click(); await shot(panel, name); }
await panel.emulateMedia({ colorScheme: 'dark' }); await panel.getByRole('tab', { name: /So sánh/ }).click(); await shot(panel, 'panel-dark');
const pop = await ctx.newPage(); await pop.setViewportSize({ width: 372, height: 640 }); await pop.goto(`chrome-extension://${id}/popup.html`);
await pop.getByRole('spinbutton', { name: /^Giá/ }).fill('199'); await pop.getByLabel('Cân nặng').fill('1.2'); await pop.waitForTimeout(400); await pop.screenshot({ path: `${out}/popup.png`, clip: await pop.locator('main').boundingBox() });
const o = await ctx.newPage(); await o.setViewportSize({ width: 1000, height: 760 }); await o.goto(`chrome-extension://${id}/options.html`); await shot(o, 'options', true);
await ctx.close();
