# SPEC.md — Personal Finance & Stock Portfolio Tracker

> **Hướng dẫn dành cho Claude Code:**  
> Đây là tài liệu đặc tả kỹ thuật đầy đủ (Technical Specification) của dự án. Hãy đọc toàn bộ tài liệu này trước khi viết code, tuân thủ đúng kiến trúc, schema cơ sở dữ liệu, quy tắc nghiệp vụ và thực hiện tuần tự theo phần **Implementation Plan & Verification** ở cuối file. Toàn bộ giao diện người dùng (UI) hiển thị bằng **Tiếng Việt**.

---

## 1. Mục tiêu Dự án

Xây dựng ứng dụng web chạy cục bộ (local-first, single-user, không cần đăng nhập) giúp người dùng:
1. **Theo dõi Thu nhập & Chi tiêu (nhập thủ công):** Ghi chép nhanh, phân loại chi tiết các khoản chi trọng tâm như *Tiền thuê nhà*, *Ăn uống*, *Phí đăng ký dịch vụ (Subscriptions)*, *Hóa đơn tiện ích*, v.v.
2. **Quản lý Chi phí định kỳ & Phí đăng ký dịch vụ:** Theo dõi các khoản phí lặp lại hàng tháng/quý/năm, tính tổng chi phí cam kết cố định mỗi tháng và ghi nhận thanh toán chỉ với 1 cú nhấp chuột.
3. **Theo dõi Danh mục Đầu tư Cổ phiếu:** Người dùng nhập mã cổ phiếu và số lượng sở hữu (kèm giá vốn tùy chọn); hệ thống tự động cập nhật **giá đóng cửa mới nhất mỗi ngày (Daily Closing Price / EOD)** kèm cơ chế lưu cache để đánh giá tổng giá trị danh mục và lãi/lỗ tạm tính.

---

## 2. Tech Stack Bắt buộc

- **Framework:** Next.js 15+ (App Router), React 19, TypeScript (`strict: true`).
- **Styling & UI Components:** Tailwind CSS + `shadcn/ui` + `lucide-react`.
- **Biểu đồ:** `recharts`.
- **Form & Validation:** `react-hook-form` + `zod` + `@hookform/resolvers`.
- **Database & ORM:** SQLite (lưu file cục bộ `prisma/finance.db`) + **Prisma ORM**.
- **Stock Price Provider:** `yahoo-finance2` (chạy phía Server / API Route để lấy giá đóng cửa mới nhất cho cả cổ phiếu Mỹ như `AAPL`, `NVDA`, `VOO`, tỷ giá `USDVND=X`, và cổ phiếu Việt Nam có hậu tố `.VN` như `FPT.VN`, `VCB.VN`). Hỗ trợ nhập giá thủ công làm fallback nếu mã không có trên Yahoo Finance.
- **Xử lý ngày tháng:** `date-fns`.

---

## 3. Cấu trúc Thư mục Chuẩn

