import Image from 'next/image'
import type { CSSProperties, ReactNode } from 'react'

export type HeroProps = {
  title: string
  eyebrow?: string
  description?: string
  /** Chữ viết tay trang trí dưới mô tả (UI-01), giữ xuống dòng; vắng thì không dựng gì. */
  slogan?: string
  /** `vi` cho chữ đang là bản gốc vì thiếu bản dịch (UI-02). */
  lang?: { title?: 'vi'; eyebrow?: 'vi'; description?: 'vi'; slogan?: 'vi' }
  /** Ảnh cùng origin của instance; vắng thì banner nền sáng, chữ tối. */
  image?: {
    src: string
    headerWash?: boolean
    strongShade?: boolean
    focusY?: number
    mobileFocusX?: number
  }
  /** Hình thức header của màn hình theo mockup (U-4). */
  header: 'solid' | 'transparent' | 'overlay'
  /**
   * Chiều cao theo ảnh chuẩn của màn: `home` M01, `about` M11, `contact` M13, `location` M12, `page` M10,
   * `rooms` M02, `compact` M07 (cùng chiều cao, khác cỡ chữ).
   */
  size: keyof typeof TITLE
  /** Khối đặt ở đáy banner, dưới vùng chữ (thanh tìm phòng của trang chủ, M01). Không bao giờ đè lên chữ. */
  dock?: ReactNode
}

const HERO_TITLE = 'text-[40px] md:text-[56px] xl:text-[84px]'
const PAGE_TITLE = 'text-4xl md:text-[56px] xl:text-[80px]'
// Tiêu đề trang chủ do nhân viên nhập (PMS cho tới 80 ký tự): dài hơn mockup thì dùng cỡ nhỏ hơn, để chữ
// không chạm header và khối tìm phòng. Mỗi bậc: [số ký tự vượt quá, lớp cỡ chữ], bậc dài nhất trước.
const LONG_HOME_TITLES: [number, string][] = [
  [48, 'text-[28px] md:text-[36px] xl:text-[44px]'],
  [24, 'text-[32px] md:text-[44px] xl:text-[56px]'],
  // Từ khoảng 19 ký tự, cỡ 84 không còn vừa một dòng; chỉ thu ở desktop.
  [18, 'text-[40px] md:text-[56px] xl:text-[64px]'],
]

function homeTitle(title: string): string {
  const length = [...title].length
  return LONG_HOME_TITLES.find(([after]) => length > after)?.[1] ?? TITLE.home
}

const TITLE = {
  home: HERO_TITLE,
  // M11 và M07 có tiêu đề nhỏ hơn các banner trang khác.
  about: 'text-4xl md:text-[52px] xl:text-[74px]',
  contact: PAGE_TITLE,
  location: PAGE_TITLE,
  page: PAGE_TITLE,
  rooms: 'text-[30px] md:text-[40px] xl:text-[68px]',
  compact: 'text-[30px] md:text-[40px] xl:text-[50px]',
}

// Giãn chữ eyebrow từ 1280: khớp bề rộng dòng chữ trên mockup của từng màn (cỡ chữ dùng chung).
// Dưới 1280 dùng 0,18em.
const TRACKING: Record<keyof typeof TITLE, string> = {
  home: 'xl:tracking-[0.42em]',
  about: 'xl:tracking-[0.43em]',
  contact: 'xl:tracking-[0.37em]',
  location: 'xl:tracking-[0.48em]',
  page: 'xl:tracking-[0.6em]',
  rooms: 'xl:tracking-[0.31em]',
  compact: 'xl:tracking-[0.18em]',
}

// Đoạn mô tả từ 1280: mặc định như M10…M13; M01 hẹp hơn (hai dòng); M07 nhỏ hơn; M02 một dòng rộng.
const DESCRIPTION: Partial<Record<keyof typeof TITLE, string>> = {
  home: 'xl:max-w-92 xl:text-[21px]',
  rooms: 'xl:max-w-xl xl:text-lg',
  compact: 'xl:max-w-112 xl:text-[17px]',
}

/** Chỉ đặt biến khi instance khai báo; `theme.css` quyết định biến nào áp dụng ở bề rộng nào. */
function focusStyle({ focusY, mobileFocusX }: NonNullable<HeroProps['image']>) {
  return {
    ...(focusY === undefined ? {} : { '--mt-focus-y': `${focusY}%` }),
    ...(mobileFocusX === undefined ? {} : { '--mt-mobile-focus-x': `${mobileFocusX}%` }),
  } as CSSProperties
}

export function HeroBanner({
  title,
  eyebrow,
  description,
  slogan,
  lang,
  image,
  header,
  size,
  dock,
}: HeroProps) {
  const lowBanner = size === 'rooms' || size === 'compact'
  const titleSize = size === 'home' ? homeTitle(title) : TITLE[size]
  return (
    <section
      className={`mt-hero mt-hero-${size}`}
      data-header={header}
      data-header-wash={image?.headerWash ? 'true' : undefined}
      data-shade={image?.strongShade ? 'strong' : undefined}
      data-has-image={image ? 'true' : 'false'}
      data-docked={dock ? 'true' : undefined}
    >
      {image ? (
        <>
          {/* Ảnh trang trí: tiêu đề đã nói nội dung, nên `alt` rỗng. */}
          <Image
            src={image.src}
            alt=""
            fill
            sizes="100vw"
            loading="eager"
            fetchPriority="high"
            className="mt-hero-image object-cover"
            style={focusStyle(image)}
          />
          <div aria-hidden className="mt-hero-shade" />
        </>
      ) : null}
      <div
        className={`mt-hero-body relative mx-auto w-full max-w-[1440px] px-4 md:px-8 min-[90rem]:px-18 ${dock ? 'my-auto py-6 xl:pt-0 xl:pb-10' : 'py-8'}`}
      >
        <div className="mt-hero-copy max-w-3xl">
          {eyebrow ? (
            <p
              lang={lang?.eyebrow}
              className={`mt-hero-eyebrow text-[13px] font-semibold tracking-[0.18em] break-words uppercase xl:text-sm ${TRACKING[size]} ${image ? 'text-on-image-eyebrow' : 'text-eyebrow'}`}
            >
              {eyebrow}
            </p>
          ) : null}
          <h1
            lang={lang?.title}
            className={`${titleSize} leading-[1.15] text-balance break-words ${eyebrow ? (lowBanner ? 'mt-1' : 'mt-2 xl:mt-4') : ''} ${image ? 'text-on-image' : ''}`}
          >
            {title}
          </h1>
          {description ? (
            <p
              lang={lang?.description}
              className={`mt-hero-description mt-1 max-w-sm text-base leading-normal md:text-lg md:leading-normal ${DESCRIPTION[size] ?? 'xl:max-w-112 xl:text-[21px]'} xl:leading-normal ${image ? 'text-on-image' : 'text-muted'}`}
            >
              {description}
            </p>
          ) : null}
          {slogan ? (
            // Chữ nghiêng và gạch chân nằm ở phần tử trong, để lớp tối sau chữ của đoạn này không bị xoay.
            <p
              lang={lang?.slogan}
              className={`mt-hero-slogan ${image ? 'text-on-image-eyebrow' : 'text-eyebrow'}`}
            >
              <span className="mt-hero-slogan-text">{slogan}</span>
            </p>
          ) : null}
        </div>
      </div>
      {dock ? (
        <div className="mt-hero-dock relative mx-auto w-full max-w-[1440px] px-4 pb-4 md:px-8 md:pb-6 xl:pb-4">
          {dock}
        </div>
      ) : null}
    </section>
  )
}
