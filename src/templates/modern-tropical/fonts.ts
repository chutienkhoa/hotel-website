import localFont from 'next/font/local'

// Phông đóng gói cục bộ (U-5): build và trình duyệt không gọi máy chủ phông bên ngoài. Nguồn và giấy phép:
// ./fonts/README.md. Mỗi subset là một họ riêng giới hạn bằng `unicode-range`; `next/font` yêu cầu giá trị
// viết trực tiếp nên không gộp bằng vòng lặp. Không dùng `adjustFontFallback`: họ dự phòng chèn giữa chuỗi
// sẽ nuốt ký tự của subset đứng sau.

const bodyVietnamese = localFont({
  src: './fonts/reddit-sans-vietnamese.woff2',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
  preload: true,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB',
    },
  ],
})

const bodyLatinExt = localFont({
  src: './fonts/reddit-sans-latin-ext.woff2',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    },
  ],
})

const bodyLatin = localFont({
  src: './fonts/reddit-sans-latin.woff2',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
  preload: true,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    },
  ],
})

// Chữ viết tay của chữ giới thiệu trên banner (ADR 027) và trích dẫn cuối trang Giới thiệu (ADR 028), các ngoại
// lệ của ADR 021. Tiêu đề trang dùng phông
// này nên preload hai subset của nội dung Việt và Anh; trình duyệt chỉ tải thêm `latin-ext` khi có ký tự cần dùng.
const scriptVietnamese = localFont({
  src: './fonts/oooh-baby-vietnamese.woff2',
  weight: '400',
  style: 'normal',
  display: 'swap',
  preload: true,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB',
    },
  ],
})

const scriptLatinExt = localFont({
  src: './fonts/oooh-baby-latin-ext.woff2',
  weight: '400',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    },
  ],
})

const scriptLatin = localFont({
  src: './fonts/oooh-baby-latin.woff2',
  weight: '400',
  style: 'normal',
  display: 'swap',
  preload: true,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    },
  ],
})

const stack = (fonts: { style: { fontFamily: string } }[], generic: string) =>
  [...fonts.map((font) => font.style.fontFamily), generic].join(', ')

// Một phông cho cả template, là phông của thanh menu (ADR 021): tiêu đề và thân chỉ khác trọng lượng,
// cỡ và giãn chữ (token trong `theme.css`).
const sans = stack([bodyVietnamese, bodyLatinExt, bodyLatin], 'system-ui, sans-serif')

const script = stack([scriptVietnamese, scriptLatinExt, scriptLatin], 'cursive')

/** Biến CSS đặt trên `<html>`. */
export const fontVariables: Record<string, string> = {
  '--ds-font-heading': sans,
  '--ds-font-body': sans,
  '--ds-font-script': script,
}
