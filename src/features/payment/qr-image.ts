// Lưu ảnh QR cục bộ (PMS-WEB-03 M5A): canvas → PNG → chia sẻ (điện thoại) hoặc tải xuống. Không request mạng, không
// ghi payload ra log, không giữ ảnh sau khi xong. Tách khỏi thành phần để kiểm thử mà không cần canvas thật.

export const QR_FILE_NAME = 'vietqr.png'

export type SaveOutcome = 'shared' | 'downloaded' | 'cancelled' | 'failed'

export type SaveEnvironment = {
  /** Điện thoại hoặc máy tính bảng: ưu tiên bảng chia sẻ của hệ điều hành ("Lưu ảnh" vào thư viện). */
  prefersShare: boolean
  share?: (data: ShareData) => Promise<void>
  canShare?: (data: ShareData) => boolean
  createObjectURL: (blob: Blob) => string
  revokeObjectURL: (url: string) => void
  /** Kích hoạt tải xuống bằng một liên kết `download`. */
  download: (url: string, fileName: string) => void
}

/** PNG từ canvas, hoặc `undefined` khi trình duyệt không tạo được. */
export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob | undefined> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob ?? undefined), 'image/png')
    } catch {
      resolve(undefined)
    }
  })
}

/**
 * Lưu ảnh: trên điện thoại dùng bảng chia sẻ khi hệ điều hành cho chia sẻ tệp ảnh, ngược lại tải xuống. Khách đóng
 * bảng chia sẻ không phải lỗi. Mọi lỗi khác trả `failed`; giao diện báo chung, không lộ chi tiết.
 */
export async function savePng(blob: Blob, env: SaveEnvironment): Promise<SaveOutcome> {
  try {
    const file = new File([blob], QR_FILE_NAME, { type: 'image/png' })
    const data: ShareData = { files: [file] }
    if (env.prefersShare && env.share && env.canShare?.(data)) {
      try {
        await env.share(data)
        return 'shared'
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
        // Bảng chia sẻ không dùng được: rơi về tải xuống.
      }
    }
    const url = env.createObjectURL(blob)
    try {
      env.download(url, QR_FILE_NAME)
    } finally {
      // Trình duyệt đã nhận liên kết đồng bộ; thu hồi sau một nhịp để việc tải không bị cắt.
      setTimeout(() => env.revokeObjectURL(url), 1000)
    }
    return 'downloaded'
  } catch {
    return 'failed'
  }
}

/** Môi trường thật của trình duyệt. */
export function browserSaveEnvironment(): SaveEnvironment {
  const nav = typeof navigator === 'undefined' ? undefined : navigator
  return {
    prefersShare:
      typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true,
    share: nav?.share ? (data) => nav.share(data) : undefined,
    canShare: nav?.canShare ? (data) => nav.canShare(data) : undefined,
    createObjectURL: (blob) => URL.createObjectURL(blob),
    revokeObjectURL: (url) => URL.revokeObjectURL(url),
    download: (url, fileName) => {
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      link.rel = 'noopener'
      document.body.appendChild(link)
      link.click()
      link.remove()
    },
  }
}
