<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Tổng quan dự án

Ứng dụng web quản lý tài chính cá nhân chạy cục bộ (**local-first**, một người dùng, không đăng nhập): ghi chép thu/chi theo danh mục, quản lý phí định kỳ, theo dõi danh mục cổ phiếu (Mỹ & Việt Nam `.VN` qua Yahoo Finance) và xuất JSON/CSV. Đặc tả chi tiết xem tại `SPEC.md`.

- **Stack**: Next.js 16 (App Router, Turbopack), React 19, TypeScript (`strict`), Tailwind CSS 4, shadcn/ui (`radix-nova`, `lucide-react`), Prisma 6 + SQLite (`prisma/finance.db`), Zod 4, React Hook Form, Recharts, `yahoo-finance2`, `date-fns`.

## Cấu trúc thư mục

- `src/app/` — Các trang App Router (`/`, `/transactions`, `/subscriptions`, `/portfolio`, `/settings`) và Route Handlers (`api/export`, `api/stocks/sync`).
- `src/actions/` — Server Actions (`*.actions.ts`) cho toàn bộ thao tác ghi/xóa DB.
- `src/components/` — Component chia theo domain (`dashboard/`, `transactions/`, `subscriptions/`, `portfolio/`, `settings/`, `layout/`, `shared/`) và primitive của shadcn trong `ui/`.
- `src/lib/` — Logic dùng chung: `prisma.ts`, `queries.ts`, `stock-service.ts`, `validations.ts`, `action-result.ts`, `currency.ts`, `dates.ts`, `portfolio-calc.ts`, `settings.ts`, `utils.ts`.
- `prisma/` — `schema.prisma`, `seed.ts` (idempotent) và file SQLite `finance.db`.

## Lệnh chạy & kiểm tra

Căn cứ từ `package.json`:

- **Khởi tạo DB lần đầu**: sao chép `.env.example` → `.env` (`DATABASE_URL="file:./finance.db"`), sau đó chạy `npm run db:push` và `npm run db:seed` (`postinstall` tự chạy `prisma generate`).
- **Phát triển / Production**: `npm run dev` | `npm run build` | `npm start`.
- **Kiểm tra trước khi hoàn tất**:
  - `npm run typecheck` (`next typegen && tsc --noEmit`)
  - `npm run lint` (`eslint`)
- **Automated tests**: Repo hiện **chưa có** test runner hay bộ test. Dùng `typecheck`, `lint` (và `build` khi thay đổi route/config) để xác minh.

## Quy ước code

- **Imports & TS**: Dùng alias `@/*` → `./src/*`; giữ TypeScript `strict: true` sạch lỗi.
- **Server / Client boundary**:
  - Trang đọc SQLite dùng dynamic rendering với `await connection()` từ `next/server`.
  - Module chỉ chạy trên server (như `queries.ts`, `stock-service.ts`) phải có `import "server-only"`.
  - Chuyển `Date` sang ISO string trước khi truyền sang Client Components (theo pattern `serialize*` trong `src/lib/queries.ts`).
- **Server Actions & Validation**:
  - Đặt trong `src/actions/*.actions.ts` với `"use server"`.
  - Validate đầu vào bằng schema Zod 4 trong `src/lib/validations.ts`.
  - Trả về `ActionResult<T>` qua `ok()` / `fail()` (`src/lib/action-result.ts`) và gọi `revalidatePath("/", "layout")` sau khi thay đổi DB.
- **API & tích hợp ngoài**: Route Handlers (`src/app/api/`) dùng cho export file và sync giá cổ phiếu; giữ `yahoo-finance2` trong `serverExternalPackages` ở `next.config.ts`.
- **UI & ngôn ngữ**: Toàn bộ nhãn UI, thông báo lỗi validation và toast viết bằng **tiếng Việt**; ưu tiên tái sử dụng component trong `src/components/ui/` và `src/components/shared/`.
