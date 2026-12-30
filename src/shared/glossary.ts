import type { Lang } from './types';

export const hasChinese = (text: string) => /[\u3400-\u9fff]/.test(text);
/** Only text written in Latin letters is translated before a search. */
export const isLatinQuery = (text: string) => !hasChinese(text) && /\p{Script=Latin}/u.test(text);

/** Built-in terms: Chinese | Vietnamese | English. */
const TERMS = `
包邮|miễn phí ship nội địa|free domestic shipping
免运费|miễn phí ship nội địa|free domestic shipping
快递|chuyển phát|courier
快递包邮|chuyển phát miễn phí|free courier
运费|phí ship|shipping fee
现货|có sẵn|in stock
有货|còn hàng|in stock
无货|hết hàng|out of stock
缺货|hết hàng|out of stock
已售罄|đã bán hết|sold out
库存|tồn kho|stock
预售|đặt trước|pre-order
定金|tiền cọc (không hoàn)|deposit (non-refundable)
订金|tiền đặt trước|down payment
尾款|tiền còn lại|balance payment
现货速发|có sẵn, gửi nhanh|in stock, ships fast
当天发货|gửi trong ngày|ships same day
立即购买|mua ngay|buy now
加入购物车|thêm vào giỏ|add to cart
购物车|giỏ hàng|cart
收藏|yêu thích|favorite
收藏夹|mục yêu thích|favorites
店铺|cửa hàng|shop
进店逛逛|vào cửa hàng|visit shop
进入店铺|vào cửa hàng|visit shop
关注店铺|theo dõi shop|follow shop
联系客服|liên hệ hỗ trợ|contact seller
客服|chăm sóc khách hàng|customer service
旗舰店|cửa hàng chính hãng|flagship store
官方旗舰店|cửa hàng chính thức|official flagship store
专卖店|cửa hàng ủy quyền|authorized store
企业店|shop doanh nghiệp|business shop
颜色|màu sắc|color
颜色分类|phân loại màu|color option
尺码|kích cỡ|size
尺寸|kích thước|dimensions
规格|quy cách|specification
型号|mẫu|model
款式|kiểu dáng|style
套餐类型|loại combo|package type
数量|số lượng|quantity
材质|chất liệu|material
面料|vải|fabric
成分|thành phần|composition
材质成分|thành phần chất liệu|material composition
重量|trọng lượng|weight
毛重|trọng lượng cả bì|gross weight
净重|trọng lượng tịnh|net weight
品牌|thương hiệu|brand
产地|xuất xứ|origin
货号|mã hàng|item number
适用季节|mùa phù hợp|season
适用年龄|độ tuổi phù hợp|suitable age
适用性别|giới tính phù hợp|gender
适用对象|đối tượng phù hợp|suitable for
上市时间|thời điểm ra mắt|release date
上市年份季节|năm và mùa ra mắt|release season
保修期|thời hạn bảo hành|warranty period
生产企业|nhà sản xuất|manufacturer
功能|chức năng|function
图案|họa tiết|pattern
版型|phom dáng|fit
厚薄|độ dày|thickness
袖长|dài tay|sleeve length
衣长|dài áo|garment length
肩宽|rộng vai|shoulder width
胸围|vòng ngực|bust
腰围|vòng eo|waist
臀围|vòng mông|hip
裤长|dài quần|trouser length
裙长|dài váy|skirt length
脚长|dài bàn chân|foot length
身高|chiều cao|height
体重|cân nặng|body weight
均码|một cỡ|one size
加大|cỡ lớn|plus size
黑色|đen|black
白色|trắng|white
红色|đỏ|red
蓝色|xanh dương|blue
绿色|xanh lá|green
黄色|vàng|yellow
灰色|xám|gray
粉色|hồng|pink
紫色|tím|purple
棕色|nâu|brown
咖啡色|nâu cà phê|coffee brown
米色|be|beige
米白色|trắng kem|off-white
橙色|cam|orange
银色|bạc|silver
金色|vàng kim|gold
透明|trong suốt|transparent
深灰色|xám đậm|dark gray
浅灰色|xám nhạt|light gray
藏青色|xanh navy|navy
酒红色|đỏ rượu|burgundy
卡其色|kaki|khaki
图片色|màu như ảnh|as pictured
春季|xuân|spring
夏季|hè|summer
秋季|thu|autumn
冬季|đông|winter
四季通用|bốn mùa|all seasons
男|nam|men
女|nữ|women
男女通用|unisex|unisex
是|có|yes
否|không|no
纯棉|cotton nguyên chất|pure cotton
棉|cotton|cotton
涤纶|polyester|polyester
聚酯纤维|polyester|polyester
真丝|lụa tơ tằm|silk
羊毛|len lông cừu|wool
亚麻|vải lanh|linen
牛皮|da bò|cowhide
人造革|da nhân tạo|faux leather
不锈钢|thép không gỉ|stainless steel
铝合金|hợp kim nhôm|aluminum alloy
塑料|nhựa|plastic
陶瓷|gốm sứ|ceramic
玻璃|thủy tinh|glass
硅胶|silicone|silicone
实木|gỗ tự nhiên|solid wood
中国大陆|Trung Quốc đại lục|mainland China
宝贝详情|chi tiết sản phẩm|product details
图文详情|mô tả sản phẩm|description
商品详情|chi tiết sản phẩm|product details
参数信息|thông số|specifications
产品参数|thông số sản phẩm|product specifications
用户评价|đánh giá|reviews
宝贝评价|đánh giá sản phẩm|product reviews
评价|đánh giá|reviews
全部评价|tất cả đánh giá|all reviews
查看全部评价|xem tất cả đánh giá|see all reviews
好评|khen|positive
中评|trung bình|neutral
差评|chê|negative
有图|có ảnh|with photos
追评|đánh giá bổ sung|follow-up review
好评率|tỷ lệ khen|positive rate
回头客|khách quay lại|repeat buyers
店铺推荐|shop gợi ý|shop picks
本店推荐|shop gợi ý|shop picks
看了又看|sản phẩm tương tự|related items
问大家|hỏi người mua|ask buyers
优惠券|mã giảm giá|coupon
领券|lấy mã|get coupon
优惠|ưu đãi|discount
优惠前|trước giảm|before discount
券后|sau mã giảm|after coupon
券后价|giá sau mã|price after coupon
到手价|giá cuối|final price
满减|giảm theo đơn|spend-and-save
活动价|giá khuyến mãi|promo price
原价|giá gốc|original price
退换货|đổi trả|returns
七天无理由退换|đổi trả 7 ngày|7-day returns
7天无理由退换|đổi trả 7 ngày|7-day returns
7天无理由退货|trả hàng 7 ngày|7-day returns
不支持7天无理由退换|không nhận đổi trả 7 ngày|no 7-day returns
假一赔四|hàng giả đền gấp 4|4x refund if fake
假一赔十|hàng giả đền gấp 10|10x refund if fake
正品保障|cam kết chính hãng|authenticity guaranteed
极速退款|hoàn tiền nhanh|fast refund
运费险|bảo hiểm phí trả hàng|return shipping insurance
退货宝|hỗ trợ phí trả hàng|return shipping cover
综合|tổng hợp|best match
销量|lượt bán|sales
价格|giá|price
发货地|nơi gửi|ships from
天猫|Tmall|Tmall
淘宝|Taobao|Taobao
宝贝|sản phẩm|item
搜索|tìm kiếm|search
搜同款|tìm bằng ảnh|search by image
同款|tương tự|similar
找同款|tìm tương tự|find similar
找相似|tìm tương tự|find similar
看相似|xem tương tự|see similar
送至|giao đến|deliver to
配送|giao hàng|delivery
月销|bán trong tháng|monthly sales
已售|đã bán|sold
尺码表|bảng size|size chart
尺码推荐|gợi ý size|size guide
平铺测量|đo trải phẳng|measured flat
其他|khác|other
其它|khác|other
`.trim().split('\n').map((line) => line.split('|') as [string, string, string]);
const BUILT_IN = new Map(TERMS.map(([zh, vi, en]) => [zh, { vi, en }]));
export const TERM_COUNT = TERMS.length;

