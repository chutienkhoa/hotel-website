import 'server-only'
import { headers } from 'next/headers'

/**
 * Trình duyệt đang tải cả tài liệu (mở trực tiếp, tải lại), nên được dùng khung chờ `<Suspense>` trong trang.
 * Chuyển trang client-side phải chờ đủ dữ liệu để giữ trang đang mở tới khi trang mới sẵn sàng. Trình duyệt
 * không gửi `Sec-Fetch-Dest` (HTTP không phải localhost, bot) được coi là không phải tải tài liệu.
 */
export async function isDocumentLoad(): Promise<boolean> {
  return (await headers()).get('sec-fetch-dest') === 'document'
}
