// Chỗ đặt widget Turnstile ngay trên nút gửi (FE-09 M4). Tự xác minh thì không chiếm chỗ; chỉ khi Cloudflare cần khách
// thao tác mới hiện widget và nói bước còn thiếu. Không xác minh được thì chỉ cách liên hệ khách sạn (điện thoại, email
// khách sạn công bố trên PMS).

import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import type { Challenge } from '@/features/anti-bot/client/use-turnstile'
import type { ContactLink } from './contact/DirectContact'

export function TurnstileField({
  challenge,
  statusId,
  contacts,
}: {
  challenge: Challenge
  /** Nút gửi trỏ tới dòng này bằng `aria-describedby` khi chưa xác minh. */
  statusId: string
  contacts: ContactLink[]
}) {
  const t = useTranslations('antiBot')
  const { state, ref, reset, shown } = challenge
  const broken = state === 'error' || state === 'unavailable'
  return (
    <div className="w-full min-w-0">
      <div
        ref={ref}
        data-testid="turnstile"
        hidden={state === 'unavailable'}
        className={shown ? 'flex justify-center' : undefined}
      />
      {/* Ẩn khỏi mắt khi widget ẩn, vẫn còn cho trình đọc màn hình vì nút gửi đang khóa trỏ tới đây. */}
      <p
        id={statusId}
        role="status"
        className={
          shown && (state === 'waiting' || state === 'expired')
            ? 'mt-1 text-center text-sm leading-5 text-muted'
            : 'sr-only'
        }
      >
        {state === 'waiting' ? t('waiting') : state === 'expired' ? t('expired') : null}
      </p>
      {broken ? (
        <div className="mt-2">
          <Notice tone="error" title={t(`${state}.title`)} announce>
            <p>{t(`${state}.description`)}</p>
            {contacts.length > 0 ? (
              <p className="mt-1 flex flex-wrap gap-x-4">
                {contacts.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="inline-flex min-h-11 items-center font-semibold break-all underline underline-offset-4"
                  >
                    {item.value}
                  </a>
                ))}
              </p>
            ) : null}
            <Button variant="secondary" className="mt-2" onClick={reset}>
              {t('retry')}
            </Button>
          </Notice>
        </div>
      ) : null}
    </div>
  )
}
