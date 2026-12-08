import type { AppLocale } from '@/i18n/locales'
import { EDITORIAL_EYEBROW, EDITORIAL_TITLE } from '../editorial'

/** Eyebrow và tiêu đề căn trái của dải câu chuyện và dải dịch vụ. Không có tiêu đề thì eyebrow là tiêu đề. */
export function AboutHeading({
  id,
  eyebrow,
  title,
  titleLang,
}: {
  id: string
  eyebrow: string
  title?: string
  titleLang?: AppLocale
}) {
  const Eyebrow = title ? 'p' : 'h2'
  return (
    <>
      <Eyebrow id={title ? undefined : id} className={`${EDITORIAL_EYEBROW} text-eyebrow`}>
        {eyebrow}
      </Eyebrow>
      {title ? (
        <h2 id={id} lang={titleLang} className={`mt-3 ${EDITORIAL_TITLE}`}>
          {title}
        </h2>
      ) : null}
    </>
  )
}
