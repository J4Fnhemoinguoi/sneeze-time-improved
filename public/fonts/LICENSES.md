# Font

Trang dùng bốn font Apple đặt ở `fonts/apple/` (SF Pro Text, SF Pro Display, SF Mono, New York), cắt từ file gốc bằng `scripts/subset-fonts.py`. Không có font mở nào đi kèm.

**Giấy phép chuẩn của Apple không cho nhúng font vào website, và SF Mono còn gắn cờ chỉ cho xem trước và in.** Chủ dự án đã tự xác nhận có sự cho phép dùng các font này cho trang, nên các file woff2 trong `fonts/apple/` được commit và đăng cùng trang. Ai fork hoặc tái sử dụng repo thì phải tự xin phép riêng, sự cho phép này không đi kèm mã nguồn. File gốc `.otf`/`.ttf` (`fonts-src/`) không đưa lên repo vì trang không cần chúng.
