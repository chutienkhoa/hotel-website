// Giải mã ảnh QR đã lưu từ nút "Lưu ảnh QR" (PMS-WEB-03 M5B). `jsqr` chỉ chạy ở test. Ảnh PNG được vẽ lại trên một
// trang trắng riêng (không dính CSP của website) để lấy điểm ảnh, rồi giải mã NGAY TRONG trang đó: chỉ chuỗi kết quả
// đi qua cầu nối của trình duyệt. (Trước đây mảng điểm ảnh `Array.from(...)` được chuyển sang Node: ảnh vài trăm nghìn
// điểm, WebKit mất hơn 20 giây, đủ lâu để lần tự đọc trạng thái cọc thứ hai của trang gốc xảy ra giữa bài test.)
import type { BrowserContext, Download } from '@playwright/test'
import { readFileSync } from 'node:fs'

/** Chuỗi nằm trong ảnh PNG, hoặc `undefined` nếu không đọc được. Không chứng minh ứng dụng ngân hàng chấp nhận. */
export async function decodeDownloadedQr(
  context: BrowserContext,
  download: Download,
): Promise<string | undefined> {
  const path = await download.path()
  const base64 = readFileSync(path).toString('base64')
  const probe = await context.newPage()
  try {
    await probe.addScriptTag({ path: require.resolve('jsqr') })
    const decoded = await probe.evaluate(async (data) => {
      const picture = new Image()
      picture.src = `data:image/png;base64,${data}`
      await picture.decode()
      const canvas = document.createElement('canvas')
      canvas.width = picture.naturalWidth
      canvas.height = picture.naturalHeight
      const drawing = canvas.getContext('2d')!
      drawing.drawImage(picture, 0, 0)
      const pixels = drawing.getImageData(0, 0, canvas.width, canvas.height)
      const jsQR = (
        window as unknown as {
          jsQR: (d: Uint8ClampedArray, w: number, h: number) => { data: string } | null
        }
      ).jsQR
      return jsQR(pixels.data, canvas.width, canvas.height)?.data ?? null
    }, base64)
    return decoded ?? undefined
  } finally {
    await probe.close()
  }
}