```text
src/
├── app/
│   ├── layout.tsx                 # Root layout + Sidebar điều hướng + Toaster
│   ├── page.tsx                   # Trang Tổng quan (Dashboard)
│   ├── transactions/
│   │   └── page.tsx               # Trang Quản lý Thu nhập & Chi tiêu
│   ├── subscriptions/
│   │   └── page.tsx               # Trang Quản lý Phí đăng ký dịch vụ & Chi cố định
│   ├── portfolio/
│   │   └── page.tsx               # Trang Danh mục Đầu tư Cổ phiếu
│   ├── settings/
│   │   └── page.tsx               # Cài đặt tiền tệ, tỷ giá, danh mục, xuất/nhập dữ liệu
│   └── api/
│       ├── stocks/
│       │   └── sync/route.ts      # POST endpoint: đồng bộ giá đóng cửa cổ phiếu & tỷ giá
│       └── export/
│           └── route.ts           # GET endpoint: xuất dữ liệu JSON / CSV
├── actions/
│   ├── transaction.actions.ts     # Server Actions cho CRUD giao dịch
│   ├── subscription.actions.ts    # Server Actions cho CRUD phí định kỳ & ghi nhận thanh toán
│   ├── portfolio.actions.ts       # Server Actions cho CRUD cổ phiếu
│   ├── category.actions.ts        # Server Actions cho CRUD danh mục
│   └── settings.actions.ts        # Server Actions cho cài đặt hệ thống
├── components/
│   ├── layout/                    # Sidebar, Header, MobileNav
│   ├── dashboard/                 # KPI Cards, CashflowChart, CategoryPieChart, UpcomingBills
│   ├── transactions/              # TransactionFormModal, TransactionTable, TransactionFilters
│   ├── subscriptions/             # SubscriptionFormModal, SubscriptionList
│   ├── portfolio/                 # HoldingFormModal, PortfolioTable, SyncPriceButton
│   └── ui/                        # Các component của shadcn/ui
└── lib/
    ├── prisma.ts                  # Prisma Client singleton
    ├── stock-service.ts           # Logic gọi yahoo-finance2 + Daily EOD Cache + Fallback
    ├── currency.ts                # Hàm format VND/USD và quy đổi theo tỷ giá
    └── validations.ts             # Toàn bộ Zod schemas dùng chung cho Client & Server
```

---

## 4. Thiết kế Cơ sở Dữ liệu (`prisma/schema.prisma`)

Sử dụng Prisma với provider `sqlite` — xem file `prisma/schema.prisma` (giữ nguyên theo đặc tả gốc): các model `Category`, `Transaction`, `RecurringExpense`, `StockHolding`, `AppSetting`.

### Dữ liệu Khởi tạo Bắt buộc (`prisma/seed.ts`)
Khi chạy seed, dùng `upsert` để tạo sẵn:
1. **Danh mục Chi tiêu (`EXPENSE`):**
   - `Tiền thuê nhà` (icon: `Home`, color: `#6366f1`, `isSystem: true`)
   - `Ăn uống` (icon: `Utensils`, color: `#f97316`, `isSystem: true`)
   - `Phí đăng ký dịch vụ` (icon: `CreditCard`, color: `#ec4899`, `isSystem: true`)
   - `Hóa đơn tiện ích` (icon: `Zap`, color: `#eab308`, `isSystem: true`)
   - `Di chuyển` (icon: `Car`, color: `#06b6d4`, `isSystem: true`)
   - `Mua sắm` (icon: `ShoppingBag`, color: `#8b5cf6`, `isSystem: true`)
   - `Y tế & Sức khỏe` (icon: `HeartPulse`, color: `#ef4444`, `isSystem: true`)
   - `Giải trí` (icon: `Gamepad2`, color: `#14b8a6`, `isSystem: true`)
   - `Chi tiêu khác` (icon: `MoreHorizontal`, color: `#64748b`, `isSystem: true`)
2. **Danh mục Thu nhập (`INCOME`):**
   - `Lương` (icon: `Briefcase`, color: `#22c55e`, `isSystem: true`)
   - `Thưởng` (icon: `Gift`, color: `#10b981`, `isSystem: true`)
   - `Cổ tức & Đầu tư` (icon: `TrendingUp`, color: `#3b82f6`, `isSystem: true`)
   - `Thu nhập phụ` (icon: `Coins`, color: `#84cc16`, `isSystem: true`)
3. **Cài đặt mặc định (`AppSetting`):**
   - `baseCurrency`: `"VND"`
   - `usdToVndRate`: `"25500"`
   - `autoSyncExchangeRate`: `"true"`

---

## 5. Đặc tả Chi tiết Từng Chức năng & Quy tắc Nghiệp vụ

