import 'server-only'
import {
  getRoomTypeImage,
  IMAGE_VARIANTS,
  type ImageVariant,
  type PmsFailure,
  type PmsRequestContext,
  type PmsResult,
  type RoomTypeImage,
} from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'

/**
 * Phục vụ ảnh phòng cùng origin (hợp đồng PMS 3.2): khóa dịch vụ không rời server, không redirect sang
 * PMS. URL mang `v` nên phản hồi thành công được cache công khai, bất biến; mọi lỗi là `no-store`.
 */
const IMMUTABLE = 'public, max-age=31536000, immutable'
// Tham số lạ bị từ chối để không tạo vô số URL khác nhau cùng trỏ một ảnh.
const PARAMETERS = new Set(['v', 'variant'])
const VERSION = /^[1-9]\d{0,9}$/
// Một `ETag` đơn như PMS phát; giá trị khác (danh sách, ký tự lạ) thì bỏ qua và trả đủ ảnh.
const SINGLE_ETAG = /^(?:W\/)?"[\x21\x23-\x7E]{1,200}"$/

function failed(status: number, headers: Record<string, string> = {}): Response {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
}

function responseFor(failure: PmsFailure): Response {
  if (failure.kind === 'invalid-request') return failed(404)
  if (failure.kind === 'pms-error') {
    if (failure.code === 'NOT_FOUND') return failed(404)
    if (failure.code === 'RATE_LIMITED') {
      const wait = failure.retryAfterSeconds
      return failed(503, wait === undefined ? {} : { 'Retry-After': String(wait) })
    }
  }
  return failed(502)
}

export function serveRoomImage(
  request: Request,
  params: { slug: string; imageId: string },
): Promise<Response> {
  return servePublicImage(request, (image, options) =>
    getRoomTypeImage({ slug: params.slug, imageId: params.imageId, ...image }, options),
  )
}

/** Phần chung của các route ảnh cùng origin: kiểm tham số, gọi PMS qua adapter, đặt header cache. */
export async function servePublicImage(
  request: Request,
  load: (
    image: { variant: ImageVariant; ifNoneMatch?: string },
    context: PmsRequestContext,
  ) => Promise<PmsResult<RoomTypeImage>>,
): Promise<Response> {
  const query = new URL(request.url).searchParams
  const names = [...query.keys()]
  const variant = IMAGE_VARIANTS.find((item) => item === (query.get('variant') ?? 'card'))
  const valid =
    names.every((name) => PARAMETERS.has(name)) &&
    new Set(names).size === names.length &&
    VERSION.test(query.get('v') ?? '') &&
    variant !== undefined
  if (!valid) return failed(404)

  const ifNoneMatch = request.headers.get('if-none-match') ?? undefined
  const result = await load(
    {
      variant,
      ...(ifNoneMatch && SINGLE_ETAG.test(ifNoneMatch) ? { ifNoneMatch } : {}),
    },
    // Trình duyệt ngắt kết nối thì hủy luôn lời gọi và luồng byte tới PMS. Bộ tối ưu ảnh của Next.js gọi route
    // này không kèm header của khách, nên vắng địa chỉ ở đây là bình thường.
    { signal: request.signal, ...pmsContextFrom(request.headers, { expected: false }) },
  )
  if (!result.ok) return responseFor(result.failure)

  const headers = new Headers({
    'Cache-Control': IMMUTABLE,
    'X-Content-Type-Options': 'nosniff',
  })
  if (result.data.etag) headers.set('ETag', result.data.etag)
  if (result.data.status === 304) return new Response(null, { status: 304, headers })

  headers.set('Content-Type', result.data.contentType)
  if (request.method === 'HEAD') {
    await result.data.body.cancel().catch(() => undefined)
    return new Response(null, { status: 200, headers })
  }
  return new Response(result.data.body, { status: 200, headers })
}
