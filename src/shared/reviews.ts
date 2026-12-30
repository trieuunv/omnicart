import type { Lang, Review } from './types';

/** Each theme lists what buyers write when they are happy or unhappy with it. "不" and "没有" are part of the patterns, not handled apart. */
const THEMES: { vi: [string, string]; en: [string, string]; good: RegExp; bad: RegExp }[] = [
  { vi: ['Chất lượng tốt', 'Chất lượng kém'], en: ['Good quality', 'Poor quality'], good: /质量(?:很|非常|挺|真的?|特别|超级?)?(?:好|不错|棒|赞)|做工(?:很|非常|挺)?(?:好|精细|精致|不错)|质感(?:很|非常)?(?:好|不错|棒)|结实|耐用|无瑕疵|没有瑕疵/, bad: /质量(?:很|太|非常|有点|真的?|特别)?(?:差|一般|不好|不行|堪忧)|做工(?:很|太|有点)?(?:差|粗糙|一般)|(?<!没有|无|没)瑕疵|劣质|开线|掉漆|起球|不耐用|不结实/ },
  { vi: ['Đúng kích cỡ', 'Kích cỡ lệch'], en: ['True to size', 'Sizing is off'], good: /尺[码寸](?:很|非常|刚|正)?(?:合适|标准|准|刚好|正好)|大小(?:很|正|刚)?(?:合适|刚好|正好)|(?<!不)合身/, bad: /偏[大小]|(?:太|有点|买)(?:大|小)了|尺[码寸](?:不准|不对|不合适|不标准)|不合身|码数不准/ },
  { vi: ['Đúng như mô tả', 'Khác ảnh hoặc mô tả'], en: ['As described', 'Differs from the listing'], good: /(?:和|跟|与)(?:图片|描述|详情)(?:完全)?(?:一样|一致|相符)|(?<!不)(?:描述相符|没有色差|无色差|是正品)/, bad: /(?:和|跟|与)(?:图片|描述|详情)(?:完全|有点)?(?:不一样|不符|不一致)|(?<!没有|无|没)色差|货不对板|与描述不符|发错|假货|不是正品/ },
  { vi: ['Không có mùi lạ', 'Có mùi khó chịu'], en: ['No odd smell', 'Unpleasant smell'], good: /(?:没有?|无)(?:任何|什么)?(?:异味|味道|气味)/, bad: /(?<!没有|没|无|任何|什么)(?:异味|臭味|刺鼻)|味道(?:很|太|有点|非常)(?:大|重|难闻)|难闻|很臭/ },
  { vi: ['Giao hàng nhanh', 'Giao hàng chậm'], en: ['Fast delivery', 'Slow delivery'], good: /(?:物流|发货|快递|送货|到货)(?:速度)?(?:很|非常|超级?|挺|真的?|特别)?(?:快|迅速|给力)/, bad: /(?:物流|发货|快递|送货|到货)(?:速度)?(?:很|太|非常|有点|真的?|特别)?(?:慢|不给力)|迟迟不发货|一直不发货/ },
  { vi: ['Đóng gói kỹ', 'Đóng gói sơ sài, hư hỏng'], en: ['Packed well', 'Poor packing or damage'], good: /包装(?:很|非常|挺|也很)?(?:好|严实|精美|完好|仔细|不错|结实)|完好无损/, bad: /包装(?:很|太|非常|有点)?(?:差|简陋|破|烂|随意|简单)|(?<!没有|无|没)破损|压坏|碎了|(?:收到|到手)就?(?:是)?坏/ },
  { vi: ['Shop phục vụ tốt', 'Shop phục vụ kém'], en: ['Helpful seller', 'Unhelpful seller'], good: /(?:客服|卖家|服务|老板|店家)(?:态度)?(?:很|非常|挺|也很|超级?)?(?:好|热情|耐心|不错|周到|贴心)/, bad: /(?:客服|卖家|服务|老板|店家)(?:态度)?(?:很|太|非常)?(?:差|不好|恶劣|敷衍|不理人|不回复|不回)|售后(?:很|太)?(?:差|没人)|不给退/ },
  { vi: ['Đáng tiền', 'Không đáng tiền'], en: ['Good value', 'Not worth the price'], good: /性价比(?:很|非常|超|挺|真的?)?高|物美价廉|(?<!不)(?:物超所值|划算|值得(?:购买|入手|推荐)|便宜好用)/, bad: /不值(?:得|这个价)?|性价比(?:很|太)?低|(?:太|有点)贵|不划算|买贵了|智商税/ },
  { vi: ['Dễ chịu, thoải mái', 'Khó chịu khi dùng'], en: ['Comfortable', 'Uncomfortable'], good: /(?:很|非常|挺|超级?|真的)?(?<!不)舒服|(?<!不)舒适|柔软|亲肤|透气(?:性)?(?:很)?好|很透气/, bad: /不舒服|不舒适|硌|扎人|闷热|不透气|太硬/ },
  { vi: ['Đẹp', 'Không đẹp'], en: ['Looks good', 'Looks bad'], good: /(?<!不)(?:好看|漂亮|颜值(?:很|超|非常)?高|美观|时尚)/, bad: /不好看|难看|很丑|太丑|不美观/ },
  { vi: ['Dùng tốt', 'Lỗi hoặc khó dùng'], en: ['Works well', 'Faulty or hard to use'], good: /(?<!不)(?:好用|实用|使用方便|操作简单)|安静|静音|续航(?:很|非常)?(?:好|长|给力)/, bad: /不好用|不实用|用不了|没法用|不能用|噪音(?:很|太)?大|(?:续航|电池)(?:很|太)?(?:差|短|不行)|(?:几|两|一|三)天就坏|用了.{0,8}坏了|故障/ },
];

export interface Theme { label: string; count: number; sample: string }
export interface Summary { pros: Theme[]; cons: Theme[]; read: number }

/** Counts how many reviews mention each theme. Nothing is sent anywhere. */
export function summarize(reviews: Review[], lang: Lang): Summary {
  const pros: Theme[] = [];
  const cons: Theme[] = [];
  const written = reviews.filter((r) => r.text);
  for (const theme of THEMES) {
    for (const [pattern, into, label] of [[theme.good, pros, theme[lang][0]], [theme.bad, cons, theme[lang][1]]] as const) {
      const hits = written.filter((r) => pattern.test(r.text));
      if (!hits.length) continue;
      // The clause that matched says more than the whole review.
      const sample = hits.flatMap((r) => r.text.split(/[，。！？；,.!?;\s~]+/)).filter((c) => pattern.test(c)).sort((a, b) => b.length - a.length)[0] ?? '';
      into.push({ label, count: hits.length, sample: sample.slice(0, 60) });
    }
  }
  const byCount = (a: Theme, b: Theme) => b.count - a.count;
  return { pros: pros.sort(byCount).slice(0, 6), cons: cons.sort(byCount).slice(0, 6), read: written.length };
}

const LEVELS = [{ vi: 'tim', en: 'heart' }, { vi: 'kim cương', en: 'diamond' }, { vi: 'vương miện', en: 'crown' }, { vi: 'vương miện vàng', en: 'gold crown' }];
export function shopLevel(level: number | null, lang: Lang): { count: number; tier: number; label: string } | null {
  if (!level || level < 1 || level > 20) return null;
  const tier = Math.floor((level - 1) / 5);
  const count = ((level - 1) % 5) + 1;
  return { count, tier, label: `${count} ${LEVELS[tier]![lang]}` };
}
