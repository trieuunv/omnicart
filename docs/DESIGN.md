# OmniCart: tài liệu thiết kế

Bổ sung cho [đặc tả tính năng](../taobao_web_extension_specification.md). Đặc tả nói cần làm gì; tài liệu này nói làm thế nào và vì sao.

## 1. Khảo sát trang thật (29/12/2026)

- `item.taobao.com`, `detail.tmall.com` và `detail.1688.com` chuyển sang trang đăng nhập khi chưa đăng nhập. Trang tìm kiếm chỉ hiện khung rỗng.
- Trang chủ `taobao.com`, `world.taobao.com`, `tmall.com` xem được. Giá nằm trong nhiều phần tử: `¥`, `35.0`, rồi `1000+人付款` (số người mua) ngay phía sau.
- API `mtop` được gọi bằng cả JSONP (thẻ `script`) và XHR.
- Ô tìm kiếm là `input#q` trong form gửi tới `s.taobao.com/search`.

Hệ quả: dữ liệu trang chi tiết được đọc theo **hình dạng dữ liệu**, không theo tên API, và có phương án dự phòng từ DOM. Phần này cần kiểm tra lại bằng tài khoản thật.

## 2. Bố trí giao diện

| Nơi | Nội dung |
|---|---|
| **Trong trang** | Giá quy đổi sau giá gốc; thanh nhỏ góc dưới bên trái: VI/EN, Dịch trang, Lưu, So sánh, Mở bảng |
| **Popup** | Ngôn ngữ dịch, loại tiền, tính chi phí về tay |
| **Side panel** | Năm thẻ: Sản phẩm, Đánh giá, So sánh, Đã lưu, Đơn hàng |
| **Cài đặt** | Tỷ giá, chi phí mặc định, dịch, sao lưu |

Bảng bên phải giữ mọi việc nặng để trang Taobao vốn đã dày không bị che thêm.

## 3. Đọc dữ liệu sản phẩm

`main.js` chạy trong ngữ cảnh trang, chuyển tiếp ba nguồn: dữ liệu dựng sẵn `__ICE_APP_CONTEXT__`, phản hồi `fetch`/XHR, và callback JSONP của `mtop`. Chỉ chuyển phản hồi chứa `skuBase`, `rateList` hoặc phần mô tả.

Nội dung script tìm đối tượng có `item` cùng `skuBase` hoặc `skuCore`, rồi rút về `Product`: tên, ảnh, giá, phân loại, tồn kho, thông số, shop. Thiếu nguồn dữ liệu thì lấy tên từ tiêu đề trang, giá từ DOM, id từ địa chỉ. Trường nào không có thì giao diện ghi "Trang không cung cấp", không đoán.

Dữ liệu đến từ trang nên được coi là không tin cậy: kiểm tra kiểu, giới hạn độ dài, chỉ nhận ảnh và video từ `alicdn.com`, `taobao.com`, `tbcdn.cn`.

## 4. Giá và chi phí

- Ghép các nút chữ liền kề bắt đầu bằng `¥`, dừng trước phần không phải số. Nhờ đó `¥35.0` không dính vào `1000+人付款`.
- Kết quả hiện bằng thuộc tính `data-omnicart` và CSS `::after`. Không thêm phần tử, nên không xung đột với React và không lẫn vào chữ của trang. Ô giá chật thì dùng dạng rút gọn (`~54.3tr₫`), không vừa nữa thì chuyển vào chú thích khi rê chuột.
- Hiện một hoặc hai loại tiền.
- **Tỷ giá:** tự động từ `open.er-api.com`, lưu lại, tải mới khi hết hạn; hoặc tự nhập "1 CNY = ?" cho từng loại tiền. Loại chưa nhập tay thì dùng tỷ giá tự động.
- **Chi phí về tay** = (giá × số lượng + ship nội địa) × (1 + % phí dịch vụ) + cân nặng × phí ship quốc tế mỗi kg. Phí mỗi kg nhập bằng loại tiền chính. Hiển thị từng thành phần bằng thanh phân đoạn, tổng và giá mỗi chiếc.

## 5. Dịch

- **Dịch trang:** thay `nodeValue` của nút chữ tiếng Trung, theo thứ tự vùng đang nhìn thấy rồi phần cuộn tới. Bấm lại để trả chữ gốc. Bản song ngữ viết `gốc / dịch`.
- **Từ điển ngoại tuyến** xử lý trước, không cần mạng: thuật ngữ mua bán, `斤` thành kg, `1000+人付款`, `48小时内发货`. Phần còn lại mới gửi Google Dịch, gộp nhiều dòng trong một yêu cầu.
- **Tìm kiếm ngược:** bấm Enter hoặc nút tìm với chữ Latin thì dịch sang tiếng Trung rồi mở kết quả. Câu đã có chữ Hán để nguyên. Lỗi dịch thì tìm bằng chữ gốc.
- Chữ trong ảnh (nhiều bảng size là ảnh) không dịch được.

## 6. Shop và đánh giá

- Ba điểm mô tả, phục vụ, vận chuyển trên thang 5; cấp uy tín đổi từ 1–20 sang tim, kim cương, vương miện, vương miện vàng; số năm; tỷ lệ khách quay lại; tỷ lệ khen.
- Thẻ Đánh giá hiện những đánh giá trang đã tải, lọc theo có ảnh/video và chê, dịch từng cái hoặc tất cả.
- **Tóm tắt ưu, nhược điểm** đếm cục bộ theo từ khóa cho từng khía cạnh (chất lượng, kích cỡ, mùi, màu, giao hàng…), có xét phủ định như `没有异味`. Không dùng AI; giao diện ghi rõ số đánh giá đã đếm.

## 7. Dữ liệu lưu

`chrome.storage.local`: `settings`, `rates`, `saved` (sản phẩm, ghi chú, nhãn, lịch sử giá, đang so sánh), `orders`. Sản phẩm đang xem nằm trong `storage.session` theo tab.

Giá của món đã lưu được ghi thêm khi người dùng mở lại trang đó và giá đã đổi. Không tự tải trang ngầm.

## 8. Tải ảnh và video

Bỏ hậu tố thu nhỏ của `alicdn` để lấy ảnh gốc. Nhiều tệp thì gói ZIP, chia thư mục theo nhóm: chính, phân loại, mô tả, đánh giá.

## 9. Quyền

`storage`, `sidePanel`, `downloads`, `alarms`; truy cập `taobao.com`, `tmall.com`, `1688.com`, `alicdn.com`, `tbcdn.cn`, `translate.googleapis.com`, `open.er-api.com`. Chữ cần dịch được gửi tới Google; ngoài ra không gửi gì.

## 10. Giới hạn

- 1688: có đổi giá và dịch trang; đọc sản phẩm chưa hỗ trợ.
- Không đọc trang đơn hàng của Taobao; sổ đơn hàng nhập từ trang sản phẩm hoặc bằng tay.
- `translate_a/single` là điểm cuối không chính thức của Google, có thể bị giới hạn lượt.
