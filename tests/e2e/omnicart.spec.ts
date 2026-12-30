import { type Locator, chromium, expect, test as base, type BrowserContext, type Page, type Worker } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { unzipSync } from 'fflate';
import { DESCRIPTION, DETAIL, RATES, REVIEWS } from '../sample';

const ITEM = 'https://detail.tmall.com/item.htm?id=683486837498&skuId=5001';
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const SEARCH = `<form action="//s.taobao.com/search" id="J_TSearchForm"><input id="q" name="q" class="search-suggest-combobox-imageSearch-input"><button class="btn-search tb-bg" type="submit">搜索</button></form>`;

const HOME = `<!doctype html><html lang=zh-CN><meta charset=utf8><title>淘宝</title><body>${SEARCH}
<div class="tb-pick-content-item"><a class="item-link"><div class="info-wrapper"><span id="name">酥小蝶蝴蝶酥</span></div><div class="price-wrapper" id="p1"><span class="price-unit">¥</span><span class="price-value">35.0</span><span class="month-sale">1000+人付款</span></div></a></div>
<div id="p2">¥1299</div><div id="p3"><i>¥</i><b>88</b><b>.50</b></div><div id="narrow" style="width:120px;overflow:hidden;white-space:nowrap"><b>¥199</b></div><div id="tiny" style="width:40px;overflow:hidden;white-space:nowrap"><b>¥199</b></div><a class="item-link" id="card" style="display:block;width:200px;height:52px;overflow:hidden;line-height:20px"><div style="font-size:13px">减<span>¥10</span>满199可用限时再减</div><div class="price-wrapper" style="white-space:nowrap;font-size:20px"><span class="price-unit">¥</span><span class="price-value">12.07</span></div></a><div id="row" style="display:flex;align-items:baseline;gap:6px;width:200px;overflow:hidden;white-space:nowrap"><span style="font-size:20px">¥</span><span class="price-value" style="font-size:20px">39</span><span class="sold">超1000人买过 好评如潮 回头客很多</span></div><p id="ship">包邮</p><p id="late"></p>
<div style="height:3000px"></div><p id="below">店铺推荐</p>
<script>window.searched=0;document.querySelector('form').addEventListener('submit',e=>{window.searched++});document.querySelector('#q').addEventListener('keydown',e=>{if(e.key==='Enter')window.searched++})</script></body></html>`;

const PRODUCT = `<!doctype html><html lang=zh-CN><meta charset=utf8><title>无线机械键盘 静音红轴 三模-tmall.com天猫</title><body>${SEARCH}
<h1 class="mainTitle--ocKo1xwj">无线机械键盘 静音红轴 三模</h1><div class="highlightPrice--LlVWiXXs"><span>¥</span><span>199</span></div>
<div class="valueItem--a isSelected--b" data-vid="1"><span>黑色</span></div><div class="valueItem--a" data-vid="2"><span>白色</span></div><div class="valueItem--a isSelected--b" data-vid="10"><span>官方标配</span></div>
<script>
window.__ICE_APP_CONTEXT__={loaderData:{home:{data:{res:{}}}}};
function jsonp(name,api){window[name]=function(d){window.got=(window.got||0)+1;delete window[name]};const s=document.createElement('script');s.src='https://h5api.m.tmall.com/h5/'+api+'/1.0/?type=jsonp&callback='+name;document.head.appendChild(s)}
jsonp('mtopjsonp1','mtop.taobao.pcdetail.data.get');
setTimeout(()=>{jsonp('mtopjsonp2','mtop.taobao.rate.detaillist.get');fetch('https://h5api.m.tmall.com/h5/mtop.taobao.detail.getdesc/7.0/').then(r=>r.json())},200);
document.querySelectorAll('[data-vid]').forEach(e=>e.onclick=()=>{if(e.dataset.vid==='10')return;document.querySelectorAll('[data-vid="1"],[data-vid="2"]').forEach(x=>x.classList.remove('isSelected--b'));e.classList.add('isSelected--b')});
</script></body></html>`;

