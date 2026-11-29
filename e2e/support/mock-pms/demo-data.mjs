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
    highlightDetails: [
      { icon: 'BEACH', description: 'Just a few minutes walk' },
      { icon: 'LOCATION', description: 'Close to local attractions' },
      { icon: 'WIFI', description: 'Stay connected' },
      { icon: 'CAR', description: 'Explore the island easily' },
    ],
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

// Nội dung trình diễn theo ngôn ngữ (UI-01…UI-03): tiếng Anh theo chữ trên M01, tiếng Việt tương ứng. Sáu
// tiện ích là dữ liệu tham chiếu của mockup, chỉ nằm trong mock.
const ENGLISH = {
  heroEyebrow: 'A peaceful escape in',
  heroSlogan: 'Good Stays\nBrighter Days',
  amenities: [
    ['BEACH', 'Beach Nearby', 'A short walk to the sea'],
    ['MOTORBIKE', 'Motorbike Rental', 'Explore Phu Quoc freely'],
    ['WIFI', 'Free Wi-Fi', 'Stay connected'],
    ['BREAKFAST', 'Breakfast', 'Start your day right'],
    ['GARDEN', 'Garden Area', 'Relax in nature'],
    ['CAR', 'Electric Cart', 'Easy island transport'],
  ],
}

const VIETNAMESE = {
  tagline: 'Chỗ nghỉ thoải mái. Khoảnh khắc đẹp. Như ở nhà.',
  aboutText:
    'Tận hưởng kỳ nghỉ thư thái với đầy đủ tiện nghi thiết yếu và dịch vụ chu đáo, trong một không gian yên bình gần biển.',
  highlights: ['Gần bãi biển', 'Vị trí thuận tiện', 'Wi-Fi miễn phí', 'Cho thuê xe điện'],
  highlightDetails: [
    { icon: 'BEACH', description: 'Đi bộ vài phút' },
    { icon: 'LOCATION', description: 'Gần các điểm tham quan' },
    { icon: 'WIFI', description: 'Luôn kết nối' },
    { icon: 'CAR', description: 'Dạo quanh đảo dễ dàng' },
  ],
  heroTitle: 'Phú Quốc',
  heroEyebrow: 'Chốn nghỉ yên bình tại',
  heroSlogan: 'Kỳ nghỉ an yên\nNgày thêm rạng rỡ',
  amenities: [
    ['BEACH', 'Gần biển', 'Vài bước ra bãi tắm'],
    ['MOTORBIKE', 'Thuê xe máy', 'Tự do khám phá đảo'],
    ['WIFI', 'Wi-Fi miễn phí', 'Luôn kết nối'],
    ['BREAKFAST', 'Bữa sáng', 'Khởi đầu ngày mới'],
    ['GARDEN', 'Sân vườn', 'Thư giãn giữa cây xanh'],
    ['CAR', 'Xe điện', 'Di chuyển quanh đảo'],
  ],
  rooms: {
    'single-room': ['Phòng đơn', 'Gọn gàng, ấm cúng cho một khách'],
    'double-room': ['Phòng đôi', 'Lý tưởng cho cặp đôi'],
    'family-room': ['Phòng gia đình', 'Rộng rãi cho gia đình, nhóm bạn'],
  },
}

const amenities = (rows) => rows.map(([icon, title, description]) => ({ icon, title, description }))

const localization = (locale) => ({ locale, fallbackFields: [] })

function localizedBody(operation, slug, locale) {
  const vietnamese = locale === 'vi'
  const texts = vietnamese ? VIETNAMESE : ENGLISH
  if (operation === 'getSiteConfig') {
    return {
      ...SITE_CONFIG,
      tagline: vietnamese ? VIETNAMESE.tagline : TAGLINE,
      localization: localization(locale),
    }
  }
  if (operation === 'getWebsiteContent') {
    const overrides = { ...texts }
    delete overrides.rooms
    delete overrides.amenities
    return {
      ...WEBSITE_CONTENT,
      localization: localization(locale),
      content: { ...WEBSITE_CONTENT.content, ...overrides, amenities: amenities(texts.amenities) },
    }
  }
  const name = (room) => (vietnamese ? VIETNAMESE.rooms[room.slug][0] : room.name)
  if (operation === 'listRoomTypes') {
    return {
      roomTypes: ROOM_TYPES.roomTypes.map((item) => ({ ...item, name: name(item) })),
      localization: { locale },
    }
  }
  const room = ROOMS.find((item) => item.slug === slug)
  if (operation !== 'getRoomType' || !room) return undefined
  return {
    roomType: {
      ...detailOf(room),
      name: name(room),
      description: vietnamese ? VIETNAMESE.rooms[room.slug][1] : room.description,
    },
    localization: localization(locale),
  }
}

const detailOf = (room) => ({
  roomTypeCode: room.roomTypeCode,
  slug: room.slug,
  name: room.name,
  description: room.description,
  capacity: room.capacity,
  amenities: ['WIFI', 'AIR_CONDITIONING'],
  gallery: [cover(room)],
})

/**
 * Thân JSON trình diễn của một operation đọc, theo ngôn ngữ khi có `locale`; `undefined` khi không có (loại
 * phòng lạ).
 */
export function demoBody(operation, slug, locale) {
  if (locale) {
    const body = localizedBody(operation, slug, locale)
    return body === undefined ? undefined : JSON.stringify(body)
  }
  if (operation === 'getSiteConfig') return JSON.stringify(SITE_CONFIG)
  if (operation === 'getWebsiteContent') return JSON.stringify(WEBSITE_CONTENT)
  if (operation === 'listRoomTypes') return JSON.stringify(ROOM_TYPES)
  const room = ROOMS.find((item) => item.slug === slug)
  if (operation !== 'getRoomType' || !room) return undefined
  return JSON.stringify({ roomType: detailOf(room) })
}

/** Byte WebP của ảnh phòng trình diễn; `undefined` khi ảnh không thuộc phòng đó. */
export function demoImage(slug, imageId) {
  const room = ROOMS.find((item) => item.slug === slug && item.imageId === imageId)
  return room ? readFileSync(resolve(IMAGES, room.file)) : undefined
}
