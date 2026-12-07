import { useTranslations } from 'next-intl'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { buttonClass } from '@/components/ui/Button'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { Notice } from '@/components/ui/Notice'
import { paragraphs } from '@/features/content/view-model'
import type { ContactContent } from '@/features/contact/view-model'
import type { SiteView } from '@/features/website-config/view-model'
import { HeroBanner, type HeroProps } from '../HeroBanner'
import { CONTAINER } from '../home/layout'
import { SectionHeading } from '../home/SectionHeading'
import { ContactDetails } from './ContactDetails'
import { ContactForm } from './ContactForm'
import { DirectContact, directContacts } from './DirectContact'
import { SupportBand } from './SupportBand'

// Cột trái : thẻ phải = 526 : 690, khe 52 (M13 quy về khung 1440).
const TWO_COLUMNS =
  'xl:grid-cols-[minmax(0,526fr)_minmax(0,690fr)] xl:grid-rows-[auto_1fr] xl:gap-x-13'

// Ảnh giữ tỉ lệ M13 khi một cột. Hai cột kèm biểu mẫu: ảnh giãn hết hàng `1fr` (thẻ biểu mẫu trải hai hàng) nên mép
// dưới trùng mép dưới thẻ, kể cả khi thẻ dài ra vì thông báo lỗi; `min-h` chỉ là sàn khi phần giới thiệu rất dài.
const PHOTO = 'aspect-[526/241] w-full rounded-panel xl:col-start-1 xl:row-start-2'
const PHOTO_BESIDE_FORM = 'xl:aspect-auto xl:min-h-48 xl:self-stretch'

/**
 * Trang Liên hệ theo M13: banner, breadcrumb, cột thông tin với ảnh, thẻ biểu mẫu và dải bốn mục. Dưới 1280 một
 * cột: thông tin, thẻ, ảnh. Nội dung do khách sạn quản lý ở PMS (ADR 030); phần thiếu dữ liệu thì ẩn. `content`
 * vắng khi nội dung công bố không đọc được: còn banner, liên hệ, thẻ liên hệ trực tiếp và thông báo gián đoạn.
 */
export function ContactView({
  content,
  hotelName,
  image,
  contact,
  turnstileSiteKey,
}: {
  content?: ContactContent
  hotelName: string
  image?: HeroProps['image']
  contact: SiteView['contact']
  turnstileSiteKey?: string
}) {
  const t = useTranslations()
  const title = content?.intro.title
  const body = content?.intro.body
  const photo = content?.image
  const contacts = directContacts(contact)
  const open = content?.inquiryAvailable === true
  // Không có cả biểu mẫu lẫn cách liên hệ trực tiếp thì không dựng thẻ phải.
  const hasCard = open || contacts.length > 0
  return (
    <>
      <HeroBanner
        title={t('contact.title')}
        eyebrow={t('contact.eyebrow')}
        description={t('contact.description', { hotel: hotelName })}
        image={image}
        size="page"
      />
      <div className={`${CONTAINER} py-2`}>
        <Breadcrumb
          items={[{ label: t('shell.nav.home'), href: '/' }, { label: t('shell.nav.contact') }]}
        />
      </div>
      <div
        className={`${CONTAINER} grid items-start gap-y-8 pt-3 pb-10 xl:pt-5 xl:pb-14 ${hasCard ? TWO_COLUMNS : ''}`}
      >
        <section aria-labelledby="contact-intro" className="min-w-0 xl:col-start-1 xl:row-start-1">
          <SectionHeading
            id="contact-intro"
            eyebrow={t('contact.intro.eyebrow')}
            title={title?.text}
            titleLang={title?.lang}
            size="about"
          />
          {body ? (
            <div
              lang={body.lang}
              className="mt-3 max-w-[560px] space-y-3 text-[15px] leading-[1.6] break-words"
            >
              {paragraphs(body.text).map((paragraph, index) => (
                <p key={index} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : null}
          <div className="mt-6 xl:mt-8">
            <ContactDetails
              contact={contact}
              receptionHours={content?.receptionHours}
              mapUrl={content?.mapUrl}
            />
          </div>
        </section>
        {hasCard ? (
          <div className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1">
            {open ? (
              <ContactForm
                contacts={contacts}
                privacyPublished={content.privacyPublished}
                turnstileSiteKey={turnstileSiteKey}
              />
            ) : (
              <DirectContact contacts={contacts} />
            )}
          </div>
        ) : null}
        {photo ? (
          <ImageFrame
            src={photo.src}
            alt={photo.alt}
            lang={photo.lang}
            sizes="(min-width: 80rem) 540px, 100vw"
            className={open ? `${PHOTO} ${PHOTO_BESIDE_FORM}` : PHOTO}
          />
        ) : null}
      </div>
      {content ? (
        <SupportBand items={content.features} />
      ) : (
        <div className={`${CONTAINER} pb-10`}>
          <Notice title={t('contact.unavailable.title')}>
            <p>{t('contact.unavailable.description')}</p>
            {/* `href` rỗng trỏ lại chính trang đang mở. */}
            <a href="" className={buttonClass({}, 'mt-3')}>
              {t('states.retry')}
            </a>
          </Notice>
        </div>
      )}
    </>
  )
}
