import { describe, expect, it } from 'vitest'
import {
  earliestStayErrors,
  quantityOf,
  readSearch,
  readSelection,
  roomDetailPath,
  searchQuery,
  validateStay,
  type StayCriteria,
} from './criteria'
import { addDays, earliestCheckIn, formatDate, isIsoDate, nightsBetween } from './dates'
import { isDayDisabled, pickDate, picksSomething } from './pick'

const EARLIEST = '2026-11-30'
const stay: StayCriteria = {
  checkIn: '2026-12-01',
  checkOut: '2026-12-04',
  adults: 2,
  children: 0,
}
const query = 'checkIn=2026-12-01&checkOut=2026-12-04&adults=2&children=0'
const read = (text: string) => readSearch(new URLSearchParams(text), EARLIEST)

describe('ngày lưu trú (TP6-04)', () => {
  it('chỉ nhận ngày có thật đúng dạng', () => {
    for (const value of ['2026-12-01', '2028-02-29']) expect(isIsoDate(value), value).toBe(true)
    for (const value of ['2026-02-29', '2026-13-01', '2026-12-1', '01/12/2026', '', '0099-01-01']) {
      expect(isIsoDate(value), value).toBe(false)
    }
  })

  it('cộng ngày, đếm đêm không phụ thuộc đổi giờ mùa', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(nightsBetween('2026-03-28', '2026-03-30')).toBe(2)
    expect(nightsBetween('2026-10-24', '2026-11-02')).toBe(9)
    expect(nightsBetween('2026-12-04', '2026-12-01')).toBe(-3)
  })

  it('ngày nhận sớm nhất là ngày UTC hôm qua', () => {
    expect(earliestCheckIn(new Date('2026-12-01T23:59:59Z'))).toBe('2026-11-30')
    expect(earliestCheckIn(new Date('2027-01-01T00:00:00Z'))).toBe('2026-12-31')
  })

  it('định dạng theo ngôn ngữ, giống nhau ở mọi múi giờ', () => {
    expect(formatDate('2026-12-01', 'vi', 'full')).toBe('Th 3, 01/12/2026')
    expect(formatDate('2026-12-06', 'vi', 'short')).toBe('CN, 06/12')
    expect(formatDate('2026-12-01', 'vi', 'plain')).toBe('01/12/2026')
    expect(formatDate('2026-12-01', 'en', 'full')).toBe('Tue, 1 Dec 2026')
    expect(formatDate('2026-12-01', 'en', 'dayMonth')).toBe('1 Dec')
  })
})

describe('tiêu chí trên URL (TP6-01)', () => {
  it('không tham số tiêu chí: trang danh mục, kể cả có tham số lạ', () => {
    expect(read('')).toEqual({ kind: 'none' })
    expect(read('utm=x&room=a:1')).toEqual({ kind: 'none' })
  })

  it('hợp lệ: đọc đủ, bỏ tham số lạ; nhận cả searchParams của Next', () => {
    expect(read(`${query}&utm=x`)).toEqual({
      kind: 'valid',
      stay,
      selection: { lines: [], dropped: false },
    })
    expect(
      readSearch(
        { checkIn: '2026-12-01', checkOut: '2026-12-04', adults: '2', children: '0' },
        EARLIEST,
      ),
    ).toMatchObject({ kind: 'valid', stay })
  })

  it.each([
    ['checkOut=2026-12-04&adults=2&children=0', { checkIn: 'required' }],
    ['checkIn=2026-12-01&adults=2&children=0', { checkOut: 'required' }],
    ['checkIn=2026-12-01&checkOut=2026-12-04&children=0', { adults: 'required' }],
    ['checkIn=2026-12-01&checkOut=2026-12-04&adults=2', { children: 'required' }],
    ['checkIn=2026-02-30&checkOut=2026-12-04&adults=2&children=0', { checkIn: 'invalid' }],
    ['checkIn=2026-11-29&checkOut=2026-12-04&adults=2&children=0', { checkIn: 'past' }],
    ['checkIn=2026-12-04&checkOut=2026-12-04&adults=2&children=0', { checkOut: 'order' }],
    ['checkIn=2026-12-01&checkOut=2027-12-03&adults=2&children=0', { checkOut: 'tooLong' }],
    ['checkIn=2026-12-01&checkOut=2026-12-04&adults=0&children=0', { adults: 'outOfRange' }],
    ['checkIn=2026-12-01&checkOut=2026-12-04&adults=21&children=0', { adults: 'outOfRange' }],
    ['checkIn=2026-12-01&checkOut=2026-12-04&adults=2&children=21', { children: 'outOfRange' }],
    ['checkIn=2026-12-01&checkOut=2026-12-04&adults=a&children=0', { adults: 'invalid' }],
    [`${query}&checkIn=2026-12-02`, { checkIn: 'required' }],
  ])('sai: %s', (text, errors) => {
    expect(read(text)).toMatchObject({ kind: 'invalid', errors })
  })

  it('đúng giới hạn thì hợp lệ: 366 đêm, ngày UTC hôm qua, 20 khách', () => {
    expect(
      validateStay(
        { checkIn: EARLIEST, checkOut: addDays(EARLIEST, 366), adults: 20, children: 20 },
        EARLIEST,
      ),
    ).toEqual({})
    expect(earliestStayErrors(stay, new Date('2026-12-01T00:00:00Z'))).toBeUndefined()
  })
})

