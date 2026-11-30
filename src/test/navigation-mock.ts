// Mô phỏng `next/navigation` cho test component: không có App Router trong jsdom. `Link` và `usePathname`
// của next-intl chạy thật trên các hàm này, nên test thấy đúng đường dẫn có hoặc không tiền tố locale.
export const location = { pathname: '/', query: '' }

export function setLocation(pathname: string, query = ''): void {
  location.pathname = pathname
  location.query = query
}

const unavailable = () => {
  throw new Error('Điều hướng bằng mã không dùng trong test component.')
}

export const navigationModule = {
  usePathname: () => location.pathname,
  useSearchParams: () => new URLSearchParams(location.query),
  useRouter: () => ({
    push: unavailable,
    replace: unavailable,
    prefetch: () => {},
    back: unavailable,
    forward: unavailable,
    refresh: unavailable,
  }),
  useParams: () => ({}),
  useSelectedLayoutSegment: () => null,
  redirect: unavailable,
  permanentRedirect: unavailable,
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}
