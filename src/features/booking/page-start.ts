import 'server-only'
import type { AppLocale } from '@/i18n/messages'
import { hasErrors, type SearchRead } from './criteria'
import type { ResultsStart } from './client/use-booking-results'
import { loadSearch } from './load-search'
import type { RoomExtras } from './view-model'

/**
 * Dữ liệu trang kết quả cho một lần server dựng. Đặt phòng đóng hoặc tiêu chí sai: không gọi tìm (AC-F6-02, 11).
 */
export async function loadResultsPage(
  read: Exclude<SearchRead, { kind: 'none' }>,
  locale: AppLocale,
  open: boolean,
): Promise<{ start: ResultsStart; extras: RoomExtras }> {
  const base: ResultsStart = {
    locale,
    renderId: crypto.randomUUID(),
    open,
    stay: read.stay,
    errors: read.kind === 'invalid' && hasErrors(read.errors) ? read.errors : {},
    selection: read.selection,
  }
  if (!open || read.kind === 'invalid') return { start: base, extras: {} }
  const { state, extras } = await loadSearch(read.stay, locale)
  return { start: { ...base, response: state }, extras }
}
