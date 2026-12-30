import { useState } from 'react';
import { askWorker, errorText } from '../../shared/messages';
import { parseGlossary, TERM_COUNT } from '../../shared/glossary';
import { CURRENCIES } from '../../shared/money';
import { DEFAULTS, patchSettings, type Settings } from '../../shared/settings';
import { parseBackup, type Backup } from '../../shared/store';
import { Page, saveFile, Section, Switch } from '../components/controls';
import { CurrencySelect, NumberField, RateNote } from '../components/Money';
import { Select } from '../components/Select';
import { useStored } from '../hooks';
import { mount } from '../mount';

const SECTIONS = { currency: 'Tiền và tỷ giá', cost: 'Chi phí mặc định', translate: 'Dịch', glossary: 'Từ điển của tôi', data: 'Dữ liệu' };

function Options() {
  const stored = useStored();
  const [refresh, setRefresh] = useState('');
  const [message, setMessage] = useState<{ text: string; bad?: boolean }>({ text: '' });
  const [draft, setDraft] = useState<string | null>(null);
  if (!stored) return null;
  const { settings, rates } = stored;
  const set = (patch: Partial<Settings>) => void patchSettings(patch);
  const restore = async (file: File) => {
    try {
      const backup = parseBackup(await file.text());
      if (!confirm(`Thay toàn bộ dữ liệu hiện tại bằng ${backup.saved.length} sản phẩm và ${backup.orders.length} đơn hàng trong tệp?`)) return;
      await chrome.storage.local.set({ settings: { ...DEFAULTS, ...backup.settings }, saved: backup.saved, orders: backup.orders });
      setMessage({ text: 'Đã khôi phục.' });
    } catch (error) {
      setMessage({ text: errorText(error), bad: true });
    }
  };
  return (
    <Page name="OmniCart" sections={SECTIONS}>
      <Section id="currency" title={SECTIONS.currency} note="Giá quy đổi hiện ngay sau giá gốc trên trang.">
        <div className="max-w-lg"><Switch label="Hiện giá quy đổi trên trang" checked={settings.prices} onChange={(prices) => set({ prices })} /></div>
        <div className="mt-2 flex max-w-lg gap-3">
          <CurrencySelect label="Loại tiền chính" value={settings.currency} onChange={(currency) => set({ currency, second: settings.second === currency ? '' : settings.second, cost: { ...settings.cost, perKg: 0 } })} />
          <CurrencySelect label="Loại tiền thứ hai" value={settings.second} none="Không hiện" onChange={(second) => set({ second: second === settings.currency ? '' : second })} />
        </div>
        <fieldset className="mt-5">
          <legend className="font-medium">Nguồn tỷ giá</legend>
          {([['live', 'Tỷ giá thị trường', 'Tự cập nhật mỗi ngày.'], ['custom', 'Tỷ giá tự nhập', 'Dùng tỷ giá của bên mua hộ. Loại tiền để trống vẫn theo tỷ giá thị trường.']] as const).map(([mode, label, detail]) => (
            <label key={mode} className="mt-2 flex cursor-pointer items-start gap-2.5"><input type="radio" name="mode" className="mt-0.5 size-4 accent-accent" checked={settings.rateMode === mode} onChange={() => set({ rateMode: mode })} /><span><span className="block font-medium">{label}</span><span className="block text-xs text-muted">{detail}</span></span></label>
          ))}
        </fieldset>
        {settings.rateMode === 'custom' && (
          <div className="mt-4 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-3">
            {[...new Set([settings.currency, settings.second, 'VND', 'USD', 'JPY', 'EUR', 'KRW', 'GBP'])].filter((c) => c in CURRENCIES).map((code) => (
              <NumberField key={code} label="1 CNY bằng" unit={code} value={settings.customRates[code] ?? 0} onChange={(value) => set({ customRates: { ...settings.customRates, [code]: value } })} />
            ))}
          </div>
        )}
        <p className="mt-4 flex flex-wrap items-center gap-3 text-muted">
          <RateNote settings={settings} rates={rates} />
          <button className="btn" onClick={() => { setRefresh('Đang tải…'); void askWorker<boolean>({ type: 'rates:refresh' }).then((ok) => setRefresh(ok ? 'Đã cập nhật.' : 'Không tải được. Kiểm tra mạng rồi thử lại.'), (e: unknown) => setRefresh(errorText(e))); }}>Cập nhật tỷ giá</button>
          <span role="status">{refresh}</span>
        </p>
        <p className="mt-2 text-xs text-muted">Nguồn: <a className="text-accent underline" href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates By Exchange Rate API</a></p>
      </Section>

      <Section id="cost" title={SECTIONS.cost} note="Dùng khi tính chi phí về tay. Phí dịch vụ tính trên tiền hàng cộng ship nội địa.">
        <div className="grid max-w-lg grid-cols-3 gap-3">
          <NumberField label="Ship nội địa mỗi đơn" unit="CNY" value={settings.cost.domestic} onChange={(domestic) => set({ cost: { ...settings.cost, domestic } })} />
          <NumberField label="Phí dịch vụ" unit="%" value={settings.cost.feePercent} onChange={(feePercent) => set({ cost: { ...settings.cost, feePercent } })} />
          <NumberField label="Ship quốc tế mỗi kg" unit={settings.currency} value={settings.cost.perKg} onChange={(perKg) => set({ cost: { ...settings.cost, perKg } })} />
        </div>
      </Section>

      <Section id="translate" title={SECTIONS.translate} note="Thuật ngữ mua bán quen thuộc được dịch ngay trên máy. Phần còn lại, gồm cả từ khóa tìm kiếm, được gửi tới Google Dịch.">
        <label className="flex max-w-lg items-center justify-between gap-3 py-2"><span className="font-medium">Dịch sang</span>
          <Select value={settings.lang} onChange={(lang) => set({ lang })} options={[['vi', 'Tiếng Việt'], ['en', 'English']]} /></label>
        <div className="max-w-lg">
          <Switch label="Tự dịch khi mở trang" detail="Tắt thì bấm “Dịch trang” khi cần." checked={settings.autoTranslate} onChange={(autoTranslate) => set({ autoTranslate })} />
          <Switch label="Hiện song ngữ" detail="Giữ chữ Trung bên cạnh bản dịch ở các dòng ngắn như phân loại và thông số." checked={settings.bilingual} onChange={(bilingual) => set({ bilingual })} />
          <Switch label="Dịch từ khóa tìm kiếm sang tiếng Trung" detail="Gõ tiếng Việt hoặc tiếng Anh vào ô tìm của Taobao rồi bấm Enter." checked={settings.searchTranslate} onChange={(searchTranslate) => set({ searchTranslate })} />
          <Switch label="Hiện thanh OmniCart trên trang" detail="Thanh nhỏ ở góc dưới bên trái." checked={settings.bar} onChange={(bar) => set({ bar })} />
        </div>
      </Section>

      <Section id="glossary" title={SECTIONS.glossary} note={`Thêm cách dịch riêng, mỗi dòng một từ. Từ của bạn được ưu tiên hơn ${TERM_COUNT} thuật ngữ có sẵn.`}>
        <textarea className="field h-40 w-full max-w-lg" lang="zh" aria-label="Từ điển của tôi" placeholder={'磁轴 = switch từ\n客制化 = tùy biến'} value={draft ?? settings.glossary} onChange={(e) => setDraft(e.target.value)} />
        <div className="mt-2 flex items-center gap-3"><button className="btn btn-primary" disabled={draft === null || draft === settings.glossary} onClick={() => { set({ glossary: draft! }); }}>Lưu từ điển</button><span className="text-muted">{parseGlossary(draft ?? settings.glossary).size} từ</span></div>
      </Section>

      <Section id="data" title={SECTIONS.data} note="Sản phẩm đã lưu, đơn hàng và cài đặt chỉ nằm trong trình duyệt này. Gỡ tiện ích sẽ xóa chúng.">
        <p>{stored.saved.length} sản phẩm, {stored.orders.length} đơn hàng.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className="btn" onClick={() => { const backup: Backup = { app: 'omnicart', version: 1, settings, saved: stored.saved, orders: stored.orders }; saveFile(JSON.stringify(backup, null, 2), `omnicart-${new Date().toISOString().slice(0, 10)}.json`, 'application/json'); }}>Sao lưu ra tệp</button>
          <label className="btn cursor-pointer focus-within:outline-2 focus-within:outline-accent">Khôi phục từ tệp<input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) void restore(file); e.target.value = ''; }} /></label>
          <span role="status" className={message.bad ? 'text-bad' : 'text-muted'}>{message.text}</span>
        </div>
      </Section>
    </Page>
  );
}
mount(<Options />);