### 5.1. Quy đổi Tiền tệ & Định dạng (`src/lib/currency.ts`)
- Mọi giao dịch và mã cổ phiếu giữ nguyên số tiền gốc (`amount`, `currency`).
- Khi tính tổng trên Dashboard hoặc tổng giá trị danh mục, quy đổi tất cả về `baseCurrency` (mặc định `VND`) dựa trên `usdToVndRate`.
- Định dạng hiển thị:
  - `VND`: không hiển thị số lẻ thập phân (ví dụ: `15.000.000 ₫`).
  - `USD`: hiển thị 2 chữ số thập phân (ví dụ: `$1,250.50`).

### 5.2. Quản lý Thu nhập & Chi tiêu (`/transactions`)
- **Nút "Thêm giao dịch" (Quick-Add Modal) đặt ở góc trên bên phải của cả Dashboard và trang Giao dịch:**
  - Chuyển đổi nhanh Tab `Chi tiêu` (mặc định) / `Thu nhập`.
  - Khi đổi Tab `Chi tiêu` <-> `Thu nhập`, danh sách `Danh mục` tự động lọc tương ứng theo `type`.
  - Validation: `amount > 0`, `date` hợp lệ, `categoryId` bắt buộc.
- **Danh sách & Bộ lọc:**
  - Bộ chọn Tháng/Năm (mặc định tháng hiện tại, có nút chuyển `< Tháng trước` | `Tháng sau >` và tùy chọn `Tất cả thời gian`).
  - Lọc theo Loại (`Tất cả` | `Thu nhập` | `Chi tiêu`), lọc theo `Danh mục`, và ô tìm kiếm theo `Ghi chú`.
  - Thanh tóm tắt phía trên bảng hiển thị: **Tổng thu**, **Tổng chi**, và **Chênh lệch (Thu - Chi)** của bộ lọc hiện tại.
  - Hỗ trợ Sửa và Xóa giao dịch (có hộp thoại xác nhận trước khi xóa).

### 5.3. Quản lý Phí đăng ký dịch vụ & Chi cố định (`/subscriptions`)
- Dùng để quản lý các khoản định kỳ như Tiền thuê nhà, Netflix, Spotify, YouTube Premium, iCloud, Internet, Gym...
- **Thống kê đầu trang:**
  - **Tổng chi phí cam kết / tháng:** Tính bằng công thức quy đổi từng khoản đang `isActive = true`:
    - `MONTHLY`: giữ nguyên `amount`
    - `QUARTERLY`: `amount / 3`
    - `YEARLY`: `amount / 12`
  - **Tổng dự kiến chi trong năm:** `Tổng cam kết tháng * 12`.
  - **Số khoản sắp đến hạn (trong 7 ngày tới hoặc đã quá hạn).**
- **Hành động "Ghi nhận thanh toán" (1-Click Record Payment):**
  - Mỗi khoản định kỳ có nút `"Đã thanh toán kỳ này"`.
  - Khi bấm, thực hiện trong một Prisma `$transaction`:
    1. Tạo mới một bản ghi `Transaction` (`type: "EXPENSE"`, `amount`, `currency`, `categoryId`, `date: new Date()`, `recurringId: item.id`, `note: "Thanh toán định kỳ: " + item.name`).
    2. Cộng `nextDueDate` lên đúng 1 chu kỳ tiếp theo (`addMonths(nextDueDate, 1)` cho `MONTHLY`, `addMonths(..., 3)` cho `QUARTERLY`, `addYears(..., 1)` cho `YEARLY`).
- Đánh dấu màu đỏ/cam nổi bật cho các khoản có `nextDueDate <= hôm nay` (Quá hạn / Đến hạn hôm nay) và màu vàng cho các khoản trong vòng 7 ngày tới.

