import { resolveTemplate } from '@/templates/registry'

// Đặt trong nhóm (home), không ở [locale]: skeleton cấp locale sẽ làm trang không tồn tại trả 200.
export default function HomeLoading() {
  const { home } = resolveTemplate()
  return <home.Loading />
}
