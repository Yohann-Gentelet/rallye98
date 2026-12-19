'use strict';
// Pixel drawing for the HUD layer: a 5 × 7 bitmap face and shapes with no
// anti-aliasing, so menus share the hard pixels of the 3D scene. Callers keep
// the 960 × 540 layout space. Everything here lands on whole canvas pixels.
function bitmapFace(rows, space) {
  const glyphs = {};
  for (const line of rows.trim().split('\n')) glyphs[line[0]] = line.slice(2).split('/');
  const height = glyphs.A.length;
  glyphs[' '] = Array(height).fill('.'.repeat(space));
  return { glyphs, height };
}
// The 5 × 7 face, for everything the grid has room for.
const mainFace = bitmapFace(`
A .###./#...#/#...#/#####/#...#/#...#/#...#
B ####./#...#/#...#/####./#...#/#...#/####.
C .###./#...#/#..../#..../#..../#...#/.###.
D ####./#...#/#...#/#...#/#...#/#...#/####.
E #####/#..../#..../####./#..../#..../#####
F #####/#..../#..../####./#..../#..../#....
G .###./#...#/#..../#.###/#...#/#...#/.###.
H #...#/#...#/#...#/#####/#...#/#...#/#...#
I ###/.#./.#./.#./.#./.#./###
J ..###/...#./...#./...#./...#./#..#./.##..
K #...#/#..#./#.#../##.../#.#../#..#./#...#
L #..../#..../#..../#..../#..../#..../#####
M #...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#
N #...#/##..#/##..#/#.#.#/#..##/#..##/#...#
O .###./#...#/#...#/#...#/#...#/#...#/.###.
P ####./#...#/#...#/####./#..../#..../#....
Q .###./#...#/#...#/#...#/#.#.#/#..#./.##.#
R ####./#...#/#...#/####./#.#../#..#./#...#
S .####/#..../#..../.###./....#/....#/####.
T #####/..#../..#../..#../..#../..#../..#..
U #...#/#...#/#...#/#...#/#...#/#...#/.###.
V #...#/#...#/#...#/#...#/#...#/.#.#./..#..
W #...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#
X #...#/#...#/.#.#./..#../.#.#./#...#/#...#
Y #...#/#...#/.#.#./..#../..#../..#../..#..
Z #####/....#/...#./..#../.#.../#..../#####
0 .###./#...#/#..##/#.#.#/##..#/#...#/.###.
1 ..#../.##../..#../..#../..#../..#../.###.
2 .###./#...#/....#/...#./..#../.#.../#####
3 ####./....#/....#/.###./....#/....#/####.
4 ...#./..##./.#.#./#..#./#####/...#./...#.
5 #####/#..../####./....#/....#/#...#/.###.
6 .###./#..../#..../####./#...#/#...#/.###.
7 #####/....#/...#./..#../..#../..#../..#..
8 .###./#...#/#...#/.###./#...#/#...#/.###.
9 .###./#...#/#...#/.####/....#/....#/.###.
. ./././././#/#
, ../../../../../.#/#.
: ././#/././#/.
; ../../.#/../.#/#./..
! #/#/#/#/#/./#
? .###./#...#/....#/...#./..#../...../..#..
' #/#/././././.
" #.#/#.#/.../.../.../.../...
- .../.../.../###/.../.../...
– ..../..../..../####/..../..../....
+ .../.../.#./###/.#./.../...
/ ..#/..#/.#./.#./.#./#../#..
( .#/#./#./#./#./#./.#
) #./.#/.#/.#/.#/.#/#.
% ##..#/##.#./...#./..#../.#.../.#.##/#..##
& .##../#..#./#.#../.#.../#.#.#/#..#./.##.#
= ..../..../####/..../####/..../....
< .../..#/.#./#../.#./..#/...
> .../#../.#./..#/.#./#../...
‹ .../..#/.#./#../.#./..#/...
› .../#../.#./..#/.#./#../...
* .../.../#.#/.#./#.#/.../...
# ...../.#.#./#####/.#.#./#####/.#.#./.....
_ ...../...../...../...../...../...../#####
· ./././#/././.
• ../../../##/##/../..
… ...../...../...../...../...../...../#.#.#
← ...../..#../.#.../#####/.#.../..#../.....
→ ...../..#../...#./#####/...#./..#../.....
↑ ..#../.###./#.#.#/..#../..#../..#../..#..
↓ ..#../..#../..#../..#../#.#.#/.###./..#..
▲ ...../...../..#../.###./#####/...../.....
▼ ...../...../#####/.###./..#../...../.....
◄ .../..#/.##/###/.##/..#/...
► .../#../##./###/##./#../...
× ...../#...#/.#.#./..#../.#.#./#...#/.....
○ ...../.###./#...#/#...#/#...#/.###./.....
△ ...../..#../.#.#./.#.#./#...#/#####/.....
□ ...../#####/#...#/#...#/#...#/#####/.....
● ...../.###./#####/#####/#####/.###./.....
★ ...#.../...#.../#######/.#####./..###../.##.##./.#...#.
⌫ ...######/..#.....#/.#..#.#.#/#....#..#/.#..#.#.#/..#.....#/...######`, 3);
// A 3 × 5 face for small print on the 320 × 180 grid of a stage.
const microFace = bitmapFace(`
A .#./#.#/###/#.#/#.#
B ##./#.#/##./#.#/##.
C .##/#../#../#../.##
D ##./#.#/#.#/#.#/##.
E ###/#../##./#../###
F ###/#../##./#../#..
G .##/#../#.#/#.#/.##
H #.#/#.#/###/#.#/#.#
I #/#/#/#/#
J ..#/..#/..#/#.#/.#.
K #.#/#.#/##./#.#/#.#
L #../#../#../#../###
M #...#/##.##/#.#.#/#...#/#...#
N #..#/##.#/#.##/#..#/#..#
O .#./#.#/#.#/#.#/.#.
P ##./#.#/##./#../#..
Q .##./#..#/#..#/#.#./.#.#
R ##./#.#/##./#.#/#.#
S .##/#../.#./..#/##.
T ###/.#./.#./.#./.#.
U #.#/#.#/#.#/#.#/###
V #.#/#.#/#.#/#.#/.#.
W #...#/#...#/#.#.#/##.##/#...#
X #.#/#.#/.#./#.#/#.#
Y #.#/#.#/.#./.#./.#.
Z ###/..#/.#./#../###
0 ###/#.#/#.#/#.#/###
1 .#./##./.#./.#./###
2 ##./..#/.#./#../###
3 ##./..#/.#./..#/##.
4 #.#/#.#/###/..#/..#
5 ###/#../##./..#/##.
6 .##/#../###/#.#/###
7 ###/..#/.#./.#./.#.
8 ###/#.#/###/#.#/###
9 ###/#.#/###/..#/##.
. ././././#
, ../../../.#/#.
: ./#/./#/.
; ../.#/../.#/#.
! #/#/#/./#
? ##./..#/.#./.../.#.
' #/#/././.
" #.#/#.#/.../.../...
- ../../##/../..
– .../.../###/.../...
+ .../.#./###/.#./...
/ ..#/..#/.#./#../#..
( .#/#./#./#./.#
) #./.#/.#/.#/#.
% #.#/..#/.#./#../#.#
& .#./#.#/.#./#.#/.##
= .../###/.../###/...
< ..#/.#./#../.#./..#
> #../.#./..#/.#./#..
‹ ../.#/#./.#/..
› ../#./.#/#./..
_ .../.../.../.../###
· ././#/./.
• ../##/##/../..
… ...../...../...../...../#.#.#
← ..../.#../####/.#../....
→ ..../..#./####/..#./....
↑ .#./###/.#./.#./.#.
↓ .#./.#./.#./###/.#.
▲ .../.#./###/.../...
▼ .../###/.#./.../...
◄ ..#/.##/###/.##/..#
► #../##./###/##./#..
× .../#.#/.#./#.#/...
○ .#./#.#/#.#/#.#/.#.
△ .#./.#./#.#/#.#/###
□ ###/#.#/#.#/#.#/###
● .#./###/###/###/.#.
★ ..#../#####/.###./.#.#./.....
⌫ ..###/.#.##/#..##/.#.##/..###`, 2);
const SLANT = 0.25;
// Face, integer pixel scale and weight for text whose old point size comes to
// `p` canvas pixels. The same rule serves both grids: the stage grid is half
// as fine, so it lands one step down and its small print on the micro face.
function typeFace(p) {
  if (p < 5.9) return { font: microFace, s: 1, bold: 0 };
  const s = p < 13.3 ? 1 : p < 27.3 ? 2 : p < 46.6 ? 3 : 6;
  return { font: mainFace, s, bold: s > 1 ? Math.ceil(s / 2) : p >= 9.9 ? 1 : 0 };
}
const sheets = new Map();
// One strip of every glyph for a face, scale, weight, slant and colour.
function glyphSheet({ font, s, bold }, italic, color) {
  const key = font.height + '|' + s + '|' + bold + '|' + italic + '|' + color;
  let found = sheets.get(key);
  if (found) return found;
  const h = font.height * s,
    lean = (r) => (italic ? Math.floor((h - 1 - r) * SLANT) : 0),
    cells = {};
  let width = 0;
  for (const ch in font.glyphs) {
    cells[ch] = { x: width, w: font.glyphs[ch][0].length * s + bold + lean(0) };
    width += cells[ch].w + 1;
  }
  const el = document.createElement('canvas');
  el.width = width;
  el.height = h;
  const g = el.getContext('2d');
  g.fillStyle = color;
  for (const ch in font.glyphs)
    font.glyphs[ch].forEach((row, j) => {
      for (let i = 0; i < row.length; i++)
        if (row[i] === '#')
          for (let r = j * s; r < (j + 1) * s; r++) g.fillRect(cells[ch].x + i * s + lean(r), r, s + bold, 1);
    });
  found = { el, cells, h, lean: lean(0) };
  sheets.set(key, found);
  return found;
}
// Upper case, with accents split off so they can be dotted above the capital.
const letters = (str) => String(str).toUpperCase().normalize('NFD');
const accent = (ch) => ch >= '\u0300' && ch <= '\u036f';
function textPixels(str, { font, s, bold }) {
  let w = 0;
  for (const ch of letters(str))
    if (!accent(ch)) w += (font.glyphs[ch] ?? font.glyphs['?'])[0].length * s + bold + s;
  return Math.max(0, w - s);
}
// Text with its baseline at (x, y) in the context's current space.
function pixelText(g, str, x, y, size, color, align = 'left', slanted = false) {
  const m = g.getTransform(),
    k = Math.hypot(m.a, m.b),
    face = typeFace(size * k),
    { s, bold } = face,
    // Only headline sizes lean: a one-pixel shear costs small text its shape.
    italic = slanted && s > 1,
    strip = glyphSheet(face, italic, color),
    w = textPixels(str, face),
    // Whole scanlines: the CRT shows 180, so the menu grid has two rows each.
    rows = Math.max(1, Math.round(g.canvas.height / 180));
  let px = Math.round(m.a * x + m.c * y + m.e - (align === 'center' ? w / 2 : align === 'right' ? w : 0));
  const top = rows * Math.round((m.b * x + m.d * y + m.f - strip.h) / rows);
  const shade = g.shadowBlur > 0 && glyphSheet(face, italic, g.shadowColor),
    blur = g.shadowBlur;
  g.shadowBlur = 0;
  g.setTransform(1, 0, 0, 1, 0, 0);
  let last = px;
  for (const ch of letters(str)) {
    if (accent(ch)) {
      // Two dots for a diaeresis, one for anything else.
      g.fillStyle = color;
      const small = face.font === microFace,
        dots = ch === '\u0308' ? (small ? [0, 2] : [1, 3]) : [small ? 1 : 2];
      for (const d of dots) g.fillRect(last + d * s + strip.lean, top - 2 * s, s + bold, s);
      continue;
    }
    const cell = strip.cells[ch] ?? strip.cells['?'];
    if (shade) g.drawImage(shade.el, cell.x, 0, cell.w, strip.h, px + s, top + s, cell.w, strip.h);
    g.drawImage(strip.el, cell.x, 0, cell.w, strip.h, px, top, cell.w, strip.h);
    last = px;
    px += cell.w - strip.lean + s;
  }
  g.setTransform(m);
  g.shadowBlur = blur;
}
// Width in layout units of text drawn at `size` with no extra scale.
function textWidth(g, str, size) {
  return (textPixels(str, typeFace((size * g.canvas.width) / 960)) * 960) / g.canvas.width;
}
function hardPoly(g, col, p) {
  const m = g.getTransform(),
    n = p.length / 2,
    xs = [],
    ys = [];
  let top = Infinity,
    bottom = -Infinity;
  for (let i = 0; i < n; i++) {
    xs[i] = m.a * p[2 * i] + m.c * p[2 * i + 1] + m.e;
    ys[i] = m.b * p[2 * i] + m.d * p[2 * i + 1] + m.f;
    top = Math.min(top, ys[i]);
    bottom = Math.max(bottom, ys[i]);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = col;
  const end = Math.min(g.canvas.height, Math.round(bottom));
  for (let y = Math.max(0, Math.round(top)); y < end; y++) {
    const cy = y + 0.5,
      hits = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (ys[i] <= cy !== ys[j] <= cy) hits.push(xs[i] + ((cy - ys[i]) * (xs[j] - xs[i])) / (ys[j] - ys[i]));
    }
    hits.sort((a, b) => a - b);
    for (let k = 0; k + 1 < hits.length; k += 2) {
      const a = Math.round(hits[k]),
        b = Math.round(hits[k + 1]);
      if (b > a) g.fillRect(a, y, b - a, 1);
    }
  }
  g.setTransform(m);
}
function hardRect(g, col, x, y, w, h) {
  const m = g.getTransform();
  if (m.b || m.c) return hardPoly(g, col, [x, y, x + w, y, x + w, y + h, x, y + h]);
  if (!w || !h) return;
  const edge = (a, b) => {
    const low = Math.round(Math.min(a, b)),
      high = Math.round(Math.max(a, b));
    return [low, Math.max(1, high - low)];
  };
  const [x0, wide] = edge(m.a * x + m.e, m.a * (x + w) + m.e),
    [y0, tall] = edge(m.d * y + m.f, m.d * (y + h) + m.f);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = col;
  g.fillRect(x0, y0, wide, tall);
  g.setTransform(m);
}
function hardDisc(g, col, x, y, r) {
  const m = g.getTransform(),
    k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)),
    cx = m.a * x + m.c * y + m.e,
    cy = m.b * x + m.d * y + m.f,
    R = r * k;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = col;
  for (let row = Math.round(cy - R); row < Math.round(cy + R); row++) {
    const half = Math.sqrt(Math.max(0, R * R - (row + 0.5 - cy) ** 2)),
      a = Math.round(cx - half),
      b = Math.round(cx + half);
    if (b > a) g.fillRect(a, row, b - a, 1);
  }
  g.setTransform(m);
}
// A polyline of flat [x, y, x, y …] points, stamped with a round brush. The
// brush goes through a mask first so a translucent colour never overlaps itself.
let lineMask = null;
function hardLine(g, col, width, p, closed = false) {
  const m = g.getTransform(),
    W = g.canvas.width,
    H = g.canvas.height,
    d = Math.max(1, Math.round(width * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)))),
    n = p.length / 2;
  if (n < 2) return;
  if (!lineMask || lineMask.length !== W * H) lineMask = new Uint8Array(W * H);
  const brush = [];
  for (let j = 0; j < d; j++) {
    const half = d < 3 ? d / 2 : Math.sqrt(Math.max(0, (d * d) / 4 - (j + 0.5 - d / 2) ** 2));
    brush.push([Math.round(d / 2 - half), Math.round(d / 2 + half)]);
  }
  let left = W,
    right = 0,
    top = H,
    bottom = 0;
  function stamp(x, y) {
    for (let j = 0; j < d; j++) {
      const row = y + j;
      if (row < 0 || row >= H) continue;
      const a = Math.max(0, x + brush[j][0]),
        b = Math.min(W, x + brush[j][1]);
      if (b > a) lineMask.fill(1, row * W + a, row * W + b);
    }
    left = Math.min(left, x);
    right = Math.max(right, x + d);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y + d);
  }
  const at = (i) => [
    Math.round(m.a * p[2 * i] + m.c * p[2 * i + 1] + m.e - d / 2),
    Math.round(m.b * p[2 * i] + m.d * p[2 * i + 1] + m.f - d / 2),
  ];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    let [x, y] = at(i);
    const [x1, y1] = at((i + 1) % n),
      dx = Math.abs(x1 - x),
      dy = Math.abs(y1 - y),
      sx = x < x1 ? 1 : -1,
      sy = y < y1 ? 1 : -1;
    if (dx + dy > 4 * (W + H)) continue;
    let err = dx - dy;
    for (;;) {
      stamp(x, y);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
    }
  }
  left = Math.max(0, left);
  right = Math.min(W, right);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = col;
  for (let y = Math.max(0, top); y < Math.min(H, bottom); y++) {
    let start = -1;
    for (let x = left; x <= right; x++) {
      const on = x < right && lineMask[y * W + x];
      if (on && start < 0) start = x;
      else if (!on && start >= 0) {
        g.fillRect(start, y, x - start, 1);
        start = -1;
      }
    }
    lineMask.fill(0, y * W + left, y * W + right);
  }
  g.setTransform(m);
}
