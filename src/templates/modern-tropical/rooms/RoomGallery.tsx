'use client'

import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { classNames } from '@/components/ui/class-names'
import { ImageFrame } from '@/components/ui/ImageFrame'
import type { RoomPhoto } from '@/features/rooms/view-model'

const ARROW =
  'absolute top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-surface-card text-heading shadow-panel hover:bg-band'

/**
 * Gallery phòng theo M03: ảnh lớn mở ở ảnh bìa, mũi tên, nhãn "vị trí / tổng", dải ảnh nhỏ năm ô cuộn theo
 * ảnh đang chọn. Một ảnh thì chỉ có ảnh lớn; không ảnh thì khung thay thế. Chỉ ảnh đang xem được tải cỡ lớn.
 */
export function RoomGallery({ photos, coverIndex }: { photos: RoomPhoto[]; coverIndex: number }) {
  const t = useTranslations('rooms.gallery')
  const [index, setIndex] = useState(coverIndex)
  const strip = useRef<HTMLUListElement>(null)
  const total = photos.length
  const photo = photos[index] ?? photos[0]
  const many = total > 1
  // Ảnh nhỏ chia đều bề ngang: 3 đến 5 ô từ tablet; mobile chia đều khi tối đa 4 ảnh, nhiều hơn thì cuộn.
  const columns = Math.min(Math.max(total, 3), 5)

  /** Chọn ảnh (quay vòng) và kéo dải ảnh nhỏ cho ô đó vào khung; không cuộn cả trang. */
  function show(next: number, focus = false) {
    const target = (next + total) % total
    setIndex(target)
    const list = strip.current
    const item = list?.children[target] as HTMLElement | undefined
    if (!list || !item) return
    const start = item.offsetLeft - list.offsetLeft
    const end = start + item.offsetWidth
    if (start < list.scrollLeft) list.scrollTo?.({ left: start })
    else if (end > list.scrollLeft + list.clientWidth) {
      list.scrollTo?.({ left: end - list.clientWidth })
    }
    if (focus) item.querySelector('button')?.focus({ preventScroll: true })
  }

  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const next = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: total - 1,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    show(next, true)
  }

  return (
    <div role="group" aria-label={t('label')} className="min-w-0">
      <div className="relative">
        <ImageFrame
          src={photo?.src}
          alt={photo?.alt ?? ''}
          sizes="(min-width: 90rem) 600px, (min-width: 80rem) 45vw, 100vw"
          className="aspect-[1.85/1] rounded-image"
          eager
        />
        {many ? (
          <>
            <button
              type="button"
              aria-label={t('previous')}
              onClick={() => show(index - 1)}
              className={`${ARROW} left-3`}
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <button
              type="button"
              aria-label={t('next')}
              onClick={() => show(index + 1)}
              className={`${ARROW} right-3`}
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>
            <p
              aria-hidden
              className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-control bg-image-badge px-3 py-1.5 text-sm text-on-image"
            >
              <ImageIcon className="size-4" />
              {t('position', { number: index + 1, total })}
            </p>
            <p aria-live="polite" className="sr-only">
              {t('status', { number: index + 1, total })}
            </p>
          </>
        ) : null}
      </div>
      {many ? (
        <ul
          ref={strip}
          onKeyDown={onKeyDown}
          style={{ '--mt-thumbs': columns } as CSSProperties}
          className="mt-2 flex gap-2 overflow-x-auto"
        >
          {photos.map((item, position) => (
            <li
              key={item.id}
              className={classNames(
                'shrink-0 md:w-[calc((100%-(var(--mt-thumbs)-1)*0.5rem)/var(--mt-thumbs))]',
                total > 4
                  ? 'w-24'
                  : 'w-[calc((100%-(var(--mt-thumbs)-1)*0.5rem)/var(--mt-thumbs))]',
              )}
            >
              <button
                type="button"
                aria-label={t('select', { number: position + 1, total })}
                aria-current={position === index ? 'true' : undefined}
                onClick={() => show(position)}
                // Viền chọn và viền focus nằm trong ô để khung cuộn không cắt.
                className="block w-full cursor-pointer overflow-hidden rounded-image border-2 border-transparent -outline-offset-4 aria-[current=true]:border-primary"
              >
                <ImageFrame
                  src={item.thumb}
                  // Nút đã có nhãn; ảnh nhỏ không lặp lại mô tả.
                  alt=""
                  sizes="(min-width: 80rem) 200px, (min-width: 48rem) 33vw, 33vw"
                  className="aspect-[1.62/1]"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
