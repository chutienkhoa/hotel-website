import { describe, expect, it } from 'vitest'

// F11-RES-4, B-5 (PO duyệt 2026-12-07): cache ảnh đã tối ưu trên đĩa có trần cố định, không phụ thuộc dung lượng
// đĩa trống. Đọc cấu hình thật mà Next.js nạp.
const MAX_DISK_CACHE_BYTES = 256_000_000

async function images() {
  const { default: config } = await import('../../../next.config')
  const resolved = config('phase-production-build')
  return resolved.images
}

describe('next.config: trần cache ảnh', () => {
  it('đặt trần đĩa đúng 256 MB (LRU của Next.js bỏ mục dùng lâu nhất khi vượt)', async () => {
    expect((await images())?.maximumDiskCacheSize).toBe(MAX_DISK_CACHE_BYTES)
  })

  it('không mở rộng nguồn ảnh: vẫn chỉ bốn mẫu cục bộ, không remotePatterns', async () => {
    const config = await images()
    expect(config?.remotePatterns).toBeUndefined()
    expect(config?.localPatterns?.map((pattern) => pattern.pathname)).toEqual([
      '/media/room-types/**',
      '/media/gallery/**',
      '/instance/**',
      '/images/**',
    ])
  })
})
