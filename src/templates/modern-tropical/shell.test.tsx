import { existsSync, readFileSync } from 'node:fs'
import { fireEvent, screen, within } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SiteView } from '@/features/website-config/view-model'
import { LOCALE_CODES } from '@/i18n/locales'
import { PublishedLocalesProvider } from '@/i18n/published'
import { setLocation } from '@/test/navigation-mock'
import { MESSAGES, installDialogStub, renderIntl } from '@/test/render'
import { HeroBanner } from './HeroBanner'
import { RoomCard } from './RoomCard'
import { Shell } from './Shell'
import { Unavailable } from './Unavailable'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { shell, states } = MESSAGES.vi

const SITE: SiteView = {
  hotelName: 'Khách sạn Thử Nghiệm',
  tagline: 'Câu khẩu hiệu thử',
  templateCode: 'modern-tropical',
  bookingEnabled: true,
  bookingMode: 'INSTANT',
  contact: { phone: '+842838000000' },
}

const renderShell = (site: SiteView = SITE) =>
  renderIntl(
    <Shell site={site}>
      <p>nội dung trang</p>
    </Shell>,
  )

const header = () => within(screen.getByRole('banner'))
const footer = () => within(screen.getByRole('contentinfo'))
const mainNav = () => within(header().getByRole('navigation', { name: shell.nav.label }))

beforeAll(installDialogStub)
beforeEach(() => setLocation('/'))

describe('vỏ: header, nội dung, footer', () => {
  it('liên kết bỏ qua trỏ tới vùng nội dung nhận focus được', () => {
    renderShell()
    expect(screen.getByRole('link', { name: shell.skipToContent }).getAttribute('href')).toBe(
      '#main',
    )
    const main = screen.getByRole('main')
    expect(main.id).toBe('main')
    expect(main.getAttribute('tabindex')).toBe('-1')
    expect(main.textContent).toContain('nội dung trang')
  })

  it('menu đủ mục, đúng đường dẫn, đánh dấu trang hiện tại', () => {
    setLocation('/rooms/deluxe')
    renderShell()
    const links = mainNav().getAllByRole('link')
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/',
      '/rooms',
      '/gallery',
      '/about',
      '/location',
      '/contact',
      '/manage-booking',
    ])
    const current = links.filter((a) => a.getAttribute('aria-current') === 'page')
    expect(current.map((a) => a.textContent)).toEqual([shell.nav.rooms])
  })

  it('tên khách sạn lấy từ dữ liệu, ở header và footer; họa tiết cọ ẩn với trình đọc', () => {
    const { container } = renderShell()
    expect(header().getByRole('link', { name: SITE.hotelName }).getAttribute('href')).toBe('/')
    expect(footer().getByRole('link', { name: SITE.hotelName })).toBeTruthy()
    for (const svg of container.querySelectorAll('svg')) {
      expect(svg.getAttribute('aria-hidden')).toBe('true')
    }
  })

  it('nút đặt phòng mở trỏ tới trang phòng', () => {
    renderShell()
    expect(header().getAllByRole('link', { name: shell.cta.book })[0]?.getAttribute('href')).toBe(
      '/rooms',
    )
  })

  it('đặt trực tuyến đóng (DV-15): nút thành liên hệ, không còn đường đặt phòng', () => {
    const { container } = renderShell({ ...SITE, bookingEnabled: false })
    expect(
      header().getAllByRole('link', { name: shell.cta.contactToBook })[0]?.getAttribute('href'),
    ).toBe('tel:+842838000000')
    expect(container.querySelector('a[href="/booking"]')).toBeNull()
    expect(screen.queryByText(shell.cta.book)).toBeNull()
  })

  it('footer: khẩu hiệu từ dữ liệu, liên kết chính sách, bản quyền; không mạng xã hội (DV-02)', () => {
    renderShell()
    expect(footer().getByText(SITE.tagline ?? '')).toBeTruthy()
    expect(footer().getByText(new RegExp(`© ${new Date().getFullYear()} `))).toBeTruthy()
    const hrefs = footer()
      .getAllByRole('link')
      .map((a) => a.getAttribute('href') ?? '')
    expect(hrefs).toEqual(expect.arrayContaining(['/privacy', '/terms', '/cancellation-policy']))
    expect(hrefs.filter((href) => /^https?:/.test(href))).toEqual([])
  })

  it('không có khẩu hiệu thì ẩn, không chèn câu thay thế', () => {
    renderShell({ ...SITE, tagline: undefined })
    expect(footer().queryByText('Câu khẩu hiệu thử')).toBeNull()
    expect(screen.getByRole('contentinfo').querySelector('.italic')).toBeNull()
  })
})

