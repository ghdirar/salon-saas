const fs = require('fs')
const zlib = require('zlib')
const path = require('path')

function crc32(buf) {
  let c
  const table = []
  for (let n = 0; n < 256; n++) {
    c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(data.length, 0)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf])
}

function makePng(size, fg, bg, cornerRatio) {
  const corner = Math.round(size * cornerRatio)
  const raw = Buffer.alloc(size * (1 + size * 4))
  function inRoundedBox(x, y) {
    if (x >= corner && x < size - corner) return true
    if (y >= corner && y < size - corner) return true
    const cx = x < corner ? corner : size - corner
    const cy = y < corner ? corner : size - corner
    const dx = x - cx
    const dy = y - cy
    return dx * dx + dy * dy <= corner * corner
  }
  // Simple centered "S"-like stripe pattern using a thick diagonal band, to
  // give the icon some visual distinction without needing a font renderer.
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4)
    raw[rowStart] = 0 // filter: none
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4
      const inBox = inRoundedBox(x, y)
      let r, g, b, a
      if (!inBox) {
        ;[r, g, b, a] = [0, 0, 0, 0]
      } else {
        // Letter "S"-ish glyph: three horizontal bands forming a zigzag.
        const m = size * 0.2
        const w = size - 2 * m
        const bandH = w * 0.22
        const lx = x - m
        const ly = y - m
        let isLetter = false
        if (lx >= 0 && lx <= w && ly >= 0 && ly <= w) {
          const top = ly < bandH
          const mid = ly >= w / 2 - bandH / 2 && ly < w / 2 + bandH / 2
          const bot = ly >= w - bandH
          const leftBar = lx < w * 0.18
          const rightBar = lx >= w * 0.82
          if (top) isLetter = true
          else if (mid) isLetter = true
          else if (bot) isLetter = true
          else if (ly < w / 2 && rightBar) isLetter = true
          else if (ly >= w / 2 && leftBar) isLetter = true
        }
        if (isLetter) {
          ;[r, g, b, a] = [...bg, 255]
        } else {
          ;[r, g, b, a] = [...fg, 255]
        }
      }
      raw[idx] = r
      raw[idx + 1] = g
      raw[idx + 2] = b
      raw[idx + 3] = a
    }
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const idat = zlib.deflateSync(raw, { level: 9 })
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const purple = [124, 58, 237] // #7c3aed
const white = [255, 255, 255]

const outDir = path.join(__dirname, '..', 'public')
fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), makePng(192, purple, white, 0.22))
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), makePng(512, purple, white, 0.22))
console.log('Icons written.')