### 5.4. Danh mục Đầu tư Cổ phiếu & Cập nhật Giá đóng cửa (`/portfolio`)
- **CRUD Cổ phiếu nắm giữ:**
  - Form nhập:
    - `Mã cổ phiếu (Ticker)` — tự động `trim().toUpperCase()`. Gợi ý placeholder rõ ràng: `"VD: AAPL, NVDA hoặc mã VN thêm .VN như FPT.VN, VCB.VN"`.
    - `Số lượng cổ phiếu (Shares)` — số dương (`> 0`).
    - `Giá vốn trung bình / CP (Average Cost)` — không bắt buộc.
    - `Tiền tệ` — tự động gợi ý `VND` nếu ticker kết thúc bằng `.VN`, ngược lại gợi ý `USD` (người dùng vẫn chỉnh lại được).
    - Tùy chọn `"Tự nhập giá thủ công"` (`isManualPrice`): nếu bật, cho phép nhập trực tiếp giá hiện tại và bỏ qua đồng bộ API tự động cho mã đó.
  - Khi thêm mới một mã (có `isManualPrice = false`), tự động gọi `syncSingleStockPrice(ticker)` ngay lập tức để lấy tên công ty và giá đóng cửa mới nhất.
- **Cơ chế Cập nhật Giá đóng cửa Hàng ngày (`src/lib/stock-service.ts`):**
  - Chỉ cần lấy **giá đóng cửa mới nhất mỗi ngày** (không dùng WebSocket, không polling liên tục).
  - Sử dụng `yahoo-finance2` (`yahooFinance.quote(ticker)`):
    - Lấy `regularMarketPrice` làm `latestClosePrice`.
    - Lấy `regularMarketPreviousClose` làm `previousClosePrice`.
    - Lấy `shortName` hoặc `longName` cập nhật vào `companyName` nếu chưa có.
    - Lưu ý đặc biệt với mã `.VN`: nếu giá trả về dạng đầy đủ như `135000` cho `FPT.VN` thì giữ nguyên `VND`.
  - **Quy tắc Cache theo ngày (Daily Cache Rule):**
    - Hàm `syncPortfolioPrices({ force = false })`:
    - Nếu `force === false` (khi người dùng mở trang Dashboard hoặc trang Portfolio): chỉ gọi API cho những mã có `isManualPrice === false` VÀ (`lastSyncedAt` là `null` HOẶC ngày của `lastSyncedAt` khác ngày hôm nay theo giờ địa phương).
    - Nếu `force === true` (khi người dùng bấm nút `"Cập nhật giá"`): gọi API làm mới toàn bộ các mã có `isManualPrice === false` và cập nhật luôn tỷ giá `USDVND=X` nếu `autoSyncExchangeRate === "true"`.
  - **Xử lý lỗi an toàn (Fault Tolerance):**
    - Dùng `Promise.allSettled` khi cập nhật nhiều mã cổ phiếu để 1 mã lỗi không làm hỏng các mã khác.
    - Nếu mất mạng hoặc Yahoo Finance không tìm thấy mã, giữ nguyên `latestClosePrice` cũ trong DB và trả về danh sách cảnh báo để UI hiển thị toast thông báo cho người dùng.
- **Các chỉ số hiển thị trên trang `/portfolio`:**
  - Tổng giá trị thị trường toàn danh mục (quy về `baseCurrency`).
  - Tổng lãi/lỗ chưa thực hiện (Unrealized P&L) bằng tiền và `%` (chỉ tính trên các mã có nhập `averageCost`).
  - Biến động trong ngày của danh mục (`Today's Change` dựa trên `latestClosePrice - previousClosePrice`).
  - Bảng chi tiết từng mã: `Ticker & Tên công ty` | `Số lượng` | `Giá vốn TB` | `Giá đóng cửa mới nhất` | `Thay đổi phiên (+/- %)` | `Giá trị thị trường` | `Lãi / Lỗ (+/- %)` | `Tỷ trọng (%)` | `Hành động (Sửa/Xóa)`.
  - Hiển thị dòng trạng thái nhỏ: `"Cập nhật giá lần cuối: DD/MM/YYYY HH:mm"` kèm nút `"Cập nhật giá ngay"`.