describe('đổi ngôn ngữ', () => {
  it('giữ trang và tham số; tiếng Việt không tiền tố', () => {
    setLocation('/rooms', 'adults=2')
    renderShell()
    const english = footer().getAllByRole('link', { name: 'English' })
    const vietnamese = footer().getAllByRole('link', { name: 'Tiếng Việt' })
    for (const link of english) {
      expect(link.getAttribute('href')).toBe('/en/rooms?adults=2')
      expect(link.getAttribute('hreflang')).toBe('en')
    }
    for (const link of vietnamese) {
      expect(link.getAttribute('href')).toBe('/rooms?adults=2')
      expect(link.getAttribute('aria-current')).toBe('true')
    }
  })

  it('chọn lại ngôn ngữ đang dùng: danh sách đóng và trả focus (vỏ không dựng lại)', () => {
    renderShell()
    const toggle = header().getAllByRole('button', {
      name: new RegExp(`^${shell.language.label}`),
    })[0]
    if (!toggle) throw new Error('thiếu nút ngôn ngữ')
    const list = document.getElementById(toggle.getAttribute('aria-controls') ?? '')
    if (!list) throw new Error('thiếu danh sách ngôn ngữ')
    fireEvent.click(toggle)
    fireEvent.click(within(list).getByRole('link', { name: 'Tiếng Việt' }))
    expect(list.hidden).toBe(true)
    expect(document.activeElement).toBe(toggle)
  })

  it('danh sách ở header mở, đóng bằng Escape và trả focus, đóng khi bấm ra ngoài', () => {
    renderShell()
    const toggle = header().getAllByRole('button', {
      name: new RegExp(`^${shell.language.label}`),
    })[0]
    if (!toggle) throw new Error('thiếu nút ngôn ngữ')
    const list = document.getElementById(toggle.getAttribute('aria-controls') ?? '')
    expect(list?.hidden).toBe(true)

    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(list?.hidden).toBe(false)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(list?.hidden).toBe(true)
    expect(document.activeElement).toBe(toggle)

    fireEvent.click(toggle)
    fireEvent.pointerDown(screen.getByRole('main'))
    expect(list?.hidden).toBe(true)
  })
})

describe('năm ngôn ngữ khi instance công bố đủ (WEB-I18N-01)', () => {
  const NAMES = ['Tiếng Việt', 'English', '日本語', '简体中文', '한국어']
  const renderFive = () =>
    renderIntl(
      <PublishedLocalesProvider locales={LOCALE_CODES}>
        <Shell site={SITE}>
          <p>nội dung trang</p>
        </Shell>
      </PublishedLocalesProvider>,
    )

  it('header và footer liệt kê tên bản địa, đúng đường dẫn, đánh dấu ngôn ngữ đang dùng', () => {
    setLocation('/rooms', 'adults=2')
    renderFive()
    const toggle = header().getAllByRole('button', {
      name: new RegExp(`^${shell.language.label}`),
    })[0]!
    const list = document.getElementById(toggle.getAttribute('aria-controls') ?? '')!
    fireEvent.click(toggle)
    const links = within(list).getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual(NAMES)
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/rooms?adults=2',
      '/en/rooms?adults=2',
      '/ja/rooms?adults=2',
      '/zh-CN/rooms?adults=2',
      '/ko/rooms?adults=2',
    ])
    expect(links[0]!.getAttribute('aria-current')).toBe('true')
    for (const name of NAMES) expect(footer().getAllByRole('link', { name })[0]).toBeTruthy()
  })

  it('quốc kỳ trang trí đứng trước tên ở danh sách header và menu mobile; nút mở và chân trang giữ nguyên', () => {
    renderFive()
    const toggle = header().getAllByRole('button', {
      name: new RegExp(`^${shell.language.label}`),
    })[0]!
    expect(toggle.querySelector('img')).toBeNull()
    const list = document.getElementById(toggle.getAttribute('aria-controls') ?? '')!
    fireEvent.click(toggle)
    const inList = within(list).getAllByRole('link')
    fireEvent.click(screen.getByRole('button', { name: shell.menu.open }))
    const dialog = screen.getByRole('dialog', { name: shell.menu.title })
    for (const [index, code] of ['vn', 'gb', 'jp', 'cn', 'kr'].entries()) {
      const name = NAMES[index]!
      for (const link of [inList[index]!, within(dialog).getByRole('link', { name })]) {
        const flag = link.querySelector('img')!
        expect(flag.getAttribute('src')).toBe(`/images/modern-tropical/flags/${code}.svg`)
        expect(flag.getAttribute('alt')).toBe('')
        expect(flag.nextSibling?.textContent).toBe(name)
      }
      expect(existsSync(`public/images/modern-tropical/flags/${code}.svg`)).toBe(true)
    }
    expect(screen.getByRole('contentinfo').querySelector('a[hreflang] img')).toBeNull()
  })

  it('mặc định chỉ mời vi và en', () => {
    renderShell()
    expect(footer().queryByRole('link', { name: '日本語' })).toBeNull()
  })
})

