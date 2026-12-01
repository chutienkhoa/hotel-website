import { createNavigation } from 'next-intl/navigation'
import { createElement, type ComponentProps } from 'react'
import { routing } from './routing'

const navigation = createNavigation(routing)

/** `useRouter`: chỉ dùng `push`/`replace` để chuyển trang theo thao tác của khách; không gọi `prefetch`. */
export const { usePathname, useRouter } = navigation

/**
 * Liên kết nội bộ dùng chung: chuyển trang client-side, đúng tiền tố locale, KHÔNG tải trước (PMS giới hạn
 * 60 lời gọi/phút, mỗi lượt tải trước đều gọi PMS). `??` để nơi gọi truyền `prefetch={undefined}` vẫn không
 * tải trước. Không dùng cho `tel:`, `mailto:`, liên kết ngoài hay neo trong trang: đó là `<a>` thường.
 */
export function Link({ prefetch, ...props }: ComponentProps<typeof navigation.Link>) {
  return createElement(navigation.Link, { ...props, prefetch: prefetch ?? false })
}
