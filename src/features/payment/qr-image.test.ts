// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { canvasToPng, QR_FILE_NAME, savePng, type SaveEnvironment } from './qr-image'

const png = new Blob(['png'], { type: 'image/png' })

function environment(overrides: Partial<SaveEnvironment> = {}): SaveEnvironment {
  return {
    prefersShare: false,
    createObjectURL: vi.fn(() => 'blob:test'),
    revokeObjectURL: vi.fn(),
    download: vi.fn(),
    ...overrides,
  }
}

describe('savePng', () => {
  it('máy tính: tải xuống với tên cố định, không có nội dung QR trong tên', async () => {
    const env = environment()
    expect(await savePng(png, env)).toBe('downloaded')
    expect(env.download).toHaveBeenCalledWith('blob:test', QR_FILE_NAME)
    expect(QR_FILE_NAME).toBe('vietqr.png')
  })

  it('thu hồi địa chỉ tạm sau khi tải', async () => {
    vi.useFakeTimers()
    const env = environment()
    await savePng(png, env)
    expect(env.revokeObjectURL).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1000)
    expect(env.revokeObjectURL).toHaveBeenCalledWith('blob:test')
    vi.useRealTimers()
  })

  it('điện thoại có thể chia sẻ tệp: chia sẻ, không tải', async () => {
    const share = vi.fn(async () => undefined)
    const env = environment({ prefersShare: true, share, canShare: () => true })
    expect(await savePng(png, env)).toBe('shared')
    expect(env.download).not.toHaveBeenCalled()
  })

  it('máy tính dù trình duyệt biết chia sẻ tệp: vẫn tải xuống', async () => {
    const share = vi.fn()
    const env = environment({ prefersShare: false, share, canShare: () => true })
    expect(await savePng(png, env)).toBe('downloaded')
    expect(share).not.toHaveBeenCalled()
  })

  it('đóng bảng chia sẻ (AbortError) là hủy, không tải thêm', async () => {
    const share = vi.fn(async () => {
      throw new DOMException('x', 'AbortError')
    })
    const env = environment({ prefersShare: true, share, canShare: () => true })
    expect(await savePng(png, env)).toBe('cancelled')
    expect(env.download).not.toHaveBeenCalled()
  })

  it('chia sẻ lỗi khác thì rơi về tải xuống', async () => {
    const share = vi.fn(async () => {
      throw new DOMException('x', 'NotAllowedError')
    })
    const env = environment({ prefersShare: true, share, canShare: () => true })
    expect(await savePng(png, env)).toBe('downloaded')
  })

  it('tải xuống ném lỗi thì báo failed, vẫn thu hồi địa chỉ', async () => {
    vi.useFakeTimers()
    const env = environment({
      download: vi.fn(() => {
        throw new Error('blocked')
      }),
    })
    expect(await savePng(png, env)).toBe('failed')
    await vi.advanceTimersByTimeAsync(1000)
    expect(env.revokeObjectURL).toHaveBeenCalled()
    vi.useRealTimers()
  })
})

describe('canvasToPng', () => {
  it('trả blob hoặc undefined, không ném lỗi', async () => {
    const ok = { toBlob: (cb: BlobCallback) => cb(png) } as unknown as HTMLCanvasElement
    const empty = { toBlob: (cb: BlobCallback) => cb(null) } as unknown as HTMLCanvasElement
    const broken = {
      toBlob: () => {
        throw new Error('tainted')
      },
    } as unknown as HTMLCanvasElement
    expect(await canvasToPng(ok)).toBe(png)
    expect(await canvasToPng(empty)).toBeUndefined()
    expect(await canvasToPng(broken)).toBeUndefined()
  })
})
