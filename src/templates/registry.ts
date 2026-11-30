import { modernTropical } from './modern-tropical'
import type { TemplateModule } from './types'

const TEMPLATES: ReadonlyMap<string, TemplateModule> = new Map([
  [modernTropical.code, modernTropical],
])

/**
 * Mã template từ PMS → module tĩnh. Mã không hỗ trợ dùng Modern Tropical và ghi cảnh báo vận hành
 * (mã được lọc trước khi ghi log).
 */
export function resolveTemplate(code?: string): TemplateModule {
  if (code === undefined) return modernTropical
  const template = TEMPLATES.get(code)
  if (template) return template
  const safe = code.replace(/[^A-Za-z0-9._-]/g, '?').slice(0, 64)
  console.warn(JSON.stringify({ event: 'template.fallback', requested: safe }))
  return modernTropical
}
