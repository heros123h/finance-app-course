# Tài chính cá nhân — Thu chi, Phí định kỳ & Danh mục cổ phiếu

Ứng dụng web chạy cục bộ (local-first, một người dùng, không cần đăng nhập) để:

- Ghi chép **thu nhập & chi tiêu** theo danh mục, lọc theo tháng / loại / danh mục / ghi chú.
- Quản lý **phí định kỳ** (tiền nhà, Netflix, Spotify…): tổng cam kết mỗi tháng, cảnh báo đến hạn, ghi nhận thanh toán 1 chạm.
- Theo dõi **danh mục cổ phiếu** (Mỹ & Việt Nam `.VN`) với giá đóng cửa cập nhật mỗi ngày từ Yahoo Finance, lãi/lỗ tạm tính và tỷ trọng.
- Dashboard tổng quan, cài đặt tiền tệ/tỷ giá, quản lý danh mục, xuất JSON/CSV.

Đặc tả đầy đủ: [SPEC.md](./SPEC.md).

## Yêu cầu

- Node.js 22+ (đã thử với Node 26)
- Kết nối Internet (chỉ để lấy giá cổ phiếu và tỷ giá; phần còn lại chạy offline)

## Cài đặt & chạy

```bash
npm install
cp .env.example .env        # DATABASE_URL="file:./finance.db" → prisma/finance.db
npx prisma db push          # tạo database SQLite
npx prisma db seed          # nạp danh mục mặc định & cài đặt
npm run dev                 # http://localhost:3000
```

> npm 11+ có thể chặn install script của Prisma/esbuild; `package.json` đã khai báo `allowScripts` cho các gói này.
> Nếu vẫn bị chặn, chạy `npm install-scripts approve prisma @prisma/client @prisma/engines esbuild` rồi `npm rebuild`.

Bản production:

```bash
npm run build
npm start
```

## Các lệnh hữu ích

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Chạy môi trường phát triển |
| `npm run build` | Build production |
| `npm run lint` | ESLint |
| `npm run typecheck` | Sinh route types + `tsc --noEmit` |
| `npm run db:push` | Đồng bộ schema Prisma vào SQLite |
| `npm run db:seed` | Nạp lại dữ liệu mặc định (an toàn khi chạy nhiều lần) |

## Ghi chú

- **Giá cổ phiếu**: mã Mỹ nhập trực tiếp (`AAPL`, `NVDA`, `VOO`), mã Việt Nam thêm `.VN` (`FPT.VN`, `VCB.VN`).
  Giá được kiểm tra khi mở Tổng quan / Danh mục và chỉ gọi API cho mã chưa cập nhật trong ngày; nút
  “Cập nhật giá ngay” làm mới toàn bộ và cập nhật tỷ giá `USDVND=X`. Mã không có trên Yahoo Finance có thể
  bật “Tự nhập giá thủ công”.
- **Sao lưu**: toàn bộ dữ liệu nằm trong `prisma/finance.db`. Trang Cài đặt có nút xuất JSON (toàn phần) và CSV
  (UTF-8 BOM, mở trực tiếp bằng Excel).
- Stack: Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · Prisma 6 + SQLite ·
  yahoo-finance2 · recharts · react-hook-form + zod · date-fns.
