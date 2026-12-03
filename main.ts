// The World in One Picture — Thursday 3 December 2026.
//
// A self-contained Node program that draws a 1024x1024 newspaper-style
// poster summing up the day's world news. Standard library only, no
// network, no clock, no randomness: every run writes identical bytes.
//
// The day's five stories (Reuters / Just Security / OneTurn roundups of
// 3 Dec 2026):
//   1. Strait of Hormuz — a tanker hits a sea mine and catches fire.
//   2. Kyiv — Russian strikes kill at least 25 across Ukraine.
//   3. Washington — Congress passes the Epstein Files Transparency Act II.
//   4. Nepal — the flood death toll reaches 5,366.
//   5. Jerusalem — Eisenkot's bid to unseat Netanyahu gains ground.
// Also today: Bitcoin falls 10%, a Denmark-France nuclear pact, and a
// Chinese space weapon test.

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------------------
// Canvas: a plain RGBA pixel buffer.
// ---------------------------------------------------------------------------

const PAPER = [247, 243, 232, 255]; // warm newsprint
const INK = [28, 28, 26, 255]; // near-black ink
const RED = [176, 26, 26, 255]; // headline red
const FAINT = [214, 208, 190, 255]; // graticule grey
const WHITE = [255, 255, 255, 255];

const img = Buffer.alloc(W * H * 4);

function fillCanvas(color) {
  for (let i = 0; i < W * H; i++) {
    img[i * 4] = color[0];
    img[i * 4 + 1] = color[1];
    img[i * 4 + 2] = color[2];
    img[i * 4 + 3] = color[3];
  }
}

function setPixel(x, y, color) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 4;
  img[i] = color[0];
  img[i + 1] = color[1];
  img[i + 2] = color[2];
  img[i + 3] = color[3];
}

function fillRect(x, y, w, h, color) {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, color);
  }
}

function fillCircle(cx, cy, r, color) {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    for (let xx = cx - dx; xx <= cx + dx; xx++) setPixel(xx, cy + dy, color);
  }
}

// Hollow rectangle border of the given thickness.
function strokeRect(x, y, w, h, t, color) {
  fillRect(x, y, w, t, color);
  fillRect(x, y + h - t, w, t, color);
  fillRect(x, y, t, h, color);
  fillRect(x + w - t, y, t, h, color);
}

// ---------------------------------------------------------------------------
// 5x7 pixel font, drawn by hand for this poster. Covers A-Z, 0-9, space and
// . , - ' : ! ? $ % + / ( ) & — every character the poster needs.
// ---------------------------------------------------------------------------

const FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
};

function drawChar(ch, x, y, s, color) {
  const glyph = FONT[ch] || FONT[' '];
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      if (glyph[row][col] === '1') fillRect(x + col * s, y + row * s, s, s, color);
    }
  }
}

// Each glyph advances 6 pixel-units (5 glyph + 1 gap); the last has no gap.
function textWidth(text, s) {
  if (text.length === 0) return 0;
  return text.length * 6 * s - s;
}

function drawText(text, x, y, s, color) {
  let cx = x;
  for (const ch of text) {
    drawChar(ch, cx, y, s, color);
    cx += 6 * s;
  }
}

// Bold by overprinting one pixel to the right.
function drawTextBold(text, x, y, s, color) {
  drawText(text, x, y, s, color);
  drawText(text, x + 1, y, s, color);
}

function drawTextCentered(text, y, s, color) {
  drawText(text, Math.round((W - textWidth(text, s)) / 2), y, s, color);
}

function drawTextCenteredBold(text, y, s, color) {
  drawTextBold(text, Math.round((W - textWidth(text, s)) / 2), y, s, color);
}

function rule(y) {
  fillRect(48, y, W - 96, 2, INK);
}

// ---------------------------------------------------------------------------
// Dot-matrix world map. Land is a hand-set list of lon/lat rectangles;
// every 6-degree cell whose centre falls inside one gets a dot.
// Equirectangular projection onto the map area below.
// ---------------------------------------------------------------------------

const MAP_X = 60;
const MAP_Y = 300;
const MAP_W = 904;
const MAP_H = 360;
const LAT_TOP = 83; // map top edge latitude; bottom is 83 - 141 = -58

// [lonMin, lonMax, latMin, latMax]
const LAND = [
  // North America
  [-168, -95, 50, 72],
  [-168, -60, 48, 60],
  [-125, -66, 25, 49],
  [-117, -83, 14, 32],
  [-83, -77, 7, 10],
  [-58, -20, 60, 84], // Greenland
  // South America
  [-80, -35, 5, 12],
  [-75, -35, -10, 5],
  [-73, -40, -35, -10],
  [-70, -55, -55, -35],
  // Europe
  [-11, 30, 36, 60],
  [5, 40, 55, 71],
  // Africa
  [-18, 35, 15, 32],
  [-18, 51, 5, 15],
  [-18, 40, -5, 5],
  [10, 35, -35, -5],
  // Middle East, Turkey and the Levant
  [35, 63, 12, 42],
  [28, 45, 29, 42],
  // Asia
  [43, 180, 50, 77],
  [50, 135, 40, 55],
  [65, 90, 8, 37],
  [95, 110, 5, 28],
  [100, 125, 20, 45],
  [127, 142, 31, 45],
  [95, 141, -11, 6],
  // Australia and New Zealand
  [113, 154, -40, -10],
  [146, 148, -43, -40],
  [166, 178, -47, -34],
];

