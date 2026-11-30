import type messages from '../../messages/vi.json'
import type { routing } from '../i18n/routing'

// Khóa bản dịch có kiểu: gõ sai khóa làm `pnpm typecheck` thất bại. Bản dịch `vi` là nguồn kiểu.
declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number]
    Messages: typeof messages
  }
}
