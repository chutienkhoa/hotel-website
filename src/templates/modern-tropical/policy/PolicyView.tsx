import { Info, Mail, Phone } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { buttonClass } from '@/components/ui/Button'
import type { PolicyKind } from '@/features/content/policy'
import { paragraphs, type Text } from '@/features/content/view-model'
import { LegalFallbackNotice } from '@/features/localization/LegalFallbackNotice'
import type { SiteView } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'
import { directContacts } from '../contact/DirectContact'
import { POLICY_ITEMS } from '../navigation'

const LINK =
  'inline-flex min-h-11 min-w-11 items-center font-semibold text-primary underline underline-offset-4'

/** Chưa công bố: nói rõ và đưa cách liên hệ mà dữ liệu hiện có hỗ trợ. */
function Empty({ kind, contact }: { kind: PolicyKind; contact: SiteView['contact'] }) {
  const t = useTranslations()
  const contacts = directContacts(contact)
  return (
    <div className="rounded-panel bg-note-bg p-5">
      <p className="font-semibold">
        {kind === 'cancellation' ? t('rooms.detail.noPolicy') : t('policies.empty.title')}
      </p>
      <p className="mt-1 text-[15px] leading-[1.6]">{t('policies.empty.description')}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        {contacts.map((item, index) => {
          const Icon = item.kind === 'call' ? Phone : Mail
          return (
            <a
              key={item.href}
              href={item.href}
              className={buttonClass({ variant: index === 0 ? 'primary' : 'secondary' })}
            >
              <Icon aria-hidden className="size-5" strokeWidth={1.7} />
              {t(`contact.direct.${item.kind}`)}
            </a>
          )
        })}
        {contacts.length === 0 ? (
          <Link href="/contact" className={buttonClass()}>
            {t('rooms.contactHotel')}
          </Link>
        ) : null}
      </div>
    </div>
  )
}

/**
 * Bố cục chung của Quyền riêng tư, Điều khoản và Chính sách hủy (ADR 031): một cột chữ rộng tối đa 680, header
 * nền kem, không banner. Văn bản của khách sạn chỉ được dựng thành chữ: dòng trống tách đoạn, xuống dòng đơn
 * giữ nguyên; không diễn giải HTML hay Markdown, không tự tạo liên kết.
 */
export function PolicyView({
  kind,
  text,
  contact,
}: {
  kind: PolicyKind
  /** Vắng khi khách sạn chưa công bố. */
  text?: Text
  contact: SiteView['contact']
}) {
  const t = useTranslations()
  const title = t(`policies.${kind}.title`)
  return (
    <div className="px-4 md:px-8">
      <article className="mx-auto w-full max-w-[680px] pt-5 pb-10 md:pt-6 xl:pt-8 xl:pb-14">
        <Breadcrumb items={[{ label: t('shell.nav.home'), href: '/' }, { label: title }]} />
        <p className="mt-3 text-xs leading-4 font-semibold tracking-[0.14em] text-eyebrow uppercase">
          {t('policies.eyebrow')}
        </p>
        <h1 className="mt-1.5 text-[26px] leading-[1.2] break-words md:text-[30px] xl:text-[32px]">
          {title}
        </h1>
        <span aria-hidden className="mt-4 block h-0.5 w-12 bg-accent-soft" />
        <div className="mt-6 space-y-4">
          {text ? (
            <>
              {/* Điều khoản đã ghi nhận của đặt phòng cũ không đổi theo trang này (ADR 016, BE-16). */}
              {kind === 'cancellation' ? (
                <p className="flex gap-3 rounded-panel bg-note-bg p-4 text-[15px] leading-[1.6]">
                  <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
                  {t('policies.cancellation.bookingNote')}
                </p>
              ) : null}
              <LegalFallbackNotice lang={text.lang} />
              <div lang={text.lang} className="space-y-3 text-[15px] leading-[1.7] break-words">
                {paragraphs(text.text).map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            </>
          ) : (
            <Empty kind={kind} contact={contact} />
          )}
        </div>
        <div className="mt-8 border-t border-border-soft pt-3 text-[15px]">
          <nav
            aria-label={t('policies.others')}
            className="flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5"
          >
            <span aria-hidden className="py-2 text-muted">
              {t('policies.others')}
            </span>
            {POLICY_ITEMS.filter((item) => item.key !== kind).map((item) => (
              <Link key={item.key} href={item.href} className={LINK}>
                {t(`shell.footer.${item.key}`)}
              </Link>
            ))}
          </nav>
          {/* Trạng thái chưa công bố đã có cách liên hệ ở trên. */}
          {text ? (
            <p className="flex flex-wrap items-center gap-x-2">
              <span className="text-muted">{t('policies.help')}</span>
              <Link href="/contact" className={LINK}>
                {t('rooms.contactHotel')}
              </Link>
            </p>
          ) : null}
        </div>
      </article>
    </div>
  )
}
