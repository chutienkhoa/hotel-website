// Giải mã ảnh QR đã lưu từ nút "Lưu ảnh QR" (PMS-WEB-03 M5B). `jsqr` chỉ chạy ở test. Ảnh PNG được vẽ lại trên một
// trang trắng riêng (không dính CSP của website) để lấy điểm ảnh, rồi giải mã ở Node.
import { readFileSync } from 'node:fs'
import type { BrowserContext, Download } from '@playwright/test'
import jsQR from 'jsqr'

/** Chuỗi nằm trong ảnh PNG, hoặc `undefined` nếu không đọc được. Không chứng minh ứng dụng ngân hàng chấp nhận. */
export async function decodeDownloadedQr(
  context: BrowserContext,
  download: Download,
): Promise<string | undefined> {
  const path = await download.path()
  const base64 = readFileSync(path).toString('base64')
  const probe = await context.newPage()
  try {
    const image = await probe.evaluate(async (data) => {
      const picture = new Image()
      picture.src = `data:image/png;base64,${data}`
      await picture.decode()
      const canvas = document.createElement('canvas')
      canvas.width = picture.naturalWidth
      canvas.height = picture.naturalHeight
      const drawing = canvas.getContext('2d')!
      drawing.drawImage(picture, 0, 0)
      const pixels = drawing.getImageData(0, 0, canvas.width, canvas.height)
      return { width: canvas.width, height: canvas.height, data: Array.from(pixels.data) }
    }, base64)
    return jsQR(Uint8ClampedArray.from(image.data), image.width, image.height)?.data
  } finally {
    await probe.close()
  }
}
