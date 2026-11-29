import 'server-only'
import type { SiteConfigLocalized } from '../contract/generated/site-config-localized'
import type { ContentLocale, PmsRequestContext, PmsResult } from '../result'
import { publishedRead } from './published'

const read = publishedRead('getSiteConfig', 'site-config-localized', () => ({}))

/** `GET /site-config?locale=`. Chưa xuất bản: `pms-error` `NOT_FOUND`. `cancellationPolicy` có thể là `null`. */
export function getSiteConfig(
  locale: ContentLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<SiteConfigLocalized>> {
  return read(locale, '', context)
}
