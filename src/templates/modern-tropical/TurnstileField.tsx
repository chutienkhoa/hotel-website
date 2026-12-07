// Chỗ đặt widget Turnstile ngay trên nút gửi (FE-09 M4): giữ sẵn chiều cao để trang không nhảy, nói bước còn thiếu và
// khi không xác minh được thì chỉ cách liên hệ khách sạn (điện thoại, email khách sạn công bố trên PMS).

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
  const { state, ref, reset } = challenge
  const broken = state === 'error' || state === 'unavailable'
  return (
    <div className="@container w-full min-w-0">
      {/* Chiều cao giữ sẵn theo widget thật đo được: 73px, hoặc 148px khi compact. */}
      <div
        ref={ref}
        data-testid="turnstile"
        hidden={state === 'unavailable'}
        className="flex min-h-[148px] justify-center @min-[300px]:min-h-[73px]"
      />
      <p
        id={statusId}
        role="status"
        className="mt-1 min-h-5 text-center text-sm leading-5 text-muted"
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
