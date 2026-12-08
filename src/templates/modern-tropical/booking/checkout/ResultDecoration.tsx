// Trang trí của card kết quả (mockup FE-07-S05 v02): đồi nhạt, khách sạn và cọ bên phải, tia chúc mừng quanh dấu
// kiểm. Chỉ là hình vẽ nhẹ, ẩn với trình đọc màn hình và không nhận thao tác. Màu đến từ sắc độ của card
// (`theme.css`, `.mt-result-card`), nên không màu nào nằm ở đây.

/** Hai dải đồi mờ dọc theo chân vùng tiêu đề. */
function Hills() {
  return (
    <svg
      viewBox="0 0 1440 300"
      preserveAspectRatio="none"
      className="mt-result-hills"
      fill="currentColor"
    >
      <path
        d="M0 190C60 150 130 122 205 128C300 136 360 200 470 232C560 258 640 262 720 300H0Z"
        opacity="0.17"
      />
      <path
        d="M640 300C760 262 900 214 1020 176C1120 144 1170 92 1260 84C1330 78 1380 62 1440 14V300Z"
        opacity="0.15"
      />
      <path d="M0 264C240 238 420 286 700 276C980 266 1200 214 1440 236V300H0Z" opacity="0.1" />
    </svg>
  )
}

const PALM_LEAVES =
  'M0 0C-12 -14 -30 -14 -40 -4C-26 -8 -12 -5 0 0ZM0 0C-4 -18 -18 -28 -34 -28C-20 -22 -9 -12 0 0Z' +
  'M0 0C4 -18 18 -28 34 -28C20 -22 9 -12 0 0ZM0 0C12 -14 30 -14 40 -4C26 -8 12 -5 0 0Z' +
  'M0 0C-14 -3 -27 6 -30 20C-21 9 -11 3 0 0ZM0 0C14 -3 27 6 30 20C21 9 11 3 0 0Z'

function Palm({ x, y, height, scale }: { x: number; y: number; height: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d={`M-3 ${height}C-1 ${height * 0.6} -2 ${height * 0.3} -1 0H2C4 ${height * 0.3} 3 ${height * 0.6} 4 ${height}Z`}
      />
      <path d={PALM_LEAVES} transform={`scale(${scale})`} />
    </g>
  )
}

/** Cửa sổ của một khối nhà: lưới `columns` × `rows` bắt đầu tại (`x`, `y`). */
function Windows({ x, y, columns, rows }: { x: number; y: number; columns: number; rows: number }) {
  return Array.from({ length: columns * rows }, (_, at) => (
    <rect
      key={at}
      x={x + (at % columns) * 22}
      y={y + Math.floor(at / columns) * 26}
      width="11"
      height="15"
      rx="1.5"
    />
  ))
}

function Hotel() {
  return (
    <svg viewBox="0 0 360 170" className="mt-result-hotel" fill="currentColor">
      <g opacity="0.34">
        <path d="M112 164V62L180 38V164Z" />
        <path d="M180 38L236 56V164H180Z" opacity="0.7" />
        <path d="M82 164V98H112V164ZM236 94H280V164H236Z" opacity="0.75" />
        <path d="M108 62L180 34L240 54V60L180 42L112 66Z" />
      </g>
      <g className="mt-result-windows">
        <Windows x={122} y={76} columns={3} rows={3} />
        <Windows x={190} y={70} columns={2} rows={3} />
        <Windows x={90} y={108} columns={1} rows={2} />
        <Windows x={244} y={106} columns={2} rows={2} />
      </g>
      <g opacity="0.4">
        <Palm x={72} y={82} height={84} scale={1} />
        <Palm x={30} y={122} height={44} scale={0.6} />
        <Palm x={310} y={52} height={112} scale={0.95} />
      </g>
      <path d="M0 162C90 154 220 158 360 150V170H0Z" opacity="0.18" />
    </svg>
  )
}

export function ResultScenery() {
  return (
    <div aria-hidden className="mt-result-scenery">
      <Hills />
      <Hotel />
    </div>
  )
}

/** Tia chúc mừng hai bên dấu kiểm; chỉ cho đặt phòng đã xác nhận còn trọn vẹn. */
export function Sparkles() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 280 100"
      className="mt-result-sparkles"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      {[false, true].map((mirrored) => (
        <g key={String(mirrored)} transform={mirrored ? 'translate(280 0) scale(-1 1)' : undefined}>
          <path d="M52 17L58 33" strokeWidth="6" opacity="0.5" />
          <path d="M13 42L35 54" strokeWidth="6" />
          <path d="M55 77L60 79" strokeWidth="7" />
          <path d="M13 90L28 84" strokeWidth="6" opacity="0.35" />
        </g>
      ))}
    </svg>
  )
}
