import { expect, type Page } from '@playwright/test'

// Logo ngân hàng trong hướng dẫn chuyển khoản (PMS-WEB-03): đọc trạng thái hiển thị của ô logo đầu tiên trong `main`.

/** Ô logo: mã đang hiện (`generic` khi là biểu tượng chung), ảnh đã tải, cỡ ô, logo trước tên và căn giữa với tên. */
export function bankLogoState(page: Page) {
  return page.evaluate(() => {
    const boxes = document.querySelectorAll<HTMLElement>('main [data-bank-logo]')
    const box = boxes[0]
    const image = box?.querySelector('img')
    const name = box?.nextElementSibling
    if (!box || !image || !name) return undefined
    const logo = box.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(name)
    const lines = [...range.getClientRects()]
    const first = lines[0]!
    return {
      count: boxes.length,
      code: box.getAttribute('data-bank-logo'),
      loaded: image.complete && image.naturalWidth > 0,
      sameOrigin: new URL(image.src).origin === window.location.origin,
      fit: getComputedStyle(image).objectFit,
      width: Math.round(logo.width),
      height: Math.round(logo.height),
      beforeName: logo.right <= name.getBoundingClientRect().left,
      nameLines: new Set(lines.map((line) => Math.round(line.top))).size,
      centerOffset: Math.abs((logo.top + logo.bottom) / 2 - (first.top + first.bottom) / 2),
    }
  })
}

/** Logo đúng mã, tải từ cùng origin, ô 56 × 28 px `contain`, đứng trước tên một dòng và căn giữa theo chiều dọc. */
export async function expectBankLogo(page: Page, code: string) {
  await expect(page.locator(`main [data-bank-logo="${code}"]`)).toHaveCount(1)
  await expect
    .poll(async () => (await bankLogoState(page))?.loaded, { message: `ảnh logo ${code}` })
    .toBe(true)
  const state = await bankLogoState(page)
  expect(state).toMatchObject({
    count: 1,
    code,
    sameOrigin: true,
    fit: 'contain',
    width: 56,
    height: 28,
    beforeName: true,
    nameLines: 1,
  })
  expect(state!.centerOffset).toBeLessThanOrEqual(1)
}
