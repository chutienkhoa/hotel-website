import { fireEvent, screen } from '@testing-library/react'
import { SearchX } from 'lucide-react'
import { useState } from 'react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { setLocation } from '@/test/navigation-mock'
import { MESSAGES, installDialogStub, renderIntl } from '@/test/render'
import { ArrowLink } from './ArrowLink'
import { Breadcrumb } from './Breadcrumb'
import { Button, buttonClass } from './Button'
import { CheckboxField } from './CheckboxField'
import { Chip } from './Chip'
import { Dialog } from './Dialog'
import { ErrorSummary, type FieldError } from './ErrorSummary'
import { ImageFrame } from './ImageFrame'
import { Notice } from './Notice'
import { SelectField } from './SelectField'
import { LoadingRegion, Skeleton } from './Skeleton'
import { StateView } from './StateView'
import { StatusBadge } from './StatusBadge'
import { TextField } from './TextField'
import { TextareaField } from './TextareaField'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { ui, states } = MESSAGES.vi

beforeAll(() => {
  installDialogStub()
  setLocation('/')
})

const described = (element: HTMLElement) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent)

describe('Button (K-05)', () => {
  it('mặc định type="button" để không gửi form ngoài ý muốn', () => {
    renderIntl(<Button>Gửi</Button>)
    expect(screen.getByRole('button', { name: 'Gửi' }).getAttribute('type')).toBe('button')
  })

  it('đang xử lý: vô hiệu, báo aria-busy, giữ chỗ cho nhãn và không bấm lặp được', () => {
    const onClick = vi.fn()
    renderIntl(
      <Button busy onClick={onClick}>
        Gửi
      </Button>,
    )
    const button = screen.getByRole('button')
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
    expect(button.hasAttribute('disabled')).toBe(true)
    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.textContent).toContain(ui.processing)
    expect(screen.getByText('Gửi').className).toContain('opacity-0')
  })
})

describe('buttonClass: không có hai lớp cùng đặt một thuộc tính (K-05)', () => {
  const utilities = (value: string) => value.split(' ')

  it.each(['primary', 'secondary', 'text', 'danger'] as const)(
    'biến thể %s chỉ có một màu viền',
    (variant) => {
      const colors = utilities(buttonClass({ variant })).filter((name) =>
        /^border-(?:transparent|primary|neutral-bg)$/.test(name),
      )
      expect(colors).toEqual([variant === 'secondary' ? 'border-primary' : 'border-transparent'])
    },
  )

  it.each(['md', 'lg', 'header'] as const)(
    'cỡ %s chỉ có một đệm ngang và một cỡ chữ gốc',
    (size) => {
      const base = utilities(buttonClass({ size })).filter((name) => !name.includes(':'))
      expect(base.filter((name) => name.startsWith('px-'))).toHaveLength(1)
      expect(base.filter((name) => /^text-(?:sm|base|\[\d+px\])$/.test(name))).toHaveLength(1)
    },
  )
})