describe('lựa chọn trên URL (TP6-02)', () => {
  const selection = (text: string) => readSelection(new URLSearchParams(text))

  it('đọc nhiều loại phòng, ghi lại đúng chuỗi', () => {
    const lines = [
      { slug: 'double-room', quantity: 1 },
      { slug: 'family-room', quantity: 2 },
    ]
    expect(selection('room=double-room:1&room=family-room:2')).toEqual({ lines, dropped: false })
    expect(searchQuery(stay, lines)).toBe(`${query}&room=double-room:1&room=family-room:2`)
    expect(read(searchQuery(stay, lines))).toMatchObject({ kind: 'valid', selection: { lines } })
  })

  it('bỏ mục sai dạng, slug trùng, số 0 hoặc quá 20 và báo lại', () => {
    for (const entry of ['a', 'a:0', 'a:21', 'a:1:2', 'A:1', 'a_b:1', ':1', 'a:x']) {
      expect(selection(`room=${entry}`), entry).toEqual({ lines: [], dropped: true })
    }
    expect(selection('room=a:1&room=a:2')).toEqual({
      lines: [{ slug: 'a', quantity: 1 }],
      dropped: true,
    })
    const many = Array.from({ length: 21 }, (_, index) => `room=r${index}:1`).join('&')
    expect(selection(many).lines).toHaveLength(20)
  })

  it('chuỗi ghi bỏ ngày rỗng và dòng số lượng 0', () => {
    expect(searchQuery({ ...stay, checkIn: '', checkOut: '' }, [{ slug: 'a', quantity: 0 }])).toBe(
      'adults=2&children=0',
    )
  })
})

describe('số lượng mang sang chi tiết phòng (STG-WEB-BUG-04)', () => {
  const from = (text: string, slug = 'single-room') => quantityOf(new URLSearchParams(text), slug)

  it('link chi tiết mang số lượng đang chọn, đọc lại đúng', () => {
    for (const quantity of [1, 2, 3, 20]) {
      const [, text = ''] = roomDetailPath('single-room', quantity).split('?')
      expect(from(text), String(quantity)).toBe(quantity)
    }
  })

  it('chưa chọn (0) thì link không có tham số: vào thẳng chi tiết cũng vậy', () => {
    expect(roomDetailPath('single-room', 0)).toBe('/rooms/single-room')
    expect(from('')).toBe(0)
  })

  it('chỉ lấy đúng loại phòng đang xem, bỏ giá trị sai', () => {
    expect(from('room=double-room:2&room=single-room:3')).toBe(3)
    expect(from('room=double-room:2')).toBe(0)
    for (const entry of ['single-room:0', 'single-room:21', 'single-room:x', 'single-room:1:2']) {
      expect(from(`room=${entry}`), entry).toBe(0)
    }
  })
})

describe('chọn ngày (S2)', () => {
  const empty = { checkIn: '', checkOut: '' }

  it('chọn ngày nhận rồi chuyển sang ngày trả', () => {
    const first = pickDate(empty, 'checkIn', '2026-12-01')
    expect(first).toEqual({ dates: { checkIn: '2026-12-01', checkOut: '' }, active: 'checkOut' })
    expect(pickDate(first.dates, first.active, '2026-12-04').dates).toEqual({
      checkIn: '2026-12-01',
      checkOut: '2026-12-04',
    })
  })

  it('đổi ngày nhận: giữ ngày trả còn hợp lệ, xóa ngày trả không còn hợp lệ', () => {
    const chosen = { checkIn: '2026-12-01', checkOut: '2026-12-04' }
    expect(pickDate(chosen, 'checkIn', '2026-12-02').dates.checkOut).toBe('2026-12-04')
    expect(pickDate(chosen, 'checkIn', '2026-12-04').dates.checkOut).toBe('')
    expect(pickDate(chosen, 'checkIn', '2025-11-01').dates.checkOut).toBe('')
  })

  it('chưa có ngày nhận thì ngày bấm là ngày nhận', () => {
    expect(pickDate(empty, 'checkOut', '2026-12-04').dates.checkIn).toBe('2026-12-04')
  })

  it('Enter chỉ còn là "Xong" khi bấm ngày đó không đổi gì', () => {
    const both = { checkIn: '2026-12-01', checkOut: '2026-12-04' }
    const only = { checkIn: '2026-12-01', checkOut: '' }
    const picks = (stay: typeof both, active: 'checkIn' | 'checkOut', iso: string) =>
      picksSomething(stay, active, iso, EARLIEST)
    expect(picks(empty, 'checkIn', '2026-12-01')).toBe(true)
    // Ngày nhận đã chọn: sang chọn ngày trả là có đổi.
    expect(picks(both, 'checkIn', '2026-12-01')).toBe(true)
    expect(picks(only, 'checkOut', '2026-12-04')).toBe(true)
    expect(picks(both, 'checkOut', '2026-12-05')).toBe(true)
    expect(picks(both, 'checkOut', '2026-12-04')).toBe(false)
    expect(picks(only, 'checkOut', '2026-12-01')).toBe(false)
    expect(picks(empty, 'checkIn', '2026-11-29')).toBe(false)
  })

  it('ngày không chọn được', () => {
    const chosen = { checkIn: '2026-12-01', checkOut: '' }
    expect(isDayDisabled('2026-11-29', empty, 'checkIn', EARLIEST)).toBe(true)
    expect(isDayDisabled(EARLIEST, empty, 'checkIn', EARLIEST)).toBe(false)
    expect(isDayDisabled('2026-12-01', chosen, 'checkOut', EARLIEST)).toBe(true)
    expect(isDayDisabled('2026-12-02', chosen, 'checkOut', EARLIEST)).toBe(false)
    expect(isDayDisabled(addDays('2026-12-01', 366), chosen, 'checkOut', EARLIEST)).toBe(false)
    expect(isDayDisabled(addDays('2026-12-01', 367), chosen, 'checkOut', EARLIEST)).toBe(true)
    expect(isDayDisabled('2026-12-01', chosen, 'checkIn', EARLIEST)).toBe(false)
  })
})