export function parseGlossary(text: string): Map<string, string> {
  const terms = new Map<string, string>();
  for (const line of text.split('\n')) {
    const at = line.search(/[=＝]/);
    if (at < 1) continue;
    const [zh, meaning] = [line.slice(0, at).trim(), line.slice(at + 1).trim()];
    if (zh && meaning) terms.set(zh, meaning);
  }
  return terms;
}

const num = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });
const PATTERNS: [RegExp, (m: RegExpExecArray, vi: boolean) => string][] = [
  // Kept short: in product lists this sits on the same line as the price and its converted label.
  [/^(超过?|超)?\s*([\d.]+)(万)?(\+)?\s*人(付款|收货|已买|买过|购买|已购买?|加购|想买)$/, (m, vi) => {
    const bought = ['đã mua', 'bought'];
    const verb = ({ 收货: ['đã nhận', 'received'], 加购: ['thêm giỏ', 'added to cart'], 想买: ['muốn mua', 'want this'] } as Record<string, string[]>)[m[5]!] ?? bought;
    return `${num(Number(m[2]) * (m[3] ? 10_000 : 1))}${m[4] || m[1] ? '+' : ''} ${verb[vi ? 0 : 1]}`;
  }],
  [/^(已售|月销|总销量|销量)[:：]?\s*([\d.]+)(万)?(\+)?(?:件)?$/, (m, vi) => `${m[1] === '月销' ? (vi ? 'bán trong tháng' : 'monthly sales') : vi ? 'đã bán' : 'sold'} ${num(Number(m[2]) * (m[3] ? 10_000 : 1))}${m[4] ?? ''}`],
  [/^(?:预计)?\s*(\d+)\s*小时内发货$/, (m, vi) => (vi ? `gửi trong ${m[1]} giờ` : `ships within ${m[1]} h`)],
  [/^(?:预计)?\s*(\d+)\s*天内发货$/, (m, vi) => (vi ? `gửi trong ${m[1]} ngày` : `ships within ${m[1]} days`)],
  [/^(\d+)年老店$/, (m, vi) => (vi ? `shop ${m[1]} năm` : `${m[1]}-year shop`)],
  [/^([\d.]+)万(\+)?$/, (m) => `${num(Number(m[1]) * 10_000)}${m[2] ?? ''}`],
  [/^满\s*([\d.]+)\s*减\s*([\d.]+)元?$/, (m, vi) => (vi ? `giảm ¥${m[2]} cho đơn từ ¥${m[1]}` : `¥${m[2]} off over ¥${m[1]}`)],
  [/^([\d.]+)\s*折$/, (m, vi) => { const off = Math.round(100 - Number(m[1]) * (Number(m[1]) >= 10 ? 1 : 10)); return vi ? `giảm ${off}%` : `${off}% off`; }],
  [/^有货[，,]?\s*(\d+)件$/, (m, vi) => (vi ? `còn ${m[1]} chiếc` : `${m[1]} left`)],
];

