# Tóc Studio — Quản lý dự án viết sách (Mobile PWA)

Ứng dụng web/mobile PWA quản lý nhiều dự án sách, song ngữ **Việt – Anh**, đồng bộ 2 chiều **Google Docs**, hỗ trợ chia sẻ **Beta Reader (`#beta`)**.

## Cài đặt lên điện thoại (PWA)
Mở đường dẫn `https://` của app (GitHub Pages hoặc Vercel) bằng trình duyệt trên điện thoại:
- **iPhone (Safari)**: Bấm nút **Chia sẻ** → **Thêm vào Màn hình chính**.
- **Android (Chrome)**: Bấm menu **⋮** → **Cài đặt ứng dụng / Thêm vào màn hình chính**.

## Bật đồng bộ 2 chiều Google Docs (OAuth)
1. Vào [Google Cloud Console](https://console.cloud.google.com/), tạo project mới và bật **Google Docs API** + **Google Drive API**.
2. Vào **APIs & Services → Credentials → Create Credentials → OAuth client ID** (loại *Web application*).
3. Ở mục **Authorized JavaScript origins**, thêm domain `https://lehunganh23022010-creator.github.io` (hoặc domain Vercel của bạn).
4. Copy **Client ID**, mở app **Tóc Studio** → biểu tượng **Đám mây (Đồng bộ)** → dán Client ID → **Kết nối Google OAuth**.

## Chạy trên máy tính cá nhân
```bash
npm install
npm run dev
```
