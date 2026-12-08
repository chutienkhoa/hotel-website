// Giá trị tổng hợp dùng riêng cho E2E. KHÔNG phải thông tin xác thực thật của PMS.
export const E2E_PORT = 3200
export const E2E_ORIGIN = `http://localhost:${E2E_PORT}`
export const MOCK_PMS_PORT = 3999
export const MOCK_PMS_ORIGIN = `http://127.0.0.1:${MOCK_PMS_PORT}`

// Khóa mẫu hợp lệ theo schema (đủ dài, đủ đa dạng, không chứa mẫu giữ chỗ). Dùng làm "chuỗi dò" khi quét rò rỉ.
export const SECRET_SENTINEL = 'kqzv7-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1-Sj0-E2E'

/** Bí mật Turnstile tổng hợp; đóng vai chuỗi dò khi quét rò rỉ. */
export const TURNSTILE_SECRET_SENTINEL = 'e2e-turnstile-secret-Hq7Wm2Zr9Kc4'

export const VALID_CONFIG_ENV = {
  PMS_ORIGIN: `http://localhost:${MOCK_PMS_PORT}`,
  PMS_PUBLIC_SERVICE_KEY: SECRET_SENTINEL,
  CANONICAL_ORIGIN: E2E_ORIGIN,
  ALLOWED_HOSTS: `localhost:${E2E_PORT}`,
  // E2E đóng vai reverse proxy: ca kiểm địa chỉ khách tự gửi header này (FE-06.1). Ca khác không gửi.
  TRUSTED_CLIENT_IP_HEADER: 'x-client-ip',
  // Bí mật tổng hợp cho E2E, không dùng ở môi trường thật.
  BOOKING_ATTEMPT_SECRET: 'Zr4-Nq8Wv2-Tk6Jm3-Hx9Pb5-Lc7Gd1-Sf0-ATTEMPT',
  // Tắt bộ nhớ nội dung (STG-WEB-BUG-03): mỗi ca đổi dữ liệu mock rồi mong thấy ngay. Bộ nhớ được kiểm ở test đơn vị.
  PMS_CONTENT_CACHE_TTL_SECONDS: '0',
  // Cặp khóa Turnstile tổng hợp; `api.js` và Siteverify đều giả lập trong E2E (FE-09 M4).
  TURNSTILE_SITE_KEY: 'e2e-turnstile-site-key-0001',
  TURNSTILE_SECRET_KEY: TURNSTILE_SECRET_SENTINEL,
} as const