describe('menu mobile', () => {
  it('mở hộp thoại có đủ mục và nút đặt phòng; chọn mục thì đóng', () => {
    renderShell()
    const open = screen.getByRole('button', { name: shell.menu.open })
    expect(open.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(open)
    expect(open.getAttribute('aria-expanded')).toBe('true')
    const dialog = screen.getByRole('dialog', { name: shell.menu.title })
    expect(dialog.id).toBe(open.getAttribute('aria-controls'))
    const nav = within(dialog).getByRole('navigation', { name: shell.nav.label })
    expect(within(nav).getAllByRole('link')).toHaveLength(7)
    expect(within(dialog).getByRole('link', { name: shell.cta.book })).toBeTruthy()

    fireEvent.click(within(nav).getByRole('link', { name: shell.nav.rooms }))
    expect(open.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it.each(['English', 'Tiếng Việt'])(
    'chọn ngôn ngữ %s: hộp thoại đóng ngay, trang đang mở và spinner không bị che',
    (language) => {
      renderShell()
      fireEvent.click(screen.getByRole('button', { name: shell.menu.open }))
      const dialog = screen.getByRole('dialog', { name: shell.menu.title })
      fireEvent.click(within(dialog).getByRole('link', { name: language }))
      expect(screen.queryByRole('dialog')).toBeNull()
    },
  )

  it('nút đóng đóng hộp thoại', () => {
    renderShell()
    fireEvent.click(screen.getByRole('button', { name: shell.menu.open }))
    fireEvent.click(screen.getByRole('button', { name: shell.menu.close }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('HeroBanner (K-20, U-4, ADR 027)', () => {
  const headerOf = (size: 'home' | 'page', image?: { src: string }) =>
    renderIntl(<HeroBanner title="Tiêu đề" size={size} image={image} />)
      .container.querySelector('section')
      ?.getAttribute('data-header')

  it('header trên ảnh ở mọi banner có ảnh; chưa có ảnh thì giữ nền kem, kể cả trang chủ', () => {
    const image = { src: '/instance/hero/gallery.jpg' }
    expect(headerOf('home', image)).toBe('transparent')
    expect(headerOf('page', image)).toBe('transparent')
    expect(headerOf('home')).toBe('solid')
    expect(headerOf('page')).toBe('solid')
  })

  it('không ảnh: một h1, chữ tối, không lớp tối', () => {
    const { container } = renderIntl(<HeroBanner title="Tiêu đề" size="page" eyebrow="Mục" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Tiêu đề')
    const section = container.querySelector('section')
    expect(section?.getAttribute('data-header')).toBe('solid')
    expect(section?.getAttribute('data-has-image')).toBe('false')
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('.mt-hero-shade')).toBeNull()
  })

  it('có ảnh: ảnh trang trí, lớp tối, khai báo lớp sáng cho header khi cần', () => {
    const { container } = renderIntl(
      <HeroBanner
        title="Tiêu đề"
        size="home"
        image={{ src: '/instance/hero/home.jpg', headerWash: true }}
      />,
    )
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('')
    expect(container.querySelector('.mt-hero-shade')).not.toBeNull()
    expect(container.querySelector('section')?.getAttribute('data-header-wash')).toBe('true')
    expect(container.querySelector('section')?.getAttribute('data-shade')).toBeNull()
  })
})

describe('chữ giới thiệu trên banner (ADR 027)', () => {
  const css = readFileSync('src/templates/modern-tropical/theme.css', 'utf8')

  it('một biến thể chung: component không đặt phông, cỡ, trọng lượng, giãn chữ hay in hoa', () => {
    for (const size of ['home', 'page'] as const) {
      const { container, unmount } = renderIntl(
        <HeroBanner
          title="Tiêu đề"
          eyebrow="Mục"
          description="Mô tả"
          slogan="Khẩu hiệu"
          size={size}
        />,
      )
      const classes = [...container.querySelectorAll('.mt-hero-copy, .mt-hero-copy *')]
        .map((node) => node.getAttribute('class') ?? '')
        .join(' ')
      expect(classes, size).not.toMatch(
        /(?:^|[\s:])(?:text-(?:\[|xs|sm|base|lg|\dxl|xl)|font-|tracking-|leading-|uppercase)/,
      )
      unmount()
    }
  })

  it('khối chữ dùng phông viết tay, không giả đậm; tiêu đề weight 400, không giãn chữ', () => {
    expect(css).toMatch(
      /\.mt-hero-copy \{\s*font-family: var\(--ds-font-script\);\s*font-synthesis: none;/,
    )
    const title = /\.mt-hero-copy > \.mt-hero-title \{([^}]*)\}/.exec(css)?.[1]
    expect(title).toContain('font-weight: 400;')
    expect(title).toContain('letter-spacing: normal;')
  })

  it('trang con dùng chung chiều cao của Thư viện ảnh; trang chủ có chiều cao riêng', () => {
    const values = (pattern: string) =>
      [...css.matchAll(new RegExp(`${pattern}: (\\d+)px;`, 'g'))].map((match) => Number(match[1]))
    expect(values('--ds-page-banner-height')).toEqual([192, 240, 318])
    expect(values('--ds-home-banner-height')).toEqual([344, 376, 460])
    expect(css).toContain('--mt-hero-height: var(--ds-page-banner-height);')
  })

  it('trang chủ: một lớp tối nhẹ, không lớp hình hộp sau từng đoạn chữ', () => {
    expect(css).toContain('--ds-home-shade: rgb(3 15 13 / 0.38);')
    expect(css).not.toMatch(/mt-hero-(?:copy|eyebrow|description|slogan)::before|hero-scrim/)
    expect(css).toContain(".mt-hero-home:not([data-shade='strong']) .mt-hero-shade {")
  })

  it('cỡ theo mobile, tablet, desktop như PO duyệt', () => {
    const values = (name: string) =>
      [...css.matchAll(new RegExp(`--ds-banner-${name}-size: (\\d+)px;`, 'g'))].map((match) =>
        Number(match[1]),
      )
    expect(values('eyebrow')).toEqual([18, 20, 22])
    expect(values('title')).toEqual([32, 38, 44])
    expect(values('home-title')).toEqual([36, 44, 52])
    expect(values('description')).toEqual([18, 20, 22])
  })
})

describe('header trong suốt trên ảnh (DV-14, V-10)', () => {
  const css = () =>
    readFileSync('src/templates/modern-tropical/theme.css', 'utf8').replace(/\s+/g, '')

  it('không có viền hay quầng sáng quanh chữ và nút', () => {
    expect(css()).not.toMatch(/text-shadow|drop-shadow|radial-gradient|mt-halo/)
    renderShell()
    expect(screen.getByRole('banner').querySelector('.mt-halo')).toBeNull()
  })

  it('header trên ảnh cố định; ở đầu trang phủ đen 35% và chữ trắng, đúng trong khung header', () => {
    expect(css()).toContain('--ds-header-overlay:rgb(000/0.35);--ds-header-blur:1px;')
    expect(css()).toContain(
      ".mt-shell:has([data-header='transparent']).mt-header{position:fixed;inset-inline:0;top:0;",
    )
    expect(css()).toContain(
      ".mt-shell:has([data-header='transparent']).mt-header:not([data-scrolled]){background-color:var(--ds-header-overlay);box-shadow:none;--mt-header-ink:var(--ds-on-image);--mt-header-line:var(--ds-on-image);",
    )
    // Không còn lớp nào kéo xuống banner hay nền riêng cho một trang.
    expect(css()).not.toMatch(/mt-header::before|header-scrim|header-wash\)/)
  })

  it('header đặc giữ nền kem và đường phân cách', () => {
    expect(css()).toContain(
      '.mt-header{position:relative;z-index:20;background:var(--ds-bg);--mt-header-ink:var(--ds-heading);',
    )
    expect(css()).toContain(
      ".mt-shell:not(:has([data-header='transparent'])).mt-header{box-shadow:inset0-1px0var(--ds-border-soft);}",
    )
  })
})

describe('header theo vị trí cuộn', () => {
  const scrollTo = (y: number) => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
    fireEvent.scroll(window)
  }

  it('đánh dấu khi đã rời đầu trang và bỏ đánh dấu khi quay lại', () => {
    scrollTo(0)
    renderShell()
    const banner = screen.getByRole('banner')
    expect(banner.hasAttribute('data-scrolled')).toBe(false)
    scrollTo(200)
    expect(banner.getAttribute('data-scrolled')).toBe('true')
    scrollTo(0)
    expect(banner.hasAttribute('data-scrolled')).toBe(false)
  })

  it('màu header chỉ áp cho thanh header: hộp thoại menu và danh sách ngôn ngữ giữ chữ tối', () => {
    renderShell()
    const banner = screen.getByRole('banner')
    expect(banner.querySelectorAll('.mt-header-ink').length).toBeGreaterThan(0)
    expect(banner.querySelector('dialog .mt-header-ink')).toBeNull()
    expect(banner.querySelector('ul[id] .mt-header-ink')).toBeNull()
  })
})

describe('khung cắt của ảnh banner', () => {
  const banner = (focus: { focusY?: number; mobileFocusX?: number }) =>
    renderIntl(
      <HeroBanner
        title="Tiêu đề"
        size="page"
        image={{ src: '/instance/hero/location.webp', ...focus }}
      />,
    ).container.querySelector('img')

  const variables = (image: HTMLImageElement | null | undefined) => [
    image?.style.getPropertyValue('--mt-focus-y'),
    image?.style.getPropertyValue('--mt-mobile-focus-x'),
  ]

  it('đặt biến khi instance khai báo, kể cả 0; ngang chỉ dành cho mobile', () => {
    expect(variables(banner({ focusY: 17, mobileFocusX: 80 }))).toEqual(['17%', '80%'])
    expect(variables(banner({ focusY: 0, mobileFocusX: 0 }))).toEqual(['0%', '0%'])
    const css = readFileSync('src/templates/modern-tropical/theme.css', 'utf8')
    expect(css).toMatch(
      /@media \(width < 48rem\) \{\s*\.mt-hero-image \{\s*object-position: var\(--mt-mobile-focus-x, 50%\)/,
    )
  })

  it('không khai báo thì giữ cắt giữa mặc định', () => {
    const image = banner({})
    expect(image?.classList.contains('mt-hero-image')).toBe(true)
    expect(variables(image)).toEqual(['', ''])
    expect(image?.style.objectPosition).toBe('')
  })
})

describe('lớp tối đậm cho ảnh sáng (DV-14)', () => {
  it('chỉ bật khi ảnh của instance khai báo', () => {
    const { container } = renderIntl(
      <HeroBanner
        title="Tiêu đề"
        size="page"
        image={{ src: '/instance/hero/gallery.jpg', strongShade: true }}
      />,
    )
    expect(container.querySelector('section')?.getAttribute('data-shade')).toBe('strong')
  })
})

describe('RoomCard (K-10)', () => {
  it('một liên kết duy nhất cho cả thẻ, nhãn sức chứa, hàng cuối do trang quyết định', () => {
    renderIntl(<RoomCard name="Phòng đôi" href="/rooms/doi" capacity={2} footer="Xem phòng" />)
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(1)
    expect(links[0]?.getAttribute('href')).toBe('/rooms/doi')
    expect(screen.getByText('2 khách')).toBeTruthy()
    expect(screen.getByText('Xem phòng')).toBeTruthy()
    expect(screen.getByText(MESSAGES.vi.ui.imageUnavailable)).toBeTruthy()
  })

  it('số ít và số nhiều ở tiếng Anh', () => {
    renderIntl(<RoomCard name="Single" href="/rooms/single" capacity={1} />, 'en')
    expect(screen.getByText('1 Guest')).toBeTruthy()
  })
})

describe('tạm gián đoạn (K-18, PO-4)', () => {
  it('chỉ có thông báo và liên kết tải lại: không header, footer hay dữ liệu khách sạn', () => {
    renderIntl(<Unavailable />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(states.unavailable.title)
    // `href` rỗng (tải lại trang hiện tại): jsdom không gán vai trò liên kết, trình duyệt thì có (E2E).
    expect(screen.getByText(states.retry).closest('a')?.getAttribute('href')).toBe('')
    expect(screen.queryByRole('banner')).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
  })
})
