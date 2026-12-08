import type { AppLocale } from '@/i18n/locales'
import Image from 'next/image'
import type { CSSProperties } from 'react'

export type HeroProps = {
  title: string
  eyebrow?: string
  description?: string
  /** Dòng trang trí nghiêng dưới mô tả (UI-01), giữ xuống dòng; vắng thì không dựng gì. */
  slogan?: string
  /** `vi` cho chữ đang là bản gốc vì thiếu bản dịch (UI-02). */
  lang?: Partial<Record<'title' | 'eyebrow' | 'description' | 'slogan', AppLocale>>
  /** Ảnh cùng origin của instance; vắng thì banner nền sáng, chữ tối. */
  image?: {
    src: string
    headerWash?: boolean
    strongShade?: boolean
    focusY?: number
    mobileFocusX?: number
  }
  /** `home` theo M01; mọi trang khác dùng `page`: một chiều cao và một vị trí khối chữ (ADR 027). */
  size: 'home' | 'page'
  /** Trang đặt `BannerDock` chồng lên mép dưới banner: đệm dưới khối chữ chừa phần bị che. */
  overlap?: boolean
}

// Tiêu đề trang chủ do nhân viên nhập (PMS cho tới 80 ký tự): dài hơn mức này thì dùng cỡ của các trang khác,
// để chữ không chiếm quá nhiều ảnh và không chạm header hay khối tìm phòng.
const LONG_HOME_TITLE = 48

// Bề rộng khối mô tả từ 1280: M01 hẹp (hai dòng), trang khác đủ rộng cho một câu một dòng.
// Phông, cỡ chữ và chiều cao banner đặt ở `theme.css` (ADR 027), không đặt ở đây.
const DESCRIPTION_WIDTH: Record<HeroProps['size'], string> = {
  home: 'xl:max-w-92',
  page: 'xl:max-w-xl',
}

// Khoảng cách từ eyebrow tới tiêu đề; trang chủ giữ khoảng cách đã nghiệm thu (UI-01).
const TITLE_GAP: Record<HeroProps['size'], string> = {
  home: 'mt-2 xl:mt-4',
  page: 'mt-1 md:mt-2 xl:mt-4',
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
  size,
  overlap,
}: HeroProps) {
  const longTitle = size === 'home' && [...title].length > LONG_HOME_TITLE
  // Banner có ảnh: ảnh bắt đầu từ mép trên và header trong suốt nằm trên ảnh (ADR 027). Trang chủ luôn như
  // vậy; trang khác chưa có ảnh thì giữ header nền kem.
  const header = image || size === 'home' ? 'transparent' : 'solid'
  return (
    <section
      className={`mt-hero mt-hero-${size}`}
      data-header={header}
      data-header-wash={image?.headerWash ? 'true' : undefined}
      data-shade={image?.strongShade ? 'strong' : undefined}
      data-has-image={image ? 'true' : 'false'}
      data-overlap={overlap ? 'true' : undefined}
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
      <div className="mt-hero-body relative mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8 min-[90rem]:px-18">
        <div className="mt-hero-copy max-w-3xl">
          {eyebrow ? (
            <p
              lang={lang?.eyebrow}
              className={`mt-hero-eyebrow text-balance break-words ${image ? 'text-on-image-eyebrow' : 'text-eyebrow'}`}
            >
              {eyebrow}
            </p>
          ) : null}
          <h1
            lang={lang?.title}
            data-long={longTitle ? 'true' : undefined}
            className={`mt-hero-title text-balance break-words ${eyebrow ? TITLE_GAP[size] : ''} ${image ? 'text-on-image' : ''}`}
          >
            {title}
          </h1>
          {description ? (
            <p
              lang={lang?.description}
              className={`mt-hero-description mt-1 max-w-sm text-balance break-words ${DESCRIPTION_WIDTH[size]} ${image ? 'text-on-image' : 'text-muted'}`}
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
    </section>
  )
}
