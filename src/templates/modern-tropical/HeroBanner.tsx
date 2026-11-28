import Image from 'next/image'
import type { CSSProperties } from 'react'

export type HeroProps = {
  title: string
  eyebrow?: string
  description?: string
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
}

const HERO_TITLE = 'text-[40px] md:text-[56px] xl:text-[84px]'
const PAGE_TITLE = 'text-4xl md:text-[56px] xl:text-[80px]'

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

// Đoạn mô tả từ 1280: mặc định như M10…M13; M07 nhỏ hơn; M02 một dòng rộng.
const DESCRIPTION: Partial<Record<keyof typeof TITLE, string>> = {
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

export function HeroBanner({ title, eyebrow, description, image, header, size }: HeroProps) {
  const lowBanner = size === 'rooms' || size === 'compact'
  return (
    <section
      className={`mt-hero mt-hero-${size}`}
      data-header={header}
      data-header-wash={image?.headerWash ? 'true' : undefined}
      data-shade={image?.strongShade ? 'strong' : undefined}
      data-has-image={image ? 'true' : 'false'}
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
      <div className="relative mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8 min-[90rem]:px-18">
        <div className="max-w-3xl">
          {eyebrow ? (
            <p
              className={`text-[13px] font-semibold tracking-[0.18em] uppercase xl:text-sm ${TRACKING[size]} ${image ? 'text-on-image-eyebrow' : 'text-eyebrow'}`}
            >
              {eyebrow}
            </p>
          ) : null}
          <h1
            className={`${TITLE[size]} leading-[1.15] text-balance break-words ${eyebrow ? (lowBanner ? 'mt-1' : 'mt-2 xl:mt-4') : ''} ${image ? 'text-on-image' : ''}`}
          >
            {title}
          </h1>
          {description ? (
            <p
              className={`mt-1 max-w-sm text-base leading-normal md:text-lg md:leading-normal ${DESCRIPTION[size] ?? 'xl:max-w-112 xl:text-[21px]'} xl:leading-normal ${image ? 'text-on-image' : 'text-muted'}`}
            >
              {description}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  )
}
