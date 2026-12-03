// Chỉ cho test: biến SVG do `qrcode.react` dựng thành điểm ảnh và giải mã bằng `jsqr`, để kiểm vòng tròn "chuỗi → hình
// đang hiển thị → chuỗi". `jsqr` là devDependency, không bao giờ được import ở mã chạy thật (`hygiene.test.ts` canh).
import jsQR from 'jsqr'

const SCALE = 8

/** Điểm ảnh RGBA của SVG QR: nền trắng, các ô đen vẽ theo lệnh `M x y h w v h h -w z` của thư viện. */
export function rasterizeQrSvg(svg: Element): {
  data: Uint8ClampedArray
  width: number
  height: number
} {
  const viewBox = svg.getAttribute('viewBox')?.split(' ').map(Number)
  const size = viewBox?.[2]
  if (!size || !Number.isInteger(size)) throw new Error('SVG QR không có viewBox nguyên')
  const side = size * SCALE
  const data = new Uint8ClampedArray(side * side * 4).fill(255)
  const path = svg.querySelector('path[fill="black"]')?.getAttribute('d') ?? ''
  const cell = /M(\d+)[ ,](\d+)\s*h(\d+)v1H\d+z/g
  let found = 0
  for (const match of path.matchAll(cell)) {
    const [x, y, run] = [Number(match[1]), Number(match[2]), Number(match[3])]
    for (let row = y * SCALE; row < (y + 1) * SCALE; row += 1) {
      for (let column = x * SCALE; column < (x + run) * SCALE; column += 1) {
        const at = (row * side + column) * 4
        data[at] = data[at + 1] = data[at + 2] = 0
      }
    }
    found += 1
  }
  if (found === 0) throw new Error('SVG QR không có ô đen nào')
  return { data, width: side, height: side }
}

/** Giải mã điểm ảnh RGBA; `undefined` nếu không đọc được. */
export function decodeQr(image: {
  data: Uint8ClampedArray
  width: number
  height: number
}): string | undefined {
  return jsQR(image.data, image.width, image.height)?.data
}
