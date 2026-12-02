#!/usr/bin/env node
// scripts/generate-icons.mjs — render the committed icon PNGs from the
// geometry of src/app/icon.svg (dark rounded tile, signal green check):
// public/icon-512.png, public/icon-192.png, public/maskable-512.png, and
// src/app/apple-icon.png. Pure Node (zlib only): the rasterizer is the
// single source of truth, so the icons regenerate identically on any
// machine with no browser or image dependency. Same pipeline pattern as
// og.png: committed generator, committed artifacts, and the page itself
// still ships zero images (AGENTS.md rule 7) — these are platform icons
// that live outside the page flow.

import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const TILE = { r: 29, g: 36, b: 31 } // #1d241f
const CHECK = { r: 47, g: 158, b: 99 } // #2f9e63

/* Check polyline in the 32x32 icon space, with stroke width. The standard
   mark mirrors src/app/icon.svg exactly; the maskable variant shrinks the
   glyph into the safe zone (circle of radius 40% of the icon). */
const CHECK_STD = {
  points: [
    [9.5, 16.5],
    [14, 21],
    [22.5, 11.5],
  ],
  width: 3.2,
}
const CHECK_SAFE = {
  points: [
    [11.5, 16.5],
    [15, 20],
    [21.5, 12.5],
  ],
  width: 2.6,
}

/* Variants: rounded tiles for the standard icons, full-bleed squares for
   maskable (platform masks crop the edges) and apple (iOS rounds corners
   itself). */
const VARIANTS = [
  { size: 512, out: 'public/icon-512.png', rounded: true, check: CHECK_STD },
  { size: 192, out: 'public/icon-192.png', rounded: true, check: CHECK_STD },
  { size: 512, out: 'public/maskable-512.png', rounded: false, check: CHECK_SAFE },
  { size: 180, out: 'src/app/apple-icon.png', rounded: false, check: CHECK_STD },
]

const SUB = 4 // x4 supersampling grid per pixel

function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}

/* Signed distance to the tile edge; negative inside. */
function tileSDF(px, py, rounded) {
  if (!rounded) {
    return -Math.min(Math.min(px, py), Math.min(32 - px, 32 - py))
  }
  const hx = 15
  const hy = 15
  const r = 8
  const qx = Math.abs(px - 16) - (hx - r)
  const qy = Math.abs(py - 16) - (hy - r)
  const ax = Math.max(qx, 0)
  const ay = Math.max(qy, 0)
  return Math.min(Math.max(ax, ay), 0) + Math.hypot(ax, ay) - r
}

/* Signed distance to the stroked check: distance to the polyline minus
   half the stroke width (round caps and joins fall out of the capsule
   union). */
function checkSDF(px, py, check) {
  const pts = check.points
  let d = Infinity
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i]
    const [bx, by] = pts[i + 1]
    const abx = bx - ax
    const aby = by - ay
    const t = clamp01(((px - ax) * abx + (py - ay) * aby) / (abx * abx + aby * aby))
    d = Math.min(d, Math.hypot(px - (ax + abx * t), py - (ay + aby * t)))
  }
  return d - check.width / 2
}

function coverage(px, py, sdf) {
  return clamp01(0.5 - sdf(px, py))
}

function render({ size, rounded, check }) {
  const scale = size / 32
  const step = 1 / SUB
  const rows = []
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 4)
    row[0] = 0 // filter type: none
    for (let x = 0; x < size; x++) {
      let tileA = 0
      let checkA = 0
      for (let sy = 0; sy < SUB; sy++) {
        for (let sx = 0; sx < SUB; sx++) {
          const px = (x + (sx + 0.5) * step) / scale
          const py = (y + (sy + 0.5) * step) / scale
          tileA += coverage(px, py, (qx, qy) => tileSDF(qx, qy, rounded))
          checkA += coverage(px, py, (qx, qy) => checkSDF(qx, qy, check))
        }
      }
      tileA /= SUB * SUB
      checkA /= SUB * SUB
      // Check stroke over tile, then over transparent background.
      const base = { r: TILE.r, g: TILE.g, b: TILE.b, a: tileA }
      const ink = { r: CHECK.r, g: CHECK.g, b: CHECK.b, a: checkA }
      const outA = ink.a + base.a * (1 - ink.a)
      const o = 1 + x * 4
      if (outA === 0) {
        row[o] = 0
        row[o + 1] = 0
        row[o + 2] = 0
        row[o + 3] = 0
      } else {
        row[o] = Math.round((ink.r * ink.a + base.r * base.a * (1 - ink.a)) / outA)
        row[o + 1] = Math.round((ink.g * ink.a + base.g * base.a * (1 - ink.a)) / outA)
        row[o + 2] = Math.round((ink.b * ink.a + base.b * base.a * (1 - ink.a)) / outA)
        row[o + 3] = Math.round(outA * 255)
      }
    }
    rows.push(row)
  }
  return Buffer.concat(rows)
}

/* Minimal PNG encoder: RGBA, 8-bit, no interlace. */
const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c
  }
  return table
})()

function crc32(buf) {
  let c = 0xffffffff
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

function encodePNG(raw, size) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

for (const variant of VARIANTS) {
  const png = encodePNG(render(variant), variant.size)
  writeFileSync(join(root, variant.out), png)
  console.log(`OK: wrote ${variant.out} (${png.length} bytes)`)
}
