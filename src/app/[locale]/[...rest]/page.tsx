import { notFound } from 'next/navigation'

/** Đường dẫn chưa có trang: dùng trang "không tìm thấy" theo locale, trong vỏ website. */
export default function UnknownPage() {
  notFound()
}
