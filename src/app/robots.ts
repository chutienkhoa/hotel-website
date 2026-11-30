import type { MetadataRoute } from 'next'
import { getServerConfig } from '@/lib/config/server'

export const dynamic = 'force-dynamic'

/**
 * Trang `noindex` KHÔNG bị `Disallow`: crawler phải đọc được thẻ hoặc header. Bảo vệ staging là kiểm soát
 * truy cập (FE-11), không phải tệp này.
 */
export default function robots(): MetadataRoute.Robots {
  const { canonicalOrigin } = getServerConfig()
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: new URL('/sitemap.xml', canonicalOrigin).href,
  }
}
