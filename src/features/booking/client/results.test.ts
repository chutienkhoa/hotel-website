import { describe, expect, it } from 'vitest'
import type { StayCriteria } from '../criteria'
import type { OfferedRoom } from '../view-model'
import { applyGuestChange, isStale, selectionFits, type Shown } from './results'

const room = (slug: string, capacity: number): OfferedRoom => ({
  slug,
  name: slug,
  capacity,
  soldOut: false,
  maxSelectable: 5,
  price: '1',
  nights: [],
})

const ROOMS = [room('single-room', 1), room('double-room', 2), room('family-room', 4)]
const STAY: StayCriteria = { checkIn: '2030-01-10', checkOut: '2030-01-12', adults: 2, children: 0 }
const shown = (stay: StayCriteria = STAY): Shown => ({
  stay,
  response: { status: 'ok', result: { stay, rooms: ROOMS } },
})
const single = [{ slug: 'single-room', quantity: 1 }]

describe('sức chứa của lựa chọn (ADR 006)', () => {
  it('người lớn cộng trẻ em không quá tổng sức chứa × số lượng của cả lựa chọn', () => {
    expect(selectionFits({ adults: 1, children: 0 }, single, ROOMS)).toBe(true)
    expect(selectionFits({ adults: 2, children: 0 }, single, ROOMS)).toBe(false)
    expect(selectionFits({ adults: 1, children: 1 }, single, ROOMS)).toBe(false)
    // 3 người lớn và 1 trẻ em vừa hai phòng đôi.
    expect(
      selectionFits({ adults: 3, children: 1 }, [{ slug: 'double-room', quantity: 2 }], ROOMS),
    ).toBe(true)
    expect(
      selectionFits(
        { adults: 4, children: 2 },
        [
          { slug: 'single-room', quantity: 2 },
          { slug: 'family-room', quantity: 1 },
        ],
        ROOMS,
      ),
    ).toBe(true)
    expect(
      selectionFits(
        { adults: 4, children: 3 },
        [
          { slug: 'single-room', quantity: 2 },
          { slug: 'family-room', quantity: 1 },
        ],
        ROOMS,
      ),
    ).toBe(false)
  })

  it('lựa chọn rỗng thì không có phòng phải chứa; phòng không có trong kết quả thì không đủ', () => {
    expect(selectionFits({ adults: 20, children: 20 }, [], ROOMS)).toBe(true)
    expect(selectionFits({ adults: 1, children: 0 }, [{ slug: 'gone', quantity: 1 }], ROOMS)).toBe(
      false,
    )
  })
})

describe('đổi số khách không cần tìm lại', () => {
  it('PO: 2 → 1 người lớn với 1 phòng đơn: áp dụng, giữ ngày, tóm tắt mang số khách mới', () => {
    const draft = { ...STAY, adults: 1 }
    const applied = applyGuestChange(draft, shown(), single, true)
    expect(applied?.stay).toEqual(draft)
    expect(applied?.response).toEqual({ status: 'ok', result: { stay: draft, rooms: ROOMS } })
    expect(isStale(draft, applied)).toBe(false)
  })

  it('tăng hoặc giảm trẻ em trong sức chứa thì áp dụng; vượt sức chứa thì phải tìm lại', () => {
    const double = [{ slug: 'double-room', quantity: 1 }]
    const base = shown({ ...STAY, adults: 1 })
    expect(applyGuestChange({ ...STAY, adults: 1, children: 1 }, base, double, true)).toBeDefined()
    expect(
      applyGuestChange({ ...STAY, adults: 1, children: 2 }, base, double, true),
    ).toBeUndefined()
    expect(
      applyGuestChange(
        { ...STAY, adults: 1 },
        shown({ ...STAY, adults: 1, children: 1 }),
        double,
        true,
      ),
    ).toBeDefined()
  })

  it('đổi ngày, tiêu chí sai, kết quả không phải ok hoặc không đổi gì thì không áp dụng', () => {
    const draft = { ...STAY, adults: 1 }
    expect(
      applyGuestChange({ ...draft, checkOut: '2030-01-13' }, shown(), single, true),
    ).toBeUndefined()
    expect(
      applyGuestChange({ ...draft, checkIn: '2030-01-11' }, shown(), single, true),
    ).toBeUndefined()
    expect(applyGuestChange(draft, shown(), single, false)).toBeUndefined()
    expect(applyGuestChange(draft, undefined, single, true)).toBeUndefined()
    expect(
      applyGuestChange(draft, { stay: STAY, response: { status: 'unavailable' } }, single, true),
    ).toBeUndefined()
    expect(applyGuestChange(STAY, shown(), single, true)).toBeUndefined()
  })

  it('nhiều loại phòng, nhiều phòng: theo tổng sức chứa; không sửa lựa chọn', () => {
    const selection = [
      { slug: 'single-room', quantity: 2 },
      { slug: 'double-room', quantity: 1 },
    ]
    expect(
      applyGuestChange({ ...STAY, adults: 3, children: 1 }, shown(), selection, true),
    ).toBeDefined()
    expect(
      applyGuestChange({ ...STAY, adults: 4, children: 1 }, shown(), selection, true),
    ).toBeUndefined()
    expect(selection).toEqual([
      { slug: 'single-room', quantity: 2 },
      { slug: 'double-room', quantity: 1 },
    ])
  })
})
