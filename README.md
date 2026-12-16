# Hắt xì! Giải mã theo giờ

Trang web tĩnh tra điềm báo hắt xì dân gian theo thứ và giờ (126 lời giải, 6h đến 24h). Chỉ để giải trí.

Không cần build. Không dùng thư viện ngoài. Không gửi dữ liệu đi đâu.

## Chạy thử trên máy

Mở thẳng `public/index.html` là chạy được (console của trình duyệt sẽ báo lỗi CORS ở thẻ preload font, vô hại, font vẫn nạp bình thường). Muốn giống thật hơn thì chạy một server tĩnh:

```bash
cd public && python3 -m http.server 8000   # rồi mở http://localhost:8000
```

## Kiểm tra trước khi đăng

```bash
node scripts/check.js    # cần Node 18 trở lên, không phải cài gì
```

Script bắt các lỗi dễ lọt khi sửa `data.js`: thiếu dấu phẩy, thiếu một giờ, trùng ý chính trong ngày, chữ Việt bị tách dấu, lời giải quá dài (thẻ cao thêm và đẩy bộ chọn xuống). Nó cũng kiểm tra file nào được nhắc tới mà không tồn tại, manifest, và ảnh chia sẻ. GitHub Actions chạy script này trước mỗi lần đăng, có lỗi thì không đăng.

Giới hạn độ dài: ý chính tối đa 45 ký tự, lời giải tối đa 110 ký tự. Con số này đo ở màn hình rộng 320px, nhỏ nhất còn gặp.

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
  fonts/              Inter, Newsreader, JetBrains Mono (SIL OFL)
  icons/, og.jpg, manifest.webmanifest
scripts/check.js      kiểm tra trước khi đăng
.github/workflows/    tự đăng lên GitHub Pages
```

`og.jpg` là ảnh hiện khi dán link vào app chat (1200x630). Giữ dưới 300KB, vì một số app chat (WhatsApp là ví dụ) không hiện ảnh xem trước nếu nặng hơn mức đó. Thay ảnh thì giữ nguyên tên và kích thước.

## Font

Safari trên iPhone và Mac tự dùng SF Pro, New York, SF Mono có sẵn trong máy. Máy khác dùng font mở đi kèm.

**Không thêm file font của Apple (SF Pro, New York, SF Mono) vào repo.** Giấy phép của Apple không cho nhúng font vào phần mềm hay nội dung website. Repo công khai hoặc GitHub Pages đều là phát tán. `.gitignore` đã chặn `*.otf` và `*.ttf`.

## Nội dung

Lời giải được gộp và viết lại từ nhiều bản dân gian trên mạng, không có cơ sở khoa học. Một số ô là văn bản tự viết.

Từ 0h đến 6h sáng chưa có lời giải. Trang hiện thông báo "Giờ này chưa có lời giải" và đồng hồ đếm ngược tới 6h.
