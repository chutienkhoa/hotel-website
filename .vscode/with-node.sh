#!/usr/bin/env bash
# Chạy một lệnh với đúng Node.js do dự án khóa (.nvmrc), không phụ thuộc Node mặc định của máy.
# Dùng cho VS Code Run & Debug: VS Code mở từ Dock không có nvm trong PATH nên không thể chỉ gọi `pnpm`.
#
#   .vscode/with-node.sh [--require-env] <lệnh> [đối số...]
#
# --require-env: kiểm tra có cấu hình cục bộ (.env.local hoặc .env, hoặc biến đã đặt) trước khi chạy, và in
#                hướng dẫn nếu thiếu. Script KHÔNG tạo hay ghi đè tệp môi trường, và KHÔNG bỏ qua việc kiểm tra
#                cấu hình của ứng dụng (src/lib/config).
# Không đổi alias mặc định của nvm và không sửa cấu hình hệ thống.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

require_env=0
if [ "${1:-}" = "--require-env" ]; then
  require_env=1
  shift
fi
[ "$#" -gt 0 ] || { echo "Thiếu lệnh cần chạy." >&2; exit 2; }

wanted="$(tr -d '[:space:]' < .nvmrc)"

use_nvm() {
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  [ -s "$NVM_DIR/nvm.sh" ] || return 1
  # --no-use: không tự kích hoạt bản mặc định; nvm use bên dưới đọc .nvmrc trong thư mục hiện tại.
  # shellcheck disable=SC1091
  . "$NVM_DIR/nvm.sh" --no-use
  nvm use >/dev/null
}

if ! use_nvm; then
  echo "Không dùng được nvm (NVM_DIR=${NVM_DIR:-$HOME/.nvm}); thử Node đang có trong PATH." >&2
fi

if ! command -v node >/dev/null 2>&1 || [ "$(node -v)" != "v$wanted" ]; then
  echo "Cần Node.js $wanted (khóa trong .nvmrc), hiện tại: $(node -v 2>/dev/null || echo 'không có Node')." >&2
  echo "Cài bằng:  nvm install $wanted   (chạy trong thư mục repo, sau đó mở lại VS Code nếu cần)." >&2
  exit 1
fi

if ! command -v pnpm >/dev/null 2>&1; then
  echo "Không tìm thấy pnpm trong Node $wanted. Cài pnpm theo README (mục Yêu cầu)." >&2
  exit 1
fi

if [ "$require_env" = 1 ]; then
  have_env=0
  for f in .env.local .env; do [ -f "$f" ] && have_env=1; done
  if [ "$have_env" = 0 ] && [ -z "${PMS_ORIGIN:-}${PMS_PUBLIC_SERVICE_KEY:-}${CANONICAL_ORIGIN:-}${ALLOWED_HOSTS:-}" ]; then
    cat >&2 <<MSG
Chưa có cấu hình cục bộ (.env.local). Thiết lập một lần:

  cp .env.example .env.local

rồi sửa .env.local (xem README, mục "Chạy và debug trong VS Code"):
  PMS_ORIGIN=http://localhost:3999
  PMS_PUBLIC_SERVICE_KEY=<khóa tổng hợp ≥ 32 ký tự, riêng cho máy bạn>
  CANONICAL_ORIGIN=http://localhost:3000
  ALLOWED_HOSTS=localhost:3000

Không dùng khóa PMS thật. Không commit .env.local.
MSG
    exit 1
  fi
fi

echo "[with-node] Node $(node -v), pnpm $(pnpm -v)" >&2
exec "$@"
