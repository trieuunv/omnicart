import { useEffect, useState } from 'react';
import { Languages, PanelRight, Settings as SettingsIcon } from 'lucide-react';
import type { PageStatus, ToPage } from '../../shared/messages';
import { patchSettings, type Settings } from '../../shared/settings';
import { Switch } from '../components/controls';
import { CurrencySelect, LandedCost, NumberField, Price, RateNote } from '../components/Money';
import { activeTab, useStored } from '../hooks';
import { mount } from '../mount';

function usePage() {
  const [status, setStatus] = useState<PageStatus | null>(null);
  const send = async (message: ToPage) => {
    const tab = await activeTab();
    setStatus(tab?.id === undefined ? null : ((await chrome.tabs.sendMessage(tab.id, message).catch(() => null)) as PageStatus | null));
  };
  useEffect(() => void send({ type: 'page:status' }), []);
  return { status, send };
}

function Popup() {
  const stored = useStored();
  const { status, send } = usePage();
  const [calc, setCalc] = useState({ price: 0, quantity: 1, weightKg: 0 });
  if (!stored) return null;
  const { settings, rates } = stored;
  const set = (patch: Partial<Settings>) => void patchSettings(patch);
  return (
    <main className="w-[372px] bg-surface">
      <header className="flex items-center gap-1 border-b border-line py-2 pr-2 pl-4">
        <h1 className="flex-1 text-base font-semibold">OmniCart</h1>
        <button className="icon-btn" title="Mở bảng bên" aria-label="Mở bảng bên" onClick={() => void chrome.windows.getCurrent().then((w) => chrome.sidePanel.open({ windowId: w.id! })).then(() => window.close())}><PanelRight size={16} /></button>
        <button className="icon-btn" title="Cài đặt" aria-label="Cài đặt" onClick={() => void chrome.runtime.openOptionsPage()}><SettingsIcon size={16} /></button>
      </header>

      <section className="space-y-3 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <div role="group" aria-label="Ngôn ngữ dịch" className="flex rounded-md border border-line p-0.5">
            {(['vi', 'en'] as const).map((lang) => (
              <button key={lang} aria-pressed={settings.lang === lang} onClick={() => set({ lang })} className="rounded px-2.5 py-1 font-medium text-muted aria-pressed:bg-raise aria-pressed:text-ink">{lang === 'vi' ? 'Tiếng Việt' : 'English'}</button>
            ))}
          </div>
          <button className="btn flex-1" disabled={!status} onClick={() => void send({ type: 'page:translate', on: !status?.translated })}><Languages size={15} />{status?.translated ? 'Xem bản gốc' : 'Dịch trang'}</button>
        </div>
        {!status && <p className="text-xs text-muted">Mở một trang Taobao hoặc Tmall để dịch. Trang đã mở từ trước khi cài thì tải lại.</p>}
        <div className="-my-1"><Switch label="Hiện giá quy đổi" checked={settings.prices} onChange={(prices) => set({ prices })} /></div>
        <div className="flex gap-3">
          <CurrencySelect label="Loại tiền chính" value={settings.currency} onChange={(currency) => set({ currency, second: settings.second === currency ? '' : settings.second, cost: { ...settings.cost, perKg: 0 } })} />
          <CurrencySelect label="Loại tiền thứ hai" value={settings.second} none="Không hiện" onChange={(second) => set({ second: second === settings.currency ? '' : second })} />
        </div>
        <p className="text-xs text-muted"><RateNote settings={settings} rates={rates} /></p>
      </section>

      <section className="px-4 py-3">
        <h2 className="font-semibold">Tính chi phí về tay</h2>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <NumberField label="Giá" unit="CNY" value={calc.price} onChange={(price) => setCalc({ ...calc, price })} />
          <NumberField label="Số lượng" min={1} step={1} value={calc.quantity} onChange={(quantity) => setCalc({ ...calc, quantity })} />
          <NumberField label="Cân nặng" unit="kg" value={calc.weightKg} onChange={(weightKg) => setCalc({ ...calc, weightKg })} />
          <NumberField label="Ship nội địa" unit="CNY" value={settings.cost.domestic} onChange={(domestic) => set({ cost: { ...settings.cost, domestic } })} />
          <NumberField label="Phí dịch vụ" unit="%" value={settings.cost.feePercent} onChange={(feePercent) => set({ cost: { ...settings.cost, feePercent } })} />
          <NumberField label="Ship mỗi kg" unit={settings.currency} value={settings.cost.perKg} onChange={(perKg) => set({ cost: { ...settings.cost, perKg } })} />
        </div>
        <div className="mt-3 border-t border-line pt-3">
          {calc.price > 0 ? <><LandedCost {...calc} cost={settings.cost} settings={settings} rates={rates} /><p className="mt-2 text-xs text-muted">Giá trên trang: <Price cny={calc.price} settings={settings} rates={rates} /></p></> : <p className="text-muted">Nhập giá để xem tổng tiền.</p>}
        </div>
      </section>
    </main>
  );
}
mount(<Popup />);
