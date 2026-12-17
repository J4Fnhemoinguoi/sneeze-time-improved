# Hắt xì! Giải mã theo giờ

Trang web tĩnh tra điềm báo hắt xì dân gian theo thứ và giờ (126 lời giải, 6h đến 24h). Chỉ để giải trí.

Không cần build. Không dùng thư viện ngoài. Không gửi dữ liệu đi đâu.

## Chạy thử trên máy

Mở thẳng `public/index.html` là chạy được. Muốn giống thật hơn thì chạy một server tĩnh:

```bash
cd public && python3 -m http.server 8000   # rồi mở http://localhost:8000
```

## Kiểm tra trước khi đăng

```bash
node scripts/check.js    # cần Node 18 trở lên, không phải cài gì
```

Script bắt các lỗi dễ lọt khi sửa `data.js`: thiếu dấu phẩy, thiếu một giờ, trùng ý chính trong ngày, chữ Việt bị tách dấu, lời giải quá dài (thẻ cao thêm và đẩy bộ chọn xuống). Nó cũng kiểm tra file nào được nhắc tới mà không tồn tại, manifest, và ảnh chia sẻ. GitHub Actions chạy script này trước mỗi lần đăng, có lỗi thì không đăng.

Giới hạn độ dài: ý chính tối đa 42 ký tự, lời giải tối đa 94 ký tự. Đo thật trên trình duyệt ở trường hợp xấu nhất là Android 360x800; dài hơn thì thẻ cao thêm và đẩy bộ chọn xuống.

## Đăng lên GitHub Pages để gửi link cho bạn bè

1. Tạo repo trên GitHub, đẩy thư mục này lên nhánh `main`.
2. Vào **Settings → Pages → Build and deployment → Source** chọn **GitHub Actions**.
3. Mỗi lần push, workflow `.github/workflows/pages.yml` tự đăng. Link có dạng `https://<tên-bạn>.github.io/<tên-repo>/`.

Workflow tự điền địa chỉ vào thẻ `og:url` và `og:image` (lấy từ GitHub nên đúng cả khi repo dùng tên miền riêng), nên gửi link qua Zalo, Messenger hay iMessage sẽ hiện ảnh xem trước.

Đăng ở chỗ khác (Netlify, Vercel, máy chủ riêng): thay chuỗi `__SITE_URL__` trong `public/index.html` bằng địa chỉ trang, có dấu `/` ở cuối, ví dụ `https://hatxi.example.com/`. Có đúng 2 chỗ.

Trên iPhone: mở link bằng Safari, **Chia sẻ → Thêm vào Màn hình chính** để dùng như một ứng dụng. Trang chưa có chế độ offline, cần mạng để mở.

## Cấu trúc

```
public/
  index.html          khung trang và thẻ meta
  css/style.css       toàn bộ giao diện
  js/data.js          126 lời giải: sửa chữ ở đây
  js/app.js           logic, hiệu ứng
  js/motion.js        lò xo vật lý, hiện/ẩn, đổi chữ, số lăn, tự hạ cấp khi máy yếu
  js/glass.js         khúc xạ mép kính (Chromium), ánh sáng theo con trỏ
  js/sky.js           bầu trời: màu và mặt trời/trăng theo giờ, sinh mây, sao, đồi, mặt trăng
  fonts/              apple.css và apple/ (font Apple cá nhân, không commit)
  icons/, og.jpg, manifest.webmanifest
scripts/check.js      kiểm tra trước khi đăng
scripts/subset-fonts.py  cắt font Apple trong fonts-src/ thành woff2 nhẹ
.github/workflows/    tự đăng lên GitHub Pages
```

`og.jpg` là ảnh hiện khi dán link vào app chat (1200x630). Giữ dưới 300KB, vì một số app chat (WhatsApp là ví dụ) không hiện ảnh xem trước nếu nặng hơn mức đó. Thay ảnh thì giữ nguyên tên và kích thước.

## Giao diện

