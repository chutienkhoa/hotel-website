import { Link } from '@/i18n/navigation'
import { PalmMark } from './PalmMark'

// Chân trang dùng lockup nhỏ hơn header, như mockup.
const SIZES = {
  dark: {
    mark: 'h-9 w-[30px] xl:h-11 xl:w-[37px]',
    name: 'text-base sm:text-[19px] xl:text-[23px]',
  },
  light: {
    mark: 'h-9 w-[30px] xl:h-10 xl:w-[33px]',
    name: 'text-base sm:text-[19px] xl:text-[20px]',
  },
}

// `header`: màu theo trạng thái header (`theme.css`); `dark`: nền sáng; `light`: chân trang.
const COLORS = { header: 'mt-header-ink', dark: 'text-heading', light: 'text-on-footer' }

/** Họa tiết cọ và tên khách sạn lấy từ PMS, tối đa hai dòng như mockup (DV-01). */
export function Lockup({ hotelName, tone }: { hotelName: string; tone: keyof typeof COLORS }) {
  const size = SIZES[tone === 'light' ? 'light' : 'dark']
  return (
    <Link href="/" className={`flex min-h-11 min-w-0 items-center gap-2 xl:gap-3 ${COLORS[tone]}`}>
      <PalmMark className={`shrink-0 ${size.mark}`} />
      <span
        title={hotelName}
        className={`line-clamp-2 max-w-28 font-heading leading-[1.1] text-balance break-words sm:max-w-40 xl:max-w-44 ${size.name}`}
      >
        {hotelName}
      </span>
    </Link>
  )
}
