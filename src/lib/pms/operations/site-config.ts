import 'server-only'
import type { SiteConfig } from '../contract/generated/site-config'
import type { PmsRequestContext, PmsResult } from '../result'
import { publishedRead } from './published'

const read = publishedRead('getSiteConfig', 'site-config', () => ({}))

/** `GET /site-config`. Chưa xuất bản: `pms-error` `NOT_FOUND`. `cancellationPolicy` có thể là `null`. */
export function getSiteConfig(context?: PmsRequestContext): Promise<PmsResult<SiteConfig>> {
  return read('', context)
}
