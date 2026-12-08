// Nạp bằng `node --import` vào server E2E: Siteverify giả, để E2E không phụ thuộc Cloudflare.
import { installTurnstileFake } from './turnstile-fake.mjs'

installTurnstileFake()
