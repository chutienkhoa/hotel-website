import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { Tabs, type TabItem } from '@/components/ui/Tabs'
import { LegalFallbackNotice } from '@/features/localization/LegalFallbackNotice'
import { mainFeatures, widePhoto, type RoomDetail } from '@/features/rooms/view-model'
import type { ContactLink, SiteView } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'
import { StayCheck } from '../booking/StayCheck'
import { CONTAINER } from '../home/layout'
import { POLICY_ITEMS } from '../navigation'
import { AmenityList, amenityFeatures } from './AmenityList'
import { RoomFacts } from './RoomFacts'
import { RoomGallery } from './RoomGallery'

type Cancellation = Pick<SiteView, 'cancellationText' | 'cancellationTextLang'>

function PolicyPanel({ cancellationText, cancellationTextLang }: Cancellation) {
  const t = useTranslations('rooms.detail')
  const footer = useTranslations('shell.footer')
  return (
    <div className="space-y-3 text-[15px] leading-[1.7]">
      <h2 className="font-body text-base font-semibold">{footer('cancellation')}</h2>
      {cancellationText ? (
        <>
          <LegalFallbackNotice lang={cancellationTextLang} />
          <p lang={cancellationTextLang} className="break-words whitespace-pre-line">
            {cancellationText}
          </p>
        </>
      ) : (
        <p>{t('noPolicy')}</p>
      )}
      <ul className="flex flex-wrap gap-x-5">
        {POLICY_ITEMS.filter((item) => item.key !== 'privacy').map((item) => (
          <li key={item.key}>
            <Link
              href={item.href}
              className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
            >
              {footer(item.key)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Mô tả chi tiết, rồi loại giường, diện tích, hướng nhìn, sức chứa (M03). Trường chưa cấu hình thì ẩn. */
function InformationPanel({ room }: { room: RoomDetail }) {
  const t = useTranslations('rooms')
  const ui = useTranslations('ui')
  const facts = [
    { label: t('detail.bedType'), value: room.bedType, lang: room.bedTypeLang },
    { label: t('detail.size'), value: room.area ? t('area', { area: room.area }) : undefined },
    { label: t('detail.view'), value: room.view, lang: room.viewLang },
    { label: t('detail.occupancy'), value: ui('guests', { count: room.capacity }) },
  ]
  return (
    <div className="text-[15px] leading-[1.7] md:text-base md:leading-[1.7]">
      {room.detailDescription ? (
        <p lang={room.detailDescriptionLang} className="mb-2 break-words whitespace-pre-line">
          {room.detailDescription}
        </p>
      ) : null}
      <ul className="list-disc pl-6 marker:text-primary">
        {facts.map((fact) =>
          fact.value ? (
            <li key={fact.label} className="break-words">
              {fact.label}: <span lang={fact.lang}>{fact.value}</span>
            </li>
          ) : null,
        )}
      </ul>
    </div>
  )
}

/**
 * Chi tiết loại phòng theo M03. Hợp đồng chi tiết không có giá; khối kỳ lưu trú hỏi giá theo ngày khách chọn.
 * `more` (phòng khác) do route truyền vào để stream riêng.
 */
export function RoomDetailView({
  room,
  contact,
  bookingOpen,
  cancellation,
  more,
}: {
  room: RoomDetail
  contact: ContactLink
  bookingOpen: boolean
  cancellation: Cancellation
  more: ReactNode
}) {
  const t = useTranslations('rooms')
  const nav = useTranslations('shell.nav')
  const wide = widePhoto(room)
  const features = mainFeatures(room)

  const tabs: TabItem[] = [
    {
      key: 'information',
      label: t('detail.tabs.information'),
      content: <InformationPanel room={room} />,
    },
    ...(room.amenities.length > 0
      ? [
          {
            key: 'amenities',
            label: t('detail.tabs.amenities'),
            content: <AmenityList features={amenityFeatures(room.amenities)} variant="grid" />,
          },
        ]
      : []),
    {
      key: 'policies',
      label: t('detail.tabs.policies'),
      content: <PolicyPanel {...cancellation} />,
    },
  ]

  return (
    <>
      <div className={`${CONTAINER} pb-8`}>
        <div className="py-2">
          <Breadcrumb
            items={[
              { label: nav('home'), href: '/' },
              { label: nav('rooms'), href: '/rooms' },
              { label: room.name },
            ]}
          />
        </div>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,612fr)_minmax(0,330fr)_minmax(0,340fr)] xl:items-start">
          <RoomGallery key={room.slug} photos={room.photos} coverIndex={room.coverIndex} />
          <div className="min-w-0 xl:pt-1">
            <p className="text-[13px] font-semibold tracking-[0.18em] text-eyebrow uppercase">
              {t('detail.eyebrow')}
            </p>
            <h1
              lang={room.nameLang}
              className="mt-1 text-[30px] break-words md:text-[36px] xl:text-[40px]"
            >
              {room.name}
            </h1>
            <div className="mt-3">
              <RoomFacts capacity={room.capacity} area={room.area} size="page" />
            </div>
            {room.description ? (
              <p
                lang={room.descriptionLang}
                className="mt-3 line-clamp-4 text-[15px] leading-[1.6] break-words whitespace-pre-line"
              >
                {room.description}
              </p>
            ) : null}
            {features.length > 0 ? (
              <div className="mt-6">
                <AmenityList features={features} variant="grid" />
              </div>
            ) : null}
          </div>
          <StayCheck
            key={`stay-${room.slug}`}
            slug={room.slug}
            contact={contact}
            open={bookingOpen}
          />
        </div>
        <div className="mt-6 xl:mt-4">
          <Tabs
            label={t('detail.tabs.label')}
            items={tabs}
            aside={
              wide ? (
                <ImageFrame
                  src={wide.src}
                  alt={wide.alt}
                  sizes="(min-width: 90rem) 630px, (min-width: 80rem) 45vw, 100vw"
                  className="aspect-[3.56/1] self-start rounded-image"
                />
              ) : null
            }
          />
        </div>
      </div>
      {more}
    </>
  )
}
