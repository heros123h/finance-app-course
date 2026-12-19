import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ứng dụng local-first đọc dữ liệu từ SQLite mỗi request → dùng mô hình dynamic truyền thống.
  serverExternalPackages: ["yahoo-finance2"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
