import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GENERIC_BANK_ICON } from '@/features/payment/bank-logos'
import { renderIntl } from '@/test/render'
import { BankName } from './BankName'

const box = (container: HTMLElement) => container.querySelector('[data-bank-logo]')!
// Trong Vitest ảnh import tĩnh là chuỗi URL; trong Next là StaticImageData.
const GENERIC_SRC: string =
  typeof GENERIC_BANK_ICON === 'string' ? GENERIC_BANK_ICON : GENERIC_BANK_ICON.src
const image = (container: HTMLElement) => box(container).querySelector('img')!

describe('BankName (logo ngân hàng)', () => {
  it('mã có logo: logo trước tên, cùng hàng, ô 56 × 28, object-contain, alt rỗng', () => {
    const { container } = renderIntl(<BankName name="Vietcombank" code="VCB" />)
    expect(box(container).getAttribute('data-bank-logo')).toBe('VCB')
    expect(box(container).className).toContain('h-7')
    expect(box(container).className).toContain('w-14')
    expect(image(container).getAttribute('alt')).toBe('')
    expect(image(container).className).toContain('object-contain')
    expect(image(container).getAttribute('src')).toContain('VCB')
    // Logo đứng trước tên trong cùng một khối.
    const row = box(container).parentElement!
    expect(row.firstElementChild).toBe(box(container))
    expect(row.textContent).toBe('Vietcombank')
    expect(screen.getByText('Vietcombank')).toBeTruthy()
  })

  it.each([
    ['không có mã', undefined],
    ['mã lạ', 'UNKNOWN'],
    ['tên hiển thị thay cho mã', 'Vietcombank'],
  ])('%s: biểu tượng chung, tên PMS giữ nguyên', (_name, code) => {
    const { container } = renderIntl(<BankName name="Ngân hàng Ví dụ" code={code} />)
    expect(box(container).getAttribute('data-bank-logo')).toBe('generic')
    expect(image(container).getAttribute('src')).toBe(GENERIC_SRC)
    expect(screen.getByText('Ngân hàng Ví dụ')).toBeTruthy()
  })

  it('ảnh logo lỗi: đổi sang biểu tượng chung', () => {
    const { container } = renderIntl(<BankName name="VietinBank" code="ICB" />)
    fireEvent.error(image(container))
    expect(box(container).getAttribute('data-bank-logo')).toBe('generic')
    expect(image(container).getAttribute('src')).toBe(GENERIC_SRC)
    expect(screen.getByText('VietinBank')).toBeTruthy()
  })
})
