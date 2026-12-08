// @vitest-environment node
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BANK_LOGO_CODES, bankLogo, GENERIC_BANK_ICON } from './bank-logos'

const DIR = join(__dirname, 'bank-logos')

describe('logo ngân hàng (PMS-WEB-03)', () => {
  it('bảng mã khớp đúng các tệp PNG trong thư mục (48 ngân hàng chọn được của PMS)', () => {
    const files = readdirSync(DIR)
      .filter((file) => file.endsWith('.png'))
      .map((file) => file.replace(/\.png$/, ''))
      .sort()
    expect([...BANK_LOGO_CODES].sort()).toEqual(files)
    expect(files).toHaveLength(48)
  })

  it('mọi tệp khớp checksum ghi lúc chép từ PMS (không sửa, không vẽ lại)', () => {
    const lines = readFileSync(join(DIR, 'PROVENANCE.sha256'), 'utf8').trim().split('\n')
    const recorded = new Map(
      lines.map((line) => {
        const [hash, file] = line.split(/\s+/)
        return [file, hash]
      }),
    )
    const shipped = readdirSync(DIR).filter((file) => /\.(png|svg|txt)$/.test(file))
    expect([...recorded.keys()].sort()).toEqual(shipped.sort())
    for (const file of shipped) {
      const hash = createHash('sha256')
        .update(readFileSync(join(DIR, file)))
        .digest('hex')
      expect(hash, file).toBe(recorded.get(file))
    }
  })

  it('ghi nguồn và hạn chế sử dụng đi kèm tệp', () => {
    const sources = readFileSync(join(DIR, 'SOURCES.txt'), 'utf8')
    expect(sources).toContain('api.vietqr.io')
    expect(sources).toContain('trademark')
  })

  it.each([
    ['MB', 'MBBank'],
    ['ACB', 'ACB'],
    ['VCB', 'Vietcombank'],
    ['TCB', 'Techcombank'],
  ])('mã danh mục %s (%s) có logo riêng, khác biểu tượng chung', (code) => {
    expect(bankLogo(code)).toBeDefined()
    expect(bankLogo(code)).not.toBe(GENERIC_BANK_ICON)
  })

  it('chỉ tra bảng: mã lạ, chữ thường, tên hiển thị, đường dẫn, khóa của Object đều không có logo', () => {
    expect(bankLogo('VCB')).toBeDefined()
    expect(bankLogo('ICB')).toBeDefined()
    for (const code of [
      undefined,
      '',
      'vcb',
      'Vietcombank',
      '970436',
      '../VCB',
      'VCB.png',
      '__proto__',
      'constructor',
      'toString',
      'UNKNOWN',
    ]) {
      expect(bankLogo(code), String(code)).toBeUndefined()
    }
    expect(GENERIC_BANK_ICON).toBeTruthy()
  })
})