### 5.5. Trang Tổng quan Dashboard (`/`)
- Tự động kích hoạt kiểm tra đồng bộ giá cổ phiếu theo ngày (non-blocking) để không làm chậm tốc độ tải trang.
- **4 Thẻ KPI hàng đầu (theo tháng hiện tại):**
  1. `Thu nhập tháng này` (so sánh `%` với tháng trước).
  2. `Chi tiêu tháng này` (so sánh `%` với tháng trước).
  3. `Dòng tiền ròng tháng này` (`Thu - Chi`, kèm tỷ lệ tiết kiệm `%`).
  4. `Tổng giá trị Danh mục Cổ phiếu` (kèm tổng Lãi/Lỗ `%` và thời điểm cập nhật giá).
- **Khu vực Biểu đồ:**
  - **Biểu đồ cột (Bar Chart):** Thu nhập vs. Chi tiêu trong 6 tháng gần nhất.
  - **Biểu đồ tròn (Donut Chart):** Cơ cấu chi tiêu theo danh mục trong tháng hiện tại.
- **Khu vực Tiện ích nhanh phía dưới:**
  - *Cột trái:* **Phí dịch vụ & Hóa đơn sắp đến hạn** (tối đa 5 khoản gần nhất kèm nút `"Đã thanh toán"` nhanh).
  - *Cột phải:* **Top Cổ phiếu nắm giữ** (tỷ trọng và biến động giá đóng cửa gần nhất) + **5 Giao dịch gần đây**.

### 5.6. Trang Cài đặt & Sao lưu (`/settings`)
- Chọn đồng tiền hiển thị chính (`VND` hoặc `USD`).
- Cấu hình tỷ giá `1 USD = ? VND` (Tự động cập nhật mỗi ngày qua `USDVND=X` hoặc Nhập cố định thủ công).
- Quản lý Danh mục tùy chỉnh: Thêm danh mục Thu/Chi mới, đổi màu/icon (không cho xóa danh mục đang có giao dịch gắn kèm).
- Xuất dữ liệu: tải toàn bộ dữ liệu ra file `JSON` (backup toàn phần) và xuất giao dịch ra `CSV` (BOM UTF-8 `\uFEFF` để Excel không lỗi font Tiếng Việt).

---

## 6. Yêu cầu Giao diện & UX

- Giao diện sạch sẽ, hiện đại, hỗ trợ cả **Light Mode** và **Dark Mode**.
- Responsive hoàn chỉnh trên Desktop (Sidebar cố định bên trái) và Mobile (Drawer/Sheet menu).
- Ô nhập tiền tệ hiển thị phân cách hàng nghìn / preview bằng chữ để tránh nhập nhầm số `0` (đặc biệt với `VND`).
- Mọi danh sách rỗng (Empty State) đều có icon minh họa và nút CTA.
- Không dùng `alert()` hay `confirm()` mặc định; dùng `Dialog` / `AlertDialog` và `Sonner` (toast).

---

## 7. Kế hoạch Triển khai & Kiểm thử

Thực hiện lần lượt 4 bước; sau mỗi bước chạy `npx tsc --noEmit`:

1. **Khởi tạo Dự án, Prisma SQLite & Khung Giao diện** — Next.js, dependencies, shadcn/ui, schema + seed, Layout + Sidebar 5 trang + Dark/Light mode.
2. **Module Thu nhập, Chi tiêu & Phí Định kỳ** — `currency.ts`, `validations.ts`, actions, trang `/transactions`, `/subscriptions`.
3. **Module Danh mục Cổ phiếu & Đồng bộ Giá** — `stock-service.ts`, `/api/stocks/sync`, `portfolio.actions.ts`, trang `/portfolio`.
4. **Dashboard, Cài đặt & Hoàn thiện** — trang `/`, `/settings`, `npm run build` thành công, `README.md`.