function isLand(lon, lat) {
  for (const r of LAND) {
    if (lon >= r[0] && lon <= r[1] && lat >= r[2] && lat <= r[3]) return true;
  }
  return false;
}

function project(lon, lat) {
  const x = MAP_X + ((lon + 180) / 360) * MAP_W;
  const y = MAP_Y + ((LAT_TOP - lat) / 141) * MAP_H;
  return [Math.round(x), Math.round(y)];
}

// [lon, lat, number, place]
const MARKERS = [
  [56, 26, '1', 'HORMUZ'],
  [30, 50, '2', 'KYIV'],
  [-77, 39, '3', 'WASHINGTON'],
  [85, 28, '4', 'KATHMANDU'],
  [35, 32, '5', 'JERUSALEM'],
];

const LEGEND = [
  '1 HORMUZ - TANKER HITS SEA MINE, CATCHES FIRE',
  '2 KYIV - RUSSIAN STRIKES KILL AT LEAST 25',
  '3 WASHINGTON - CONGRESS PASSES EPSTEIN FILES BILL',
  '4 NEPAL - FLOOD DEATH TOLL NOW 5,366',
  '5 JERUSALEM - EISENKOT BID TO UNSEAT NETANYAHU GAINS',
];

// ---------------------------------------------------------------------------
// PNG encoder: RGBA rows, filter 0, zlib level 9, CRC32 chunks.
// ---------------------------------------------------------------------------

const CRC_TABLE = (function buildCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([len, typeAndData, crc]);
}

function encodePng() {
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    img.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Draw the poster.
// ---------------------------------------------------------------------------

function drawPoster() {
  fillCanvas(PAPER);

  // Double-rule frame.
  strokeRect(16, 16, W - 32, H - 32, 3, INK);
  strokeRect(28, 28, W - 56, H - 56, 1, INK);

  // Masthead.
  drawTextCenteredBold('THE WORLD IN ONE PICTURE', 52, 5, INK);
  rule(102);

  // Date line, red and prominent.
  drawTextCenteredBold('THURSDAY 3 DECEMBER 2026', 118, 4, RED);

  // Headline.
  drawTextCenteredBold('MINES, STRIKES AND FILES', 160, 6, INK);

  // Sublines.
  drawTextCentered(
    'TANKER HITS MINE IN HORMUZ - RUSSIAN STRIKES KILL AT LEAST 25 IN UKRAINE',
    218,
    2,
    INK,
  );
  drawTextCentered(
    'CONGRESS PASSES EPSTEIN FILES BILL - NEPAL FLOOD TOLL NOW 5,366',
    240,
    2,
    INK,
  );
  rule(268);

  // Map: faint graticule, then the land dots.
  for (const lon of [-150, -90, -30, 30, 90, 150]) {
    const x = Math.round(MAP_X + ((lon + 180) / 360) * MAP_W);
    fillRect(x, MAP_Y, 1, MAP_H, FAINT);
  }
  for (const lat of [60, 30, 0, -30]) {
    const y = Math.round(MAP_Y + ((LAT_TOP - lat) / 141) * MAP_H);
    fillRect(MAP_X, y, MAP_W, 1, FAINT);
  }
  for (let lon = -177; lon <= 177; lon += 6) {
    for (let lat = 81; lat >= -57; lat -= 6) {
      if (isLand(lon, lat)) {
        const p = project(lon, lat);
        fillCircle(p[0], p[1], 3, INK);
      }
    }
  }
  strokeRect(MAP_X - 8, MAP_Y - 8, MAP_W + 16, MAP_H + 16, 2, INK);

  // Numbered red markers on top of the map.
  for (const m of MARKERS) {
    const p = project(m[0], m[1]);
    fillCircle(p[0], p[1], 15, INK);
    fillCircle(p[0], p[1], 14, RED);
    drawText(m[2], p[0] - 5, p[1] - 7, 2, WHITE);
  }

  // Legend: the leading number is red, keying each line to its red marker.
  drawTextCentered('FIVE STORIES THAT DEFINED THE DAY', 682, 2, RED);
  const legendY = [712, 742, 772, 802, 832];
  for (let i = 0; i < LEGEND.length; i++) {
    const sp = LEGEND[i].indexOf(' ');
    drawText(LEGEND[i].slice(0, sp), 72, legendY[i], 2, RED);
    drawText(LEGEND[i].slice(sp + 1), 96, legendY[i], 2, INK);
  }

  // ALSO strip.
  rule(868);
  drawTextCentered(
    'ALSO - BITCOIN FALLS 10% - NUCLEAR PACT IN EUROPE - CHINA SPACE TEST',
    882,
    2,
    INK,
  );
  rule(912);

  // Footer.
  drawTextCentered(
    "ONE DAY - ONE IMAGE - THE WORLD'S NEWS OF 3 DECEMBER 2026",
    936,
    2,
    INK,
  );
}

function main() {
  drawPoster();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'entry.png'), encodePng());
}

main();
