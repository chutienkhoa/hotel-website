// Dữ liệu TRÌNH DIỄN cho mock PMS (FE-04, Q4-12): tương đương nội dung M01 để xem và so giao diện trên
// localhost. Toàn bộ là dữ liệu giả lập; chỉ dùng cho dev, test, E2E, không vào bản build sản phẩm.
// Ảnh phòng lấy từ ảnh đã tạo cho Modern Tropical và đi qua route ảnh như ảnh của PMS thật.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const IMAGES = resolve(import.meta.dirname, '../../../public/images/modern-tropical')

const ROOMS = [
  {
    roomTypeCode: 'SGL',
    slug: 'single-room',
    name: 'Single Room',
    capacity: 1,
    description: 'Comfortable and cozy for solo travelers',
    imageId: 'd0000000-0000-4000-8000-000000000001',
    file: 'rooms/single.webp',
    width: 1730,
    height: 909,
  },
  {
    roomTypeCode: 'DBL',
    slug: 'double-room',
    name: 'Double Room',
    capacity: 2,
    description: 'Perfect for couples',
    imageId: 'd0000000-0000-4000-8000-000000000002',
    file: 'rooms/double.webp',
    width: 1706,
    height: 922,
  },
  {
    roomTypeCode: 'FAM',
    slug: 'family-room',
    name: 'Family Room',
    capacity: 4,
    description: 'Spacious for families or groups',
    imageId: 'd0000000-0000-4000-8000-000000000003',
    file: 'rooms/family.webp',
    width: 1866,
    height: 843,
  },
]

const TAGLINE = 'Comfortable stay. Beautiful moments. Just like home.'

const cover = (room) => ({
  imageId: room.imageId,
  altText: `${room.name} interior`,
  isCover: true,
  displayOrder: 1,
  contentVersion: 1,
  width: room.width,
  height: room.height,
})

const SITE_CONFIG = {
  hotelName: 'Sunset House',
  tagline: TAGLINE,
  template: 'modern-tropical',
  // Đặt phòng trực tuyến chưa được mở trước khi các chức năng cần thiết hoàn thành (Q4-07).
  bookingEnabled: false,
  bookingMode: 'INSTANT',
  contentVersion: 1,
  contact: {
    phone: '+84900000000',
    email: 'stay@example.com',
    address: 'Duong Dong, Phu Quoc, Kien Giang, Vietnam',
  },
  cancellationPolicy: null,
}

const WEBSITE_CONTENT = {
  contentVersion: 1,
  templateCode: 'modern-tropical',
  publishedAt: '2026-11-28T00:00:00Z',
  content: {
    tagline: TAGLINE,
    aboutText:
      'Enjoy a relaxing stay with essential amenities and thoughtful services, all in a peaceful setting near the sea.',
    heroTitle: 'Phu Quoc',
    heroCtaLabel: null,
    highlights: ['Near the beach', 'Great location', 'Free Wi-Fi', 'Electric cart rental'],
    mapUrl: 'https://maps.example.com/demo-location',
    receptionHours: null,
    privacyText: null,
    termsText: null,
    displayDomain: null,
  },
}

const ROOM_TYPES = {
  roomTypes: ROOMS.map((room) => ({
    roomTypeCode: room.roomTypeCode,
    slug: room.slug,
    name: room.name,
    capacity: room.capacity,
    coverImage: cover(room),
  })),
}

/** Thân JSON trình diễn của một operation đọc; `undefined` khi không có (loại phòng lạ). */
export function demoBody(operation, slug) {
  if (operation === 'getSiteConfig') return JSON.stringify(SITE_CONFIG)
  if (operation === 'getWebsiteContent') return JSON.stringify(WEBSITE_CONTENT)
  if (operation === 'listRoomTypes') return JSON.stringify(ROOM_TYPES)
  const room = ROOMS.find((item) => item.slug === slug)
  if (operation !== 'getRoomType' || !room) return undefined
  return JSON.stringify({
    roomType: {
      roomTypeCode: room.roomTypeCode,
      slug: room.slug,
      name: room.name,
      description: room.description,
      capacity: room.capacity,
      amenities: ['WIFI', 'AIR_CONDITIONING'],
      gallery: [cover(room)],
    },
  })
}

/** Byte WebP của ảnh phòng trình diễn; `undefined` khi ảnh không thuộc phòng đó. */
export function demoImage(slug, imageId) {
  const room = ROOMS.find((item) => item.slug === slug && item.imageId === imageId)
  return room ? readFileSync(resolve(IMAGES, room.file)) : undefined
}