Nền là một bầu trời tự sinh theo giờ đang xem (`js/sky.js`): màu trời nội suy liên tục nên mỗi giờ một khác; mặt trời đi theo cung, mặt trăng có pha đúng với ngày hôm nay và mọc đúng giờ theo pha; mây tích và mây ti sinh bằng nhiễu fBm, có mặt sáng/mặt tối; sao và dải ngân hà ban đêm (chế độ tối); đồi xa trong sương; tia nắng khi mặt trời thấp; các lớp lệch theo con trỏ với độ sâu riêng. Texture sinh một lần sau màn mở đầu, cắt nhỏ theo khung hình, không tải ảnh nào. Chế độ sáng giữ trời sáng cả ban đêm vì chữ tiêu đề nằm thẳng trên nền.

Vật liệu Liquid Glass nhiều lớp: nền hai tông có mờ và tăng bão hòa, viền sáng đổi góc theo nguồn sáng (theo con trỏ và theo cuộn trang), vệt phản chiếu, ánh sáng bên trong, bóng đổ ba tầng. Trên Chromium có thêm khúc xạ và tán sắc ở mép kính (SVG `feDisplacementMap` trong `backdrop-filter`); Safari và Firefox không vẽ được kỹ thuật này nên chỉ có các lớp còn lại.

Chuyển động dùng lò xo vật lý giữ vận tốc (thẻ chính nghiêng 3D, lún khi nhấn, nảy lại) và đường cong `linear()` cho CSS/WAAPI. Tôn trọng `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast`.

Chất lượng tự thích ứng: máy đủ mạnh thì giữ tối đa. Sau khi tải, trang đo nhịp khung hình lúc nhàn rỗi, chậm hơn ~33fps thì tự tắt khúc xạ, tia nắng, quầng sáng, mảng sáng của mây, sao nhấp nháy và hạt nhiễu. Máy khai báo yếu (2 nhân trở xuống, RAM 2GB trở xuống, bật tiết kiệm dữ liệu) vào thẳng chế độ nhẹ. Ép bằng địa chỉ: `?lite=1` luôn nhẹ, `?lite=0` luôn đầy đủ (không đo).

## Font

Chỉ dùng font Apple (SF Pro Text, SF Pro Display, SF Mono, New York); không còn font mở nào đi kèm. Thiếu file thì rơi về font hệ thống. Phân vai: New York cho tiêu đề, số giờ, ý chính; SF Pro Display cho chữ từ 20px; SF Pro Text cho chữ thường; SF Mono cho đồng hồ và giờ.

SF Pro bản này chỉ có trọng lượng Regular nên CSS không xin chữ đậm hơn (`font-synthesis: none`), nhấn mạnh bằng New York (font biến thiên thật) và cỡ chữ.

Cài font Apple: đặt 4 file gốc vào `fonts-src/apple/` (SF-Pro-Text-Regular.otf, SF-Pro-Display-Regular.otf, SF-Mono-Regular.otf, NewYork.ttf) rồi chạy `python3 scripts/subset-fonts.py` (cần `pip install fonttools brotli`). Script cắt tập con Latin và tiếng Việt, giữ nguyên đường nét và các tính năng OpenType, ra `public/fonts/apple/*.woff2` (khoảng 330KB tổng, thay vì hơn 12MB).

**Font Apple không được commit** (`.gitignore` chặn `fonts-src/`, `public/fonts/apple/`, `*.otf`, `*.ttf`). Giấy phép Apple không cho nhúng font vào website, và SF Mono còn gắn cờ chỉ cho xem trước và in. Vì vậy chỉ dùng trên máy cá nhân. Bản đăng GitHub Pages không có các file này nên tự dùng font hệ thống (`-apple-system`, `ui-serif`, `ui-monospace` trên iPhone/Mac; Segoe UI, Roboto, Georgia nơi khác); console sẽ có 4 dòng 404 cho các file woff2 Apple, vô hại.

## Nội dung

Lời giải được gộp và viết lại từ nhiều bản dân gian trên mạng, không có cơ sở khoa học. Một số ô là văn bản tự viết.

Từ 0h đến 6h sáng chưa có lời giải. Trang hiện thông báo "Giờ này chưa có lời giải" và đồng hồ đếm ngược tới 6h.
