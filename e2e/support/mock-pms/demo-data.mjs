// Dữ liệu TRÌNH DIỄN cho mock PMS (FE-04, Q4-12): tương đương nội dung M01 để xem và so giao diện trên
// localhost. Toàn bộ là dữ liệu giả lập; chỉ dùng cho dev, test, E2E, không vào bản build sản phẩm.
// Ảnh phòng lấy từ ảnh đã tạo cho Modern Tropical và đi qua route ảnh như ảnh của PMS thật.
import { randomUUID } from 'node:crypto'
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

// Trang Giới thiệu trình diễn (ADR 028): chữ theo mockup about-v2, hai ảnh đã tạo cho M11.
const ABOUT_PHOTOS = {
  story: ['a0000000-0000-4000-8000-000000000001', 'resort/pool-story.webp', 1713, 918],
  stay: ['a0000000-0000-4000-8000-000000000002', 'rooms/double-alternate.webp', 1625, 968],
}

const ABOUT = {
  vi: {
    story: [
      'Một mái nhà nhỏ bên biển Nha Trang',
      'Sunset Nha Trang bắt đầu từ một mong muốn giản dị: tạo nên một nơi để bạn sống chậm lại, tận hưởng hơi thở của biển và cảm thấy bình yên như đang ở nhà.\n\nLấy cảm hứng từ vẻ đẹp biển, con người nồng hậu và nhịp sống thanh bình của Nha Trang, chúng tôi mang đến không gian lưu trú gần gũi, tinh tế và đầy cảm xúc.',
      'Hồ bơi bên khu nhà trắng giữa hàng dừa',
    ],
    features: [
      ['Không gian riêng tư', 'Ấm cúng, thoải mái và phù hợp cho cặp đôi, gia đình và nhóm nhỏ.'],
      [
        'Phong cách tinh tế',
        'Thiết kế hiện đại, gần gũi thiên nhiên với không gian mở và gam màu thư giãn.',
      ],
      [
        'Hiếu khách chân thành',
        'Sự tận tâm trong từng khoảnh khắc, để bạn luôn cảm thấy được chào đón.',
      ],
    ],
    stay: [
      'Tận tâm trong từng chi tiết',
      'Tại Sunset Nha Trang, chúng tôi chăm chút từng điều nhỏ — phòng sạch sẽ, thoải mái, đội ngũ thân thiện, những gợi ý hữu ích về địa phương và không gian thư giãn để bạn tận hưởng trọn vẹn kỳ nghỉ.',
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
      'A little home by the sea in Nha Trang',
      'Sunset Nha Trang began with a simple wish: to create a place where you can slow down, breathe in the sea air and feel as calm as you do at home.\n\nInspired by the beauty of the coast, the warmth of the people and the unhurried rhythm of Nha Trang, we offer a stay that feels close to you, thoughtful and full of heart.',
      'Pool beside the white house among coconut palms',
    ],
    features: [
      ['Private spaces', 'Cozy and comfortable, ideal for couples, families and small groups.'],
      ['Refined style', 'Modern design close to nature, with open spaces and relaxing colors.'],
      ['Genuine hospitality', 'Care in every moment, so you always feel welcome.'],
    ],
    stay: [
      'Care in every detail',
      'At Sunset Nha Trang, we look after the little things — a clean and comfortable room, a friendly team, helpful local tips and a relaxing space, so you can enjoy every part of your stay.',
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

// Trang Vị trí trình diễn (ADR 029): chữ, số và ảnh theo đúng khung của M12 (khách sạn mẫu ở Phú Quốc), để đo và
// so với mockup. Chỉ là dữ liệu giả lập; dữ liệu demo của khách sạn trên localhost nhập qua PMS Admin.
const LOCATION_PHOTOS = {
  airport: ['f0000000-0000-4000-8000-000000000001', 'destination/airport.webp', 1254, 1254],
  ferry: ['f0000000-0000-4000-8000-000000000002', 'destination/ferry.webp', 1237, 1272],
  market: ['f0000000-0000-4000-8000-000000000003', 'destination/night-market.webp', 1746, 901],
  beach: ['f0000000-0000-4000-8000-000000000004', 'destination/long-beach.webp', 1726, 911],
  temple: ['f0000000-0000-4000-8000-000000000005', 'destination/dinh-cau.webp', 1730, 909],
  cable: ['f0000000-0000-4000-8000-000000000006', 'destination/cable-car.webp', 1742, 903],
  coast: ['f0000000-0000-4000-8000-000000000007', 'destination/rocky-beach.webp', 2170, 725],
}

const LOCATION = {
  vi: {
    intro: [
      'Ngay trung tâm Phú Quốc',
      'Sunset House Phú Quốc nằm tại Dương Đông, gần bãi biển, chợ đêm và nhiều điểm tham quan nổi tiếng, vừa thuận tiện vừa yên tĩnh.',
    ],
    routes: [
      [
        'AIRPORT',
        'airport',
        'Từ sân bay quốc tế Phú Quốc',
        'Khoảng 8,6 km (≈ 15–20 phút) về chỗ nghỉ.',
        'Sân bay (PQC)',
        8.6,
        15,
        20,
      ],
      [
        'FERRY',
        'ferry',
        'Từ Hà Tiên, Rạch Giá (phà)',
        'Đến cảng Phú Quốc, rồi đi khoảng 3,5 km (≈ 10 phút) về chỗ nghỉ.',
        'Cảng Phú Quốc',
        3.5,
        10,
        null,
      ],
    ],
    attractions: [
      ['market', 'Chợ đêm Dương Đông', 'Ẩm thực địa phương, mua sắm và văn hóa đảo.', 2.3],
      ['beach', 'Bãi Dài', 'Bãi biển đẹp để tắm, thư giãn và ngắm hoàng hôn.', 3.5],
      ['temple', 'Dinh Cậu', 'Thắng cảnh nổi tiếng với tầm nhìn biển tuyệt đẹp.', 2.8],
      ['cable', 'Cáp treo Hòn Thơm', 'Tuyến cáp treo vượt biển dài nhất thế giới.', 25],
    ],
    closing: [
      'Lên kế hoạch đến Phú Quốc',
      'Xem đường đến Sunset House trên Google Maps và bắt đầu kỳ nghỉ trên đảo ngay hôm nay.',
    ],
  },
  en: {
    intro: [
      'In the Heart of Phu Quoc',
      'Sunset House Phu Quoc is ideally located in Duong Dong, close to the beach, night market and many popular attractions, offering both convenience and a peaceful stay.',
    ],
    routes: [
      [
        'AIRPORT',
        'airport',
        'From Phu Quoc International Airport',
        'About 8.6 km (≈ 15–20 minutes) to the resort.',
        'Airport (PQC)',
        8.6,
        15,
        20,
      ],
      [
        'FERRY',
        'ferry',
        'From Ha Tien / Rach Gia (Ferry)',
        'Arrive at Phu Quoc Port, then about 3.5 km (≈ 10 minutes) to the resort.',
        'Phu Quoc Port',
        3.5,
        10,
        null,
      ],
    ],
    attractions: [
      ['market', 'Duong Dong Night Market', 'Local food, shopping and island culture.', 2.3],
      ['beach', 'Long Beach', 'A beautiful beach for swimming, relaxing and sunset views.', 3.5],
      ['temple', 'Dinh Cau Temple', 'A famous landmark with stunning ocean views.', 2.8],
      ['cable', 'Hon Thom Cable Car', 'The world’s longest sea-crossing cable car.', 25],
    ],
    closing: [
      'Plan Your Trip to Phu Quoc',
      'Get directions to Sunset House Phu Quoc on Google Maps and start your island escape today.',
    ],
  },
}

/** Địa chỉ nhúng trình diễn (khu vực Phú Quốc), đúng dạng Google Maps; E2E chặn yêu cầu ra ngoài. */
export const DEMO_MAP_EMBED_URL =
  'https://www.google.com/maps/embed?pb=!1m13!1m8!1m3!1d125000!2d103.99!3d10.23!3m2!1i1024!2i768!4f13.1!3m2!1m1!2s!5e0!3m2!1sen!2s!4v1796000000000!5m2!1sen!2s'

function demoLocation(locale) {
  const { intro, routes, attractions, closing } = LOCATION[locale]
  const photo = (key, altText) => aboutPhoto(LOCATION_PHOTOS[key], altText)
  return {
    intro: { title: intro[0], body: intro[1] },
    mapEmbedUrl: DEMO_MAP_EMBED_URL,
    routes: routes.map(([type, key, title, description, origin, distanceKm, from, to]) => ({
      type,
      title,
      description,
      origin,
      distanceKm,
      durationMinutes: { from, to },
      image: photo(key, title),
    })),
    attractions: attractions.map(([key, name, description, distanceKm]) => ({
      name,
      description,
      distanceKm,
      image: photo(key, name),
    })),
    closing: { title: closing[0], body: closing[1], image: photo('coast', closing[0]) },
  }
}

// Trang Liên hệ trình diễn (ADR 030): chữ và ảnh theo khung của M13, để đo và so với mockup. Hai cam kết của
// mockup (thời hạn trả lời, hỗ trợ đổi đặt phòng) được thay bằng chữ trung tính: khách sạn phải tự xác nhận.
const CONTACT_PHOTO = [
  'a7000000-0000-4000-8000-000000000001',
  'resort/pool-contact.webp',
  1858,
  846,
]

const CONTACT = {
  vi: {
    receptionHours: 'Hằng ngày, 08:00 – 22:00',
    intro: [
      'Giữ liên lạc cùng chúng tôi',
      'Bạn có câu hỏi về đặt phòng, phòng nghỉ hay kỳ lưu trú tại Sunset House? Hãy liên hệ, đội ngũ của chúng tôi sẵn lòng hỗ trợ.',
    ],
    alt: 'Hồ bơi giữa hàng dừa trước biệt thự trắng',
    features: [
      ['Hỗ trợ thân thiện', 'Chúng tôi sẵn lòng giúp bạn'],
      ['Phản hồi nhanh', 'Chúng tôi trả lời sớm nhất có thể'],
      ['Hỗ trợ đặt phòng', 'Giải đáp câu hỏi về đặt phòng'],
      ['Thông tin lưu trú', 'Phòng, tiện nghi và gợi ý địa phương'],
    ],
  },
  en: {
    receptionHours: 'Daily, 08:00 AM – 10:00 PM',
    intro: [
      'Let’s Stay in Touch',
      'Have a question about your booking, room, or your stay at Sunset House? Feel free to contact us. Our team is happy to assist you.',
    ],
    alt: 'A pool among coconut palms beside a white villa',
    features: [
      ['Friendly Support', 'We’re happy to help you'],
      ['Quick Response', 'We reply as soon as we can'],
      ['Booking Assistance', 'Answers about your reservation'],
      ['Stay Information', 'Room, facilities and local tips'],
    ],
  },
}

function demoContact(locale) {
  const { intro, alt, features } = CONTACT[locale]
  return {
    intro: { title: intro[0], body: intro[1] },
    image: aboutPhoto(CONTACT_PHOTO, alt),
    features: features.map(([title, description], index) => ({
      icon: ['HEADSET', 'BOLT', 'CALENDAR', 'INFO'][index],
      title,
      description,
    })),
    inquiryAvailable: true,
  }
}

/** Byte WebP của ảnh website trình diễn (thư viện, Giới thiệu, Vị trí, Liên hệ); `undefined` khi không có ảnh đó. */
export function demoGalleryImage(imageId) {
  const index = GALLERY_PHOTOS.findIndex((_, position) => galleryImageId(position) === imageId)
  const page = [
    ...Object.values(ABOUT_PHOTOS),
    ...Object.values(LOCATION_PHOTOS),
    CONTACT_PHOTO,
  ].find(([id]) => id === imageId)
  const file = page ? page[1] : GALLERY_PHOTOS[index]?.[0]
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
      ...(include.includes('location') ? { location: demoLocation(locale) } : {}),
      ...(include.includes('contact')
        ? {
            // Giờ lễ tân của M13 chỉ đi cùng trang Liên hệ: các trang đã nghiệm thu giữ dữ liệu cũ.
            content: { ...body.content, receptionHours: CONTACT[locale].receptionHours },
            contact: demoContact(locale),
          }
        : {}),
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

// Phòng trống và báo giá trình diễn (FE-06): giá khác theo đêm, đủ để kiểm tìm, chọn nhiều phòng và báo giá.
// Đây là PMS GIẢ LẬP nên tự tính; website không tính giá.
const NIGHT_RATES = { SGL: 800000, DBL: 1000000, FAM: 1500000 }
const STOCK = { SGL: 3, DBL: 6, FAM: 2 }
const DEMO_CANCELLATION = {
  revision: 2,
  freeCancellationHours: 24,
  text: 'Hủy trước 24 giờ: miễn phí\nHủy muộn hơn: 50% tổng tiền phòng',
}

/** Đêm Thứ Sáu và Thứ Bảy đắt hơn 200.000. */
function demoNights(code, from, to) {
  const nights = []
  for (let day = Date.parse(from); day < Date.parse(to); day += 86_400_000) {
    const weekend = [5, 6].includes(new Date(day).getUTCDay())
    nights.push({
      date: new Date(day).toISOString().slice(0, 10),
      rate: String(NIGHT_RATES[code] + (weekend ? 200000 : 0)),
    })
  }
  return nights
}

const sum = (nights) => nights.reduce((total, night) => total + Number(night.rate), 0)

export function demoAvailability(request) {
  return {
    currency: 'VND',
    roomTypes: ROOMS.map((room) => {
      const nightlyBreakdown = demoNights(
        room.roomTypeCode,
        request.checkInDate,
        request.checkOutDate,
      )
      return {
        roomTypeCode: room.roomTypeCode,
        soldOut: false,
        availableQuantity: STOCK[room.roomTypeCode],
        maxSelectable: STOCK[room.roomTypeCode],
        nightlyBreakdown,
        subtotal: String(sum(nightlyBreakdown)),
      }
    }),
  }
}

/** `undefined`: các phòng đã chọn không đủ chỗ. */
export function demoQuote(request, now = Date.now()) {
  const capacity = request.rooms.reduce(
    (total, line) =>
      total +
      line.quantity *
        (ROOMS.find((room) => room.roomTypeCode === line.roomTypeCode)?.capacity ?? 0),
    0,
  )
  if (capacity < request.adults + request.children) return undefined
  const rooms = request.rooms.map(({ roomTypeCode, quantity }) => ({
    roomTypeCode,
    quantity,
    nightlyBreakdown: demoNights(roomTypeCode, request.checkInDate, request.checkOutDate),
  }))
  return {
    quote: {
      // Như PMS: mỗi báo giá một mã (website suy khóa chống đặt trùng từ mã này).
      quoteId: randomUUID(),
      currency: 'VND',
      total: String(
        rooms.reduce((total, line) => total + line.quantity * sum(line.nightlyBreakdown), 0),
      ),
      bookingMode: 'INSTANT',
      cancellationPolicy: DEMO_CANCELLATION,
      deposit: {
        policyRevision: 1,
        type: 'NONE',
        required: false,
        requiredAmount: '0',
        currency: 'VND',
        depositDeadlineHours: 24,
        graceMinutes: 30,
        text: 'Không yêu cầu đặt cọc.',
      },
      rooms,
      expiresAt: new Date(now + 15 * 60_000).toISOString(),
    },
  }
}
