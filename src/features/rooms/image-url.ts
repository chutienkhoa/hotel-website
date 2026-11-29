// URL ảnh phòng cùng origin (hợp đồng PMS 3.2). Tệp thuần: dùng được ở server và client.

export type RoomImageVariant = 'card' | 'detail' | 'hero'

/** `v` là `contentVersion` của ảnh: ảnh đổi thì URL đổi, nên phản hồi được cache bất biến. */
export function roomImageUrl(
  slug: string,
  image: { imageId: string; contentVersion: number },
  variant: RoomImageVariant = 'card',
): string {
  const path = `/media/room-types/${encodeURIComponent(slug)}/${encodeURIComponent(image.imageId)}`
  const query = new URLSearchParams({ v: String(image.contentVersion) })
  if (variant !== 'card') query.set('variant', variant)
  return `${path}?${query}`
}