/** 斤 is half a kilogram. "80-90斤" on size charts is body weight, so ranges matter. */
export function convertJin(text: string): string {
  return text
    .replace(/(\d+(?:\.\d+)?)\s*([-~–至到])\s*(\d+(?:\.\d+)?)\s*(?<!公)斤/g, (_, a: string, _dash, b: string) => `${num(Number(a) / 2)}–${num(Number(b) / 2)} kg`)
    .replace(/(\d+(?:\.\d+)?)\s*(?:市)?斤/g, (_, a: string) => `${num(Number(a) / 2)} kg`)
    .replace(/(\d+(?:\.\d+)?)\s*(?:公斤|千克)/g, (_, a: string) => `${a} kg`)
    .replace(/(\d+(?:\.\d+)?)\s*厘米/g, '$1 cm').replace(/(\d+(?:\.\d+)?)\s*毫米/g, '$1 mm').replace(/(\d+(?:\.\d+)?)\s*克/g, '$1 g');
}

const PUNCTUATION: Record<string, string> = { '，': ', ', '、': ', ', '；': '; ', '：': ': ', '（': ' (', '）': ')', '【': '[', '】': ']', '。': '. ', '！': '! ' };
/** Translates a whole text without the network, or returns null when a part of it is not known. */
export function translateOffline(text: string, lang: Lang, own: Map<string, string>): string | null {
  const source = text.trim();
  const mine = own.get(source);
  if (mine) return mine;
  const known = lookUp(source, lang, own);
  return known && known[0]!.toUpperCase() + known.slice(1);
}
function lookUp(source: string, lang: Lang, own: Map<string, string>): string | null {
  const direct = BUILT_IN.get(source)?.[lang];
  if (direct) return direct;
  for (const [pattern, build] of PATTERNS) {
    const m = pattern.exec(source);
    if (m) return build(m, lang === 'vi');
  }
  const converted = convertJin(source);
  if (!hasChinese(converted)) return converted === source ? null : converted;
  // "颜色分类：黑色" and "黑色/白色" are made of known terms.
  const pieces = converted.split(/([，、；：（）【】。！\s/|:+-]+)/);
  if (pieces.length < 2) return null;
  let known = '';
  for (const piece of pieces) {
    if (!hasChinese(piece)) known += [...piece].map((c) => PUNCTUATION[c] ?? c).join('');
    else {
      const term = own.get(piece) ?? BUILT_IN.get(piece)?.[lang];
      if (!term) return null;
      known += term;
    }
  }
  return known.replace(/ {2,}/g, ' ').trim();
}

/** Applies the user's own terms to text before it goes to the online translator. */
export function applyOwnTerms(text: string, own: Map<string, string>): string {
  let result = text;
  for (const [zh, meaning] of [...own].sort((a, b) => b[0].length - a[0].length)) result = result.split(zh).join(` ${meaning} `);
  return result;
}