const test = base.extend<{ context: BrowserContext; worker: Worker; id: string }>({
  context: async ({}, use) => {
    const dist = resolve('dist');
    const context = await chromium.launchPersistentContext('', { channel: 'chromium', viewport: { width: 1000, height: 760 }, permissions: ['clipboard-read', 'clipboard-write'], args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`] });
    await context.route(/^https:\/\/[\w.-]*(taobao|tmall|alicdn)\.com\//, (route) => {
      const url = new URL(route.request().url());
      if (url.hostname.endsWith('alicdn.com')) return route.fulfill({ contentType: 'image/png', body: PIXEL, headers: { 'access-control-allow-origin': '*' } });
      if (url.pathname.startsWith('/h5/')) {
        const data = url.pathname.includes('getdesc') ? DESCRIPTION : url.pathname.includes('rate') ? REVIEWS : DETAIL;
        const callback = url.searchParams.get('callback');
        return route.fulfill({ contentType: callback ? 'text/javascript' : 'application/json', body: callback ? ` ${callback}(${JSON.stringify(data)})` : JSON.stringify(data), headers: { 'access-control-allow-origin': '*' } });
      }
      return route.fulfill({ contentType: 'text/html', body: url.pathname === '/item.htm' ? PRODUCT : HOME });
    });
    await use(context);
    await context.close();
  },
  worker: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await expect.poll(() => worker.evaluate(async () => !!(await chrome.storage.local.get('rates')).rates), { timeout: 10_000 }).toBe(true).catch(() => undefined);
    await worker.evaluate((rates) => {
      const g = globalThis as any;
      g.asked = [];
      g.fetch = async (url: string, init: any) => {
        if (!String(url).includes('translate')) throw new Error('offline');
        const q: string = init.body.get('q');
        const to = new URL(url).searchParams.get('tl');
        g.asked.push(q);
        if (g.limited) return new Response('', { status: 429 });
        return new Response(JSON.stringify([q.split('\n').map((line, i, all) => [(to === 'zh-CN' ? '键盘' : `[${to}] ${line.length}`) + (i < all.length - 1 ? '\n' : '')])]));
      };
      return chrome.storage.local.set({ rates });
    }, RATES);
    await use(worker);
  },
  id: async ({ worker }, use) => use(worker.url().split('/')[2]!),
});
const set = (worker: Worker, settings: object) => worker.evaluate((s) => chrome.storage.local.set({ settings: s }), settings);
const read = (worker: Worker, key: string) => worker.evaluate(async (k) => (await chrome.storage.local.get(k))[k] as any, key);
const open = async (context: BrowserContext, url: string) => { const page = await context.newPage(); await page.goto(url); return page; };
/** The panel looks at the active tab, so in a test it opens in its own window. */
async function openPanel(context: BrowserContext, worker: Worker, id: string): Promise<Page> {
  const [panel] = await Promise.all([context.waitForEvent('page'), worker.evaluate((url) => chrome.windows.create({ url, type: 'popup', width: 420, height: 900 }), 'about:blank')]);
  // Answer "active tab" with the product tab, as the browser does for a real side panel.
  await panel.addInitScript(() => {
    const native = chrome.tabs.query.bind(chrome.tabs);
    (chrome.tabs as any).query = async () => (await native({})).filter((t) => t.url?.includes('item.htm')).slice(0, 1);
  });
  await panel.goto(`chrome-extension://${id}/panel.html`);
  return panel;
}

/** Opens one of our dropdowns and picks an option by its text. */
async function choose(dropdown: Locator, option: string | RegExp) {
  await dropdown.click();
  await dropdown.page().getByRole('option', { name: option }).click();
}

test('shows converted prices without changing the page text', async ({ context, worker }) => {
  const page = await open(context, 'https://www.taobao.com/');
  await expect(page.locator('#p1 .price-value')).toHaveAttribute('data-omnicart', '~123,000₫');
  await expect(page.locator('#p2')).toHaveAttribute('data-omnicart', '~4,547,000₫');
  await expect(page.locator('#p3 b').last()).toHaveAttribute('data-omnicart', '~310,000₫');
  expect(await page.locator('#p1').textContent()).toBe('¥35.01000+人付款');
  await set(worker, { second: 'USD' });
  await expect(page.locator('#p2')).toHaveAttribute('data-omnicart', '~4,547,000₫ | $179.26');
  await expect(page.locator('#narrow b')).toHaveAttribute('data-omnicart', '~696.5k₫');
  await expect(page.locator('#tiny b')).toHaveAttribute('title', '~697,000₫ | $27.46');
  await expect(page.locator('#tiny b')).toHaveAttribute('data-omnicart', '~696.5k₫');
  // Text beside a price is cut short before the converted price is hidden.
  await expect(page.locator('#row .price-value')).toHaveAttribute('data-omnicart', /^~/);
  await expect(page.locator('#row .sold')).toHaveAttribute('data-omnicart-yield', '');
  expect(await page.locator('#row .sold').textContent()).toBe('超1000人买过 好评如潮 回头客很多');
  // A discount line with no room left must not take the label of the card's price with it.
  await expect(page.locator('#card .price-value')).toHaveAttribute('data-omnicart', /^~[\d,]+₫ \| \$/);
  await expect(page.locator('#card div:first-child span')).toHaveAttribute('data-omnicart-for', /^~[\d,]+₫ \| \$/);
  await expect(page.locator('#card div:first-child span')).not.toHaveAttribute('data-omnicart', /\|/);
  await page.evaluate(() => { document.getElementById('late')!.innerHTML = '<span>¥</span><span>10</span>'; });
  await expect(page.locator('#late span').last()).toHaveAttribute('data-omnicart', '~35,000₫ | $1.38');
  await page.evaluate(() => { document.getElementById('p2')!.firstChild!.nodeValue = '缺货'; });
  await expect(page.locator('#p2')).not.toHaveAttribute('data-omnicart');
  await set(worker, { prices: false });
  await expect(page.locator('body [data-omnicart], body [data-omnicart-for], body [data-omnicart-yield], body [title]')).toHaveCount(0);
});

test('translates the page, prefers the built-in terms, and restores it', async ({ context, worker }) => {
  const page = await open(context, 'https://www.taobao.com/');
  const before = await page.locator('body').innerHTML().then((h) => h.replace(/ (data-omnicart(-for)?|title)="[^"]*"/g, ''));
  await page.getByRole('button', { name: 'Dịch trang' }).click();
  await expect(page.locator('#ship')).toHaveText('Miễn phí ship nội địa');
  await expect(page.locator('.month-sale')).toHaveText('1,000+ đã mua');
  await expect(page.locator('#name')).toHaveText('[vi] 6');
  await expect(page.locator('#below')).toHaveText('店铺推荐');
  await page.locator('#below').scrollIntoViewIfNeeded();
  await expect(page.locator('#below')).toHaveText('Shop gợi ý');
  expect(await worker.evaluate(() => (globalThis as any).asked.join())).not.toContain('包邮');
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('#ship')).toHaveText('Free domestic shipping');
  await set(worker, { lang: 'en', bilingual: true, glossary: '包邮 = freeship' });
  await expect(page.locator('#ship')).toHaveText('包邮 / freeship');
  await page.getByRole('button', { name: 'Xem bản gốc' }).click();
  await expect.poll(() => page.locator('body').innerHTML().then((h) => h.replace(/ (data-omnicart(-for)?|title)="[^"]*"/g, ''))).toBe(before);
});

test('says so when the translator refuses, and keeps the offline part', async ({ context, worker }) => {
  await worker.evaluate(() => { (globalThis as any).limited = true; });
  const page = await open(context, 'https://www.taobao.com/');
  await page.getByRole('button', { name: 'Dịch trang' }).click();
  await expect(page.locator('omnicart-bar').getByRole('status')).toContainText('giới hạn lượt dùng');
  await expect(page.locator('#ship')).toHaveText('Miễn phí ship nội địa');
  await expect(page.locator('#name')).toHaveText('酥小蝶蝴蝶酥');
});

test('translates a search before it is sent, by Enter or by button', async ({ context, worker }) => {
  const page = await open(context, 'https://www.taobao.com/');
  await page.locator('#q').fill('bàn phím cơ');
  await page.locator('#q').press('Enter');
  await page.waitForURL(/s\.taobao\.com\/search\?q=%E9%94%AE%E7%9B%98/);
  await page.locator('#q').fill('mechanical keyboard');
  await page.getByRole('button', { name: '搜索' }).click();
  await expect.poll(() => worker.evaluate(() => (globalThis as any).asked)).toEqual(['bàn phím cơ', 'mechanical keyboard']);
  await page.waitForLoadState();
  await page.locator('#q').fill('鼠标');
  await page.locator('#q').press('Enter');
  await page.waitForURL(/q=%E9%BC%A0%E6%A0%87/);
  await set(worker, { searchTranslate: false });
  await page.waitForTimeout(200);
  await page.locator('#q').fill('mouse');
  await page.locator('#q').press('Enter');
  await page.waitForURL(/q=mouse/);
});

test('panel: product, landed cost, agent copy, order book', async ({ context, worker, id }) => {
  await set(worker, { cost: { domestic: 10, feePercent: 3, perKg: 30000 } });
  const page = await open(context, ITEM);
  const panel = await openPanel(context, worker, id);
  await expect(panel.getByText('¥199', { exact: true }).first()).toBeVisible();
  expect(await page.evaluate(() => (window as any).got)).toBe(2);
  await expect(panel.getByRole('button', { name: 'Đen' })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByText('4 vương miện')).toBeVisible();
  await expect(panel.getByText('36%')).toBeVisible();
  await expect(panel.getByText('1.2 kg')).toBeVisible();
  await expect(panel.getByRole('heading', { level: 1 })).toHaveText('[vi] 14');
  await panel.getByLabel('Số lượng').fill('2');
  await panel.getByLabel('Cân nặng cả đơn').fill('1.5');
  await expect(panel.locator('output')).toHaveText(`${(((398 + 10) * 3500) * 1.03 + 45000).toLocaleString('en-US')}₫`);
  await panel.getByRole('button', { name: 'Chép cho đại lý' }).click();
  expect((await panel.evaluate(() => navigator.clipboard.readText())).replaceAll('\r', '')).toBe('无线机械键盘 静音红轴 三模\nLink: https://detail.tmall.com/item.htm?id=683486837498&skuId=5001\nPhân loại: 颜色分类: 黑色; 套餐类型: 官方标配\nSố lượng: 2\nGiá: ¥199 × 2 = ¥398 (~1,393,000₫)');
  await panel.getByRole('button', { name: 'Thêm vào sổ đơn' }).click();
  // Choosing another variant on the page is followed by the panel.
  await page.locator('[data-vid="2"]').click();
  await expect(panel.getByText('Phân loại này đã hết hàng.')).toBeVisible();

  await panel.getByRole('tab', { name: /Đơn hàng/ }).click();
  await panel.getByLabel('Mã vận đơn', { exact: true }).fill('YT8812345');
  await panel.getByLabel('Ghi chú đơn').click();
  await expect(panel.getByLabel('Trạng thái', { exact: true })).toHaveText('Shop đã gửi');
  await panel.getByRole('button', { name: 'Thêm đơn' }).click();
  await panel.getByLabel('Tên sản phẩm').fill('Chuột');
  await panel.getByLabel('Liên kết').fill('javascript:alert(1)');
  await panel.getByRole('button', { name: 'Thêm đơn' }).last().click();
  await expect(panel.getByRole('alert')).toContainText('https://');
  await panel.getByLabel('Liên kết').fill('');
  await panel.getByLabel('Đơn giá').fill('50.5');
  await panel.getByRole('button', { name: 'Thêm đơn' }).last().click();
  await expect(panel.getByText('2 đơn, tổng ¥448.5')).toBeVisible();
  const [csv] = await Promise.all([panel.waitForEvent('download'), panel.getByRole('button', { name: 'CSV' }).click()]);
  expect(readFileSync(await csv.path(), 'utf8')).toContain('YT8812345,Shop đã gửi');
});

test('reviews: summary, filters and translation', async ({ context, worker, id }) => {
  await open(context, ITEM);
  const panel = await openPanel(context, worker, id);
  await panel.getByRole('tab', { name: /Đánh giá/ }).click();
  await expect(panel.getByText('Shop phục vụ kém')).toBeVisible();
  await expect(panel.getByText('Chất lượng tốt')).toBeVisible();
  await expect(panel.locator('li', { hasText: '2026-12' })).toHaveCount(3);
  await panel.getByRole('button', { name: 'Có ảnh, video 2' }).click();
  await expect(panel.locator('li', { hasText: '2026-12' })).toHaveCount(2);
  await panel.getByRole('button', { name: 'Chê 2' }).click();
  await expect(panel.getByText('a**1')).toHaveCount(0);
  await panel.getByRole('button', { name: 'Dịch', exact: true }).first().click();
  await expect(panel.locator('p[lang=vi]').first()).toHaveText('[vi] 13');
});

test('saves, compares, and records price changes', async ({ context, worker, id }) => {
  const page = await open(context, ITEM);
  const bar = page.locator('omnicart-bar');
  await bar.getByRole('button', { name: 'Lưu' }).click();
  await expect(bar.getByRole('button', { name: 'Đã lưu' })).toBeVisible();
  await bar.getByRole('button', { name: 'So sánh' }).click();
  await expect(bar.getByRole('button', { name: 'Đang so sánh' })).toBeVisible();
  expect((await read(worker, 'saved'))[0]).toMatchObject({ skuId: '5001', kept: true, compare: true, history: [{ price: 199 }] });
  await worker.evaluate(async () => {
    const saved = (await chrome.storage.local.get('saved')).saved as any[];
    saved[0].history = [{ at: Date.now() - 5e8, price: 249 }];
    saved.push({ ...saved[0], id: '999999', title: '另一个键盘', history: [{ at: Date.now(), price: 159 }], shop: { ...saved[0].shop, description: 4.6 } });
    await chrome.storage.local.set({ saved });
  });
  await page.reload();
  await expect.poll(async () => (await read(worker, 'saved'))[0].history.map((h: any) => h.price)).toEqual([249, 199]);

  const panel = await openPanel(context, worker, id);
  await panel.getByRole('tab', { name: /So sánh/ }).click();
  const row = (name: string) => panel.getByRole('row', { name: new RegExp(`^${name}`) }).getByRole('cell');
  await expect(row('Giá').nth(1)).toContainText('Tốt nhất');
  await expect(row('Giá').nth(0)).not.toContainText('Tốt nhất');
  await expect(row('Đúng mô tả').nth(0)).toContainText('Tốt nhất');
  await expect(row('Phục vụ').nth(0)).not.toContainText('Tốt nhất');

  await panel.getByRole('tab', { name: /Đã lưu/ }).click();
  await expect(panel.getByText('Giảm 20% từ lúc lưu')).toBeVisible();
  await panel.getByLabel('Nhãn').first().fill('Setup, Bàn phím, setup ');
  await panel.getByLabel('Ghi chú').first().fill('chờ giảm giá');
  await panel.getByLabel('Tìm trong mục đã lưu').click();
  await panel.getByLabel('Nhãn', { exact: true }).nth(1).pressSequentially('set');
  await panel.getByRole('option', { name: 'Setup', exact: true }).click();
  await expect(panel.getByLabel('Nhãn', { exact: true }).nth(1)).toHaveValue('Setup, ');
  await panel.getByLabel('Tìm trong mục đã lưu').click();
  await expect.poll(async () => (await read(worker, 'saved'))[1].tags).toEqual(['Setup']);
  await panel.getByRole('button', { name: 'Bàn phím' }).click();
  await expect(panel.getByRole('listitem')).toHaveCount(1);
  expect((await read(worker, 'saved'))[0].note).toBe('chờ giảm giá');
});

test('packs pictures into a ZIP by group', async ({ context, worker, id }) => {
  await open(context, ITEM);
  const panel = await openPanel(context, worker, id);
  await expect(panel.getByText('Ảnh mô tả')).toBeVisible();
  const [zip] = await Promise.all([panel.waitForEvent('download'), panel.getByRole('button', { name: 'Tải tất cả ảnh' }).click()]);
  expect(Object.keys(unzipSync(readFileSync(await zip.path()))).sort()).toEqual(['chinh/01.png', 'chinh/02.png', 'danh-gia/01.png', 'mo-ta/01.png', 'mo-ta/02.png', 'phan-loai/01 黑色.png', 'phan-loai/02 白色.png']);
});

test('popup and options change settings and restore a backup', async ({ context, worker, id }) => {
  const popup = await open(context, `chrome-extension://${id}/popup.html`);
  await popup.getByRole('spinbutton', { name: /^Giá/ }).pressSequentially('199.5');
  await popup.getByLabel('Ship mỗi kg').pressSequentially('30000');
  await popup.getByLabel('Cân nặng').fill('2');
  await expect(popup.locator('output')).toHaveText('758,250₫');
  await popup.getByRole('button', { name: 'English' }).click();
  await choose(popup.getByLabel('Loại tiền chính'), /^USD/);
  await expect.poll(async () => { const s = await read(worker, 'settings'); return [s.lang, s.currency, s.cost.perKg]; }).toEqual(['en', 'USD', 0]);
  const options = await open(context, `chrome-extension://${id}/options.html`);
  await options.getByLabel(/Tỷ giá tự nhập/).click();
  await options.getByRole('spinbutton', { name: '1 CNY bằng USD' }).fill('0.15');
  await expect(options.getByText('1 CNY = 0.15 USD, tỷ giá tự nhập')).toBeVisible();
  options.on('dialog', (d) => void d.accept());
  await options.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(options.getByText('không phải bản sao lưu')).toBeVisible();
  await options.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'omnicart', version: 1, settings: { currency: 'EUR' }, saved: [], orders: [] })) });
  await expect(options.getByText('Đã khôi phục.')).toBeVisible();
  expect((await read(worker, 'settings')).currency).toBe('EUR');
});
