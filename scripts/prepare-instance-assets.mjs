// Chạy trong bước build của image Docker (STG-WEB-02), trước `next build`.
//
// Ảnh của instance (`public/instance/`) không nằm trong Git. Bước này bảo đảm image mang đủ ảnh thật:
//   1. thay mọi liên kết tượng trưng bằng bản sao tệp đích (liên kết hỏng làm build thất bại);
//   2. kiểm `hero.json` bằng đúng schema của ứng dụng và kiểm từng tệp ảnh được khai.
// Thiếu `hero.json` cũng làm build thất bại, trừ khi build với `--build-arg INSTANCE_ASSETS=none`.
//
// Dùng:  node scripts/prepare-instance-assets.mjs [required|none]
import {
  cpSync,
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
} from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { HERO_SLOTS, parseHeroManifest } from '../src/features/website-config/hero-manifest.ts'

const mode = process.argv[2] ?? 'required'
const root = resolve(import.meta.dirname, '..')
const instance = join(root, 'public', 'instance')
const heroDir = join(instance, 'hero')
const manifestPath = join(heroDir, 'hero.json')
const problems = []
const shown = (path) => relative(root, path)

function fail() {
  console.error(`Ảnh instance không hợp lệ:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}

/** Thay liên kết tượng trưng bằng bản sao của đích; trả số tệp thường dưới thư mục. */
function materialize(directory) {
  let files = 0
  for (const name of readdirSync(directory)) {
    const path = join(directory, name)
    if (lstatSync(path).isSymbolicLink()) {
      let target
      try {
        target = realpathSync(path)
      } catch {
        problems.push(`${shown(path)}: liên kết trỏ tới tệp không có trong build context`)
        continue
      }
      rmSync(path)
      cpSync(target, path, { recursive: true })
    }
    files += lstatSync(path).isDirectory() ? materialize(path) : 1
  }
  return files
}

if (mode !== 'required' && mode !== 'none') {
  problems.push('INSTANCE_ASSETS chỉ nhận "required" hoặc "none"')
  fail()
}

if (!existsSync(manifestPath)) {
  if (mode === 'required') {
    problems.push(
      `thiếu ${shown(manifestPath)}; đặt ảnh instance vào build context, hoặc build với --build-arg INSTANCE_ASSETS=none nếu instance không có banner`,
    )
    fail()
  }
}

const files = existsSync(instance) ? materialize(instance) : 0
if (problems.length > 0) fail()

let slots = []
if (existsSync(manifestPath)) {
  const manifest = parseHeroManifest(readFileSync(manifestPath, 'utf8'))
  if (!manifest) {
    problems.push(`${shown(manifestPath)}: sai định dạng, ứng dụng sẽ bỏ toàn bộ banner`)
    fail()
  }
  slots = Object.entries(manifest)
  for (const [slot, entry] of slots) {
    const image = join(heroDir, entry.file)
    if (!existsSync(image) || !statSync(image).isFile() || statSync(image).size === 0) {
      problems.push(`vị trí "${slot}": thiếu hoặc rỗng tệp ${shown(image)}`)
    }
  }
  if (mode === 'required' && slots.length === 0) problems.push('hero.json không khai vị trí nào')
}
if (problems.length > 0) fail()

const missing = HERO_SLOTS.filter((slot) => !slots.some(([name]) => name === slot))
console.log(
  `Ảnh instance: ${files} tệp, ${slots.length} vị trí banner` +
    (missing.length > 0
      ? `; vị trí không khai (dùng biến thể không ảnh): ${missing.join(', ')}`
      : ''),
)
