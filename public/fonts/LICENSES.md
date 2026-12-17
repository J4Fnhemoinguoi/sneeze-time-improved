# Font

Trang chỉ dùng bốn font Apple đặt ở `fonts/apple/` (SF Pro Text, SF Pro Display, SF Mono, New York), cắt từ file gốc bằng `scripts/subset-fonts.py`. Không còn font mở nào đi kèm.

**Giấy phép của Apple không cho nhúng font vào website, và SF Mono còn gắn cờ chỉ cho xem trước và in.** Vì vậy `.gitignore` chặn `fonts-src/` và `public/fonts/apple/`: các file này chỉ nằm trên máy cá nhân, không lên repo, nên bản đăng GitHub Pages không có chúng và tự dùng font hệ thống (`-apple-system`, `ui-serif`, `ui-monospace` trên iPhone/Mac; Segoe UI, Roboto, Georgia nơi khác).
