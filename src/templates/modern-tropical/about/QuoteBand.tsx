import Image from 'next/image'
import type { AboutContent } from '@/features/content/view-model'

/** Ảnh trang trí của template, không phải ảnh riêng của khách sạn. */
const DECORATION = '/images/modern-tropical/decoration/palms-about.webp'

/**
 * Trích dẫn cuối trang (M11): cọ bên trái, nền chuyển mềm sang màu kem, câu khẩu hiệu bằng phông viết tay căn
 * giữa vùng bên phải và vạch ngang xanh đậm. Dưới 1280 ảnh là dải phía trên, chữ nằm dưới. Bố cục và lớp
 * chuyển màu ở `theme.css`.
 */
export function QuoteBand({ quote }: { quote: AboutContent['quote'] }) {
  if (!quote) return null
  return (
    <section className="mt-quote">
      <div className="mt-quote-art">
        <Image
          src={DECORATION}
          alt=""
          fill
          sizes="(min-width: 80rem) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      <figure className="mt-quote-figure">
        <blockquote>
          <p lang={quote.lang} className="mt-quote-text text-balance break-words text-heading">
            “{quote.text}”
          </p>
        </blockquote>
        <span aria-hidden className="mx-auto mt-4 block h-0.5 w-[83px] bg-primary xl:mt-2" />
      </figure>
    </section>
  )
}