describe('chip và liên kết mũi tên (K-05, K-06)', () => {
  it('chip báo trạng thái chọn bằng aria-pressed và không gửi form', () => {
    renderIntl(
      <>
        <Chip selected>Tất cả</Chip>
        <Chip selected={false}>Hồ bơi</Chip>
      </>,
    )
    const [all, pool] = screen.getAllByRole('button')
    expect(all?.getAttribute('aria-pressed')).toBe('true')
    expect(pool?.getAttribute('aria-pressed')).toBe('false')
    expect(pool?.getAttribute('type')).toBe('button')
  })

  it('liên kết mũi tên giữ tiền tố locale, mũi tên ẩn với trình đọc', () => {
    const { container } = renderIntl(<ArrowLink href="/rooms">All rooms</ArrowLink>, 'en')
    expect(screen.getByRole('link', { name: 'All rooms' }).getAttribute('href')).toBe('/en/rooms')
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('trường nhập (K-07, K-08)', () => {
  it('nhãn gắn với ô; bắt buộc có chữ cho trình đọc, không chỉ dấu *', () => {
    renderIntl(<TextField label="Email" required type="email" />)
    // jsdom ghép tên không giữ khoảng trắng đầu phần tử con; trình duyệt thì giữ.
    const input = screen.getByRole('textbox', { name: /^Email\s*\(bắt buộc\)$/ })
    expect(screen.getByText('*', { exact: false }).getAttribute('aria-hidden')).toBe('true')
    expect(input.hasAttribute('required')).toBe(true)
    expect(input.getAttribute('type')).toBe('email')
    expect(input.getAttribute('aria-invalid')).toBeNull()
    expect(input.getAttribute('aria-describedby')).toBeNull()
  })

  it('gợi ý và lỗi được đọc cùng ô, ô đánh dấu không hợp lệ', () => {
    renderIntl(<TextField label="Mã đặt phòng" hint="10 ký tự" error="Chưa đúng" />)
    const input = screen.getByRole('textbox', { name: 'Mã đặt phòng' })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(described(input)).toEqual(['10 ký tự', 'Chưa đúng'])
  })

  it('select và checkbox cũng gắn nhãn và lỗi', () => {
    renderIntl(
      <>
        <SelectField label="Chủ đề" error="Chọn một mục" options={[{ value: 'a', label: 'A' }]} />
        <CheckboxField label="Đồng ý" error="Cần đồng ý" />
      </>,
    )
    const select = screen.getByRole('combobox', { name: 'Chủ đề' })
    expect(described(select)).toEqual(['Chọn một mục'])
    const checkbox = screen.getByRole('checkbox', { name: 'Đồng ý' })
    expect(checkbox.getAttribute('aria-invalid')).toBe('true')
    expect(described(checkbox)).toEqual(['Cần đồng ý'])
  })

  it('textarea đếm ký tự theo maxLength và vẫn gọi onChange', () => {
    const onChange = vi.fn()
    renderIntl(<TextareaField label="Lời nhắn" maxLength={20} onChange={onChange} />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Lời nhắn' }), {
      target: { value: 'xin chào' },
    })
    expect(screen.getByText('8 / 20')).toBeTruthy()
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

describe('TextareaField có điều khiển', () => {
  it('bộ đếm theo giá trị truyền vào, kể cả khi bị đặt lại', () => {
    function Controlled() {
      const [value, setValue] = useState('xin chào')
      return (
        <>
          <TextareaField label="Ghi chú" maxLength={20} value={value} onChange={() => {}} />
          <button type="button" onClick={() => setValue('')}>
            Xóa
          </button>
        </>
      )
    }
    renderIntl(<Controlled />)
    expect(screen.getByText('8 / 20')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Xóa' }))
    expect(screen.getByText('0 / 20')).toBeTruthy()
  })
})

describe('ErrorSummary (K-09)', () => {
  function Form() {
    const [errors, setErrors] = useState<FieldError[]>([])
    return (
      <>
        <ErrorSummary errors={errors} />
        <button
          type="button"
          onClick={() => setErrors([{ fieldId: 'email', message: 'Nhập email' }])}
        >
          Gửi
        </button>
      </>
    )
  }

  it('không lỗi thì không hiện; sau khi gửi lỗi nhận focus và dẫn tới trường', () => {
    renderIntl(<Form />)
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Gửi' }))
    const summary = screen.getByRole('alert')
    expect(document.activeElement).toBe(summary)
    expect(screen.getByRole('link', { name: 'Nhập email' }).getAttribute('href')).toBe('#email')
  })
})

describe('Notice và StatusBadge (K-11, K-12)', () => {
  it('Notice tĩnh không có vai trò thông báo; nội dung xuất hiện sau thì có', () => {
    renderIntl(<Notice title="Lưu ý" />)
    expect(screen.queryByRole('status')).toBeNull()
    renderIntl(<Notice title="Đã lưu" tone="success" announce />)
    expect(screen.getByRole('status').textContent).toContain('Đã lưu')
    renderIntl(<Notice title="Thất bại" tone="error" announce />)
    expect(screen.getByRole('alert').textContent).toContain('Thất bại')
  })

  it('nhãn trạng thái luôn có chữ và icon', () => {
    const { container } = renderIntl(<StatusBadge tone="warning">Chờ</StatusBadge>)
    const badge = container.querySelector('[data-tone="warning"]')
    expect(badge?.textContent).toBe('Chờ')
    expect(badge?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('Dialog (K-13)', () => {
  function Harness({ busy }: { busy?: boolean }) {
    const [open, setOpen] = useState(true)
    return (
      <Dialog open={open} busy={busy} title="Xác nhận" onClose={() => setOpen(false)}>
        nội dung
      </Dialog>
    )
  }

  it('có tên theo tiêu đề và đóng được bằng nút', () => {
    renderIntl(<Harness />)
    expect(screen.getByRole('dialog', { name: 'Xác nhận' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: ui.close }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('đang xử lý: nút đóng vô hiệu và Escape (sự kiện cancel) bị chặn', () => {
    renderIntl(<Harness busy />)
    expect(screen.getByRole('button', { name: ui.close }).hasAttribute('disabled')).toBe(true)
    const cancel = new Event('cancel', { cancelable: true })
    screen.getByRole('dialog').dispatchEvent(cancel)
    expect(cancel.defaultPrevented).toBe(true)
  })
})

describe('trạng thái, tải và ảnh (K-14…K-19)', () => {
  it('StateView dùng h1 mặc định, h2 khi nằm trong trang', () => {
    renderIntl(<StateView icon={SearchX} title="Trống" description="Chưa có gì" />)
    renderIntl(<StateView icon={SearchX} title="Trong trang" description="…" level={2} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Trống')
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Trong trang')
  })

  it('vùng đang tải có chữ trạng thái, khối giữ chỗ ẩn với trình đọc', () => {
    const { container } = renderIntl(
      <LoadingRegion>
        <Skeleton className="h-4" />
      </LoadingRegion>,
    )
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true')
    expect(screen.getByText(states.loading)).toBeTruthy()
    expect(container.querySelector('.animate-pulse')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('ImageFrame: thiếu ảnh hoặc tải lỗi thì hiện khung thay thế', () => {
    renderIntl(<ImageFrame alt="" sizes="100vw" />)
    expect(screen.getByText(ui.imageUnavailable)).toBeTruthy()
  })

  it('ImageFrame: ảnh lỗi được thay, ảnh mới vẫn được thử', () => {
    const { container } = renderIntl(<ImageFrame src="/a.jpg" alt="Phòng" sizes="100vw" />)
    const image = screen.getByRole('img', { name: 'Phòng' })
    fireEvent.error(image)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText(ui.imageUnavailable)).toBeTruthy()
  })

  it('Breadcrumb: mục cuối là trang hiện tại; mobile chỉ còn mục cha', () => {
    renderIntl(
      <Breadcrumb
        items={[
          { label: 'Trang chủ', href: '/' },
          { label: 'Phòng', href: '/rooms' },
          { label: 'Phòng đôi' },
        ]}
      />,
    )
    expect(screen.getByText('Phòng đôi').getAttribute('aria-current')).toBe('page')
    const items = screen.getAllByRole('listitem')
    expect(items.map((li) => li.className.includes('hidden sm:flex'))).toEqual([true, false, true])
    expect(screen.getByRole('link', { name: 'Phòng' }).getAttribute('href')).toBe('/rooms')
  })
})
