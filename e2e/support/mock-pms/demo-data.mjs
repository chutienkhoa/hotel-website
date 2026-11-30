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
      roomTypes: ROOM_TYPES.roomTypes.map((item) => ({
        ...item,
        name: name(item),
        areaSqm: 24,
      })),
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
      ...DETAILS[locale],
      areaSqm: 24,
    },
    localization: localization(locale),
  }
}

// Chi tiết trình diễn của FE-05 (chỉ phản hồi theo ngôn ngữ); số liệu là dữ liệu giả lập.
const DETAILS = {
  vi: {
    detailDescription:
      'Không gian thoáng sáng với nội thất gỗ tông ấm. Giường rộng, góc ngồi bên cửa sổ và đủ tiện nghi cho kỳ nghỉ thư thái.',
    bedType: '1 giường Queen',
    view: 'Hướng vườn',
  },
  en: {
    detailDescription:
      'A bright room with warm wooden furniture. A wide bed, a seat by the window and everything needed for a relaxed stay.',
    bedType: '1 Queen bed',
    view: 'Garden view',
  },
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

// Thư viện ảnh trình diễn (ADR 026): 12 ảnh và sáu danh mục theo M10, ảnh đã tạo cho Modern Tropical.
const GALLERY_CATEGORIES = [
  ['resort', 'Khu nghỉ dưỡng', 'Resort'],
  ['rooms', 'Phòng', 'Rooms'],
  ['pool', 'Hồ bơi', 'Pool'],
  ['dining', 'Ẩm thực', 'Dining'],
  ['garden', 'Sân vườn', 'Garden'],
  ['beach', 'Biển', 'Beach'],
]

const GALLERY_PHOTOS = [
  [
    'resort/pool-courtyard.webp',
    1651,
    953,
    'resort',
    'Hồ bơi giữa khu nhà và hàng dừa',
    'Pool between the house and the palm trees',
  ],
  [
    'rooms/double-front.webp',
    1452,
    1083,
    'rooms',
    'Phòng giường đôi mở ra ban công',
    'Double room opening onto a balcony',
  ],
  [
    'resort/garden-path.webp',
    1135,
    1386,
    'garden',
    'Lối đi lát đá trong vườn',
    'Stone path through the garden',
  ],
  ['resort/dining.webp', 1504, 1046, 'dining', 'Khu ăn uống ngoài trời', 'Open-air dining area'],
  [
    'destination/beach-sunset.webp',
    1673,
    940,
    'beach',
    'Hoàng hôn trên bãi biển',
    'Sunset on the beach',
  ],
  [
    'resort/ocean-pool-loungers.webp',
    1504,
    1046,
    'pool',
    'Ghế nằm bên hồ bơi nhìn ra biển',
    'Loungers by a pool facing the sea',
  ],
  [
    'rooms/balcony-single.webp',
    1441,
    1092,
    'rooms',
    'Bàn ghế mây trên ban công giữa cây xanh',
    'Rattan table and chair on a leafy balcony',
  ],
  [
    'rooms/family-twin.webp',
    1628,
    966,
    'rooms',
    'Phòng hai giường sáng sủa',
    'Bright room with two beds',
  ],
  [
    'resort/villa-dusk.webp',
    1638,
    960,
    'resort',
    'Khu nhà bên hồ bơi lúc chiều tà',
    'The house beside the pool at dusk',
  ],
  [
    'resort/frangipani.webp',
    1670,
    942,
    'garden',
    'Hoa sứ trắng trong vườn',
    'White frangipani flowers in the garden',
  ],
  [
    'destination/aerial-bay.webp',
    1786,
    880,
    'beach',
    'Vịnh biển nhìn từ trên cao',
    'The bay seen from above',
  ],
  [
    'resort/breakfast.webp',
    1639,
    960,
    'dining',
    'Bữa sáng với bánh, trái cây và nước cam',
    'Breakfast with pastry, fruit and orange juice',
  ],
]

const galleryImageId = (index) => `e0000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`

const demoGallery = (locale) => ({
  categories: GALLERY_CATEGORIES.map(([id, vi, en]) => ({ id, name: locale === 'vi' ? vi : en })),
  images: GALLERY_PHOTOS.map(([, width, height, categoryId, vi, en], index) => ({
    imageId: galleryImageId(index),
    contentVersion: 1,
    categoryId,
    altText: locale === 'vi' ? vi : en,
    width,
    height,
  })),
})

// Trang Giới thiệu trình diễn (ADR 028): chữ theo M11, hai ảnh đã tạo cho M11.
const ABOUT_PHOTOS = {
  story: ['a0000000-0000-4000-8000-000000000001', 'resort/pool-story.webp', 1713, 918],
  stay: ['a0000000-0000-4000-8000-000000000002', 'rooms/double-alternate.webp', 1625, 968],
}

const ABOUT = {
  vi: {
    story: [
      'Mái nhà ở Nha Trang',
      'Sunset Nha Trang ra đời từ một mong muốn giản dị — tạo nên chốn nghỉ yên bình, thoải mái bên biển. Nơi du khách có thể sống chậm lại, hít thở làn gió biển và thấy mình thật sự như ở nhà.\n\nLấy cảm hứng từ vẻ đẹp biển, con người nồng hậu và nhịp sống thong thả của Nha Trang, chúng tôi tạo nên một chỗ nghỉ boutique kết hợp tiện nghi hiện đại với nét duyên tự nhiên.',
      'Hồ bơi bên khu nhà trắng giữa hàng dừa',
    ],
    features: [
      [
        'Không gian lưu trú',
        'Chỗ nghỉ boutique ấm cúng, riêng tư, phù hợp cho cặp đôi, gia đình và nhóm nhỏ.',
      ],
      [
        'Phong cách thiết kế',
        'Thiết kế hiện đại, gần thiên nhiên với không gian mở, gam màu ấm và mảng xanh thư giãn.',
      ],
      [
        'Trải nghiệm nghỉ dưỡng',
        'Không chỉ là chỗ ngủ: sự hiếu khách chân thành, dịch vụ chu đáo và những khoảnh khắc đáng nhớ.',
      ],
    ],
    stay: [
      'Một kỳ nghỉ đáng nhớ',
      'Tại Sunset Nha Trang, chúng tôi chăm chút từng điều nhỏ — phòng sạch sẽ, thoải mái, lời chào thân thiện, những gợi ý hữu ích về địa phương và không gian thư giãn để bạn tận hưởng thời gian ở Nha Trang.',
      'Phòng ngủ sáng sủa với giường trắng, nhìn ra ban công và vườn cây',
    ],
    commitments: [
      'Phục vụ thân thiện, tận tình',
      'Phòng sạch sẽ, thoải mái và đầy đủ tiện nghi',
      'Môi trường yên bình, an toàn',
      'Vị trí thuận tiện để khám phá thành phố',
    ],
  },
  en: {
    story: [
      'A Home in Nha Trang',
      "Sunset Nha Trang was born from a simple desire — to create a peaceful and comfortable retreat by the sea. A place where travelers can slow down, breathe in the ocean breeze, and feel truly at home.\n\nInspired by Nha Trang's coastal beauty, warm people and relaxed lifestyle, we created a boutique stay that combines modern comfort with natural charm.",
      'Pool beside the white house among coconut palms',
    ],
    features: [
      [
        'The House',
        'A boutique property with a cozy and private atmosphere, ideal for couples, families and small groups.',
      ],
      [
        'The Design',
        'A modern and natural design, with open spaces, warm colors and greenery that brings a sense of relaxation.',
      ],
      [
        'The Experience',
        'More than just a stay, we offer genuine hospitality, thoughtful services and memorable moments.',
      ],
    ],
    stay: [
      'A Stay to Remember',
      'At Sunset Nha Trang, we care about the little things — a clean and comfortable room, a friendly welcome, helpful local tips and a relaxing space for you to enjoy your time in Nha Trang.',
      'Bright bedroom with a white bed, opening onto a balcony and garden',
    ],
    commitments: [
      'Friendly and attentive service',
      'Clean, comfortable and well-equipped rooms',
      'Peaceful and safe environment',
      'Great location to explore the city',
    ],
  },
}

const aboutPhoto = ([imageId, , width, height], altText) => ({
  imageId,
  contentVersion: 1,
  altText,
  width,
  height,
})

function demoAbout(locale) {
  const { story, features, stay, commitments } = ABOUT[locale]
  return {
    story: { title: story[0], body: story[1], image: aboutPhoto(ABOUT_PHOTOS.story, story[2]) },
    features: features.map(([title, description], index) => ({
      icon: ['HOUSE', 'DESIGN', 'HEART'][index],
      title,
      description,
    })),
    hospitality: {
      title: stay[0],
      body: stay[1],
      image: aboutPhoto(ABOUT_PHOTOS.stay, stay[2]),
      commitments,
    },
  }
}

/** Byte WebP của ảnh website trình diễn (thư viện, trang Giới thiệu); `undefined` khi không có ảnh đó. */
export function demoGalleryImage(imageId) {
  const index = GALLERY_PHOTOS.findIndex((_, position) => galleryImageId(position) === imageId)
  const about = Object.values(ABOUT_PHOTOS).find(([id]) => id === imageId)
  const file = about ? about[1] : GALLERY_PHOTOS[index]?.[0]
  return file ? readFileSync(resolve(IMAGES, file)) : undefined
}

/**
 * Thân JSON trình diễn của một operation đọc, theo ngôn ngữ khi có `locale`; `undefined` khi không có (loại
 * phòng lạ).
 */
export function demoBody(operation, slug, locale, include = []) {
  if (locale) {
    const body = localizedBody(operation, slug, locale)
    if (body === undefined) return undefined
    return JSON.stringify({
      ...body,
      ...(include.includes('gallery') ? { gallery: demoGallery(locale) } : {}),
      ...(include.includes('about') ? { about: demoAbout(locale) } : {}),
    })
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
