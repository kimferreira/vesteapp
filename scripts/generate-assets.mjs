/**
 * Gera ilustrações PNG locais para o catálogo de demonstração do Veste.
 * Sem dependências externas: usa apenas zlib + fs do Node.
 * Execute com: node scripts/generate-assets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const DEMO = path.join(ASSETS, 'demo');
fs.mkdirSync(DEMO, { recursive: true });

// ---------- PNG encoder ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- Canvas (supersampled) ----------
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function mix(c1, c2, t) {
  return c1.map((v, i) => Math.round(v + (c2[i] - v) * t));
}

class Canvas {
  constructor(width, height, scale = 2, background = null) {
    this.w = width * scale;
    this.h = height * scale;
    this.scale = scale;
    this.data = Buffer.alloc(this.w * this.h * 4);
    if (background) {
      const [r, g, b] = hexToRgb(background);
      for (let i = 0; i < this.data.length; i += 4) {
        this.data[i] = r;
        this.data[i + 1] = g;
        this.data[i + 2] = b;
        this.data[i + 3] = 255;
      }
    }
  }

  blend(x, y, rgb, alpha = 1) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || alpha <= 0) return;
    const i = (y * this.w + x) * 4;
    const sa = Math.min(1, alpha);
    const da = this.data[i + 3] / 255;
    const outA = sa + da * (1 - sa);
    if (outA <= 0) return;
    for (let k = 0; k < 3; k++) {
      this.data[i + k] = Math.round((rgb[k] * sa + this.data[i + k] * da * (1 - sa)) / outA);
    }
    this.data[i + 3] = Math.round(outA * 255);
  }

  poly(points, color, alpha = 1) {
    const rgb = Array.isArray(color) ? color : hexToRgb(color);
    const pts = points.map(([x, y]) => [x * this.scale, y * this.scale]);
    const minY = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1]))));
    const maxY = Math.min(this.h - 1, Math.ceil(Math.max(...pts.map((p) => p[1]))));
    for (let y = minY; y <= maxY; y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const x0 = Math.max(0, Math.floor(xs[i]));
        const x1 = Math.min(this.w - 1, Math.ceil(xs[i + 1]));
        for (let x = x0; x <= x1; x++) this.blend(x, y, rgb, alpha);
      }
    }
  }

  ellipse(cx, cy, rx, ry, color, alpha = 1) {
    const rgb = Array.isArray(color) ? color : hexToRgb(color);
    const x0 = Math.max(0, Math.floor((cx - rx) * this.scale));
    const x1 = Math.min(this.w - 1, Math.ceil((cx + rx) * this.scale));
    const y0 = Math.max(0, Math.floor((cy - ry) * this.scale));
    const y1 = Math.min(this.h - 1, Math.ceil((cy + ry) * this.scale));
    const scx = cx * this.scale, scy = cy * this.scale;
    const srx = rx * this.scale, sry = ry * this.scale;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - scx) / srx, dy = (y - scy) / sry;
        if (dx * dx + dy * dy <= 1) this.blend(x, y, rgb, alpha);
      }
    }
  }

  roundRect(x, y, w, h, r, color) {
    this.rect(x + r, y, w - 2 * r, h, color);
    this.rect(x, y + r, w, h - 2 * r, color);
    this.ellipse(x + r, y + r, r, r, color);
    this.ellipse(x + w - r, y + r, r, r, color);
    this.ellipse(x + r, y + h - r, r, r, color);
    this.ellipse(x + w - r, y + h - r, r, r, color);
  }

  rect(x, y, w, h, color) {
    this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color);
  }

  line(x1, y1, x2, y2, width, color) {
    const rgb = Array.isArray(color) ? color : hexToRgb(color);
    const sx1 = x1 * this.scale, sy1 = y1 * this.scale;
    const sx2 = x2 * this.scale, sy2 = y2 * this.scale;
    const r = (width * this.scale) / 2;
    const minX = Math.max(0, Math.floor(Math.min(sx1, sx2) - r));
    const maxX = Math.min(this.w - 1, Math.ceil(Math.max(sx1, sx2) + r));
    const minY = Math.max(0, Math.floor(Math.min(sy1, sy2) - r));
    const maxY = Math.min(this.h - 1, Math.ceil(Math.max(sy1, sy2) + r));
    const dx = sx2 - sx1, dy = sy2 - sy1;
    const len2 = dx * dx + dy * dy || 1;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const t = Math.max(0, Math.min(1, ((x - sx1) * dx + (y - sy1) * dy) / len2));
        const px = sx1 + t * dx, py = sy1 + t * dy;
        if ((x - px) ** 2 + (y - py) ** 2 <= r * r) this.blend(x, y, rgb);
      }
    }
  }

  finish(width, height) {
    const s = this.scale;
    const out = Buffer.alloc(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let a = 0, r = 0, g = 0, b = 0;
        for (let dy = 0; dy < s; dy++) {
          for (let dx = 0; dx < s; dx++) {
            const i = ((y * s + dy) * this.w + (x * s + dx)) * 4;
            const al = this.data[i + 3] / 255;
            a += al;
            r += this.data[i] * al;
            g += this.data[i + 1] * al;
            b += this.data[i + 2] * al;
          }
        }
        const n = s * s;
        const o = (y * width + x) * 4;
        out[o + 3] = Math.round((a / n) * 255);
        if (a > 0) {
          out[o] = Math.round(r / a);
          out[o + 1] = Math.round(g / a);
          out[o + 2] = Math.round(b / a);
        }
      }
    }
    return encodePNG(width, height, out);
  }
}

function save(name, canvas, w, h) {
  const file = path.join(DEMO, name);
  fs.writeFileSync(file, canvas.finish(w, h));
}

// ---------- Garment drawings (512x512, transparent) ----------
function shade(base, amount = 0.14) {
  const rgb = hexToRgb(base);
  return mix(rgb, amount > 0 ? [255, 255, 255] : [40, 20, 35], Math.abs(amount));
}

function drawGarment(kind, color, accent = '#EFE4DC') {
  const c = new Canvas(512, 512, 2);
  const light = shade(color, 0.16);
  const dark = shade(color, -0.18);
  const seam = shade(color, -0.32);

  if (kind === 'blusa') {
    // mangas
    c.poly([[172, 116], [112, 148], [74, 240], [136, 262], [170, 196]], color);
    c.poly([[340, 116], [400, 148], [438, 240], [376, 262], [342, 196]], dark);
    // corpo
    c.poly([[172, 112], [222, 94], [290, 94], [340, 112], [362, 186], [346, 414], [166, 414], [150, 186]], color);
    // decote
    c.ellipse(256, 100, 42, 22, light);
    c.poly([[222, 94], [256, 146], [290, 94]], light);
    // detalhe de gola / pregas
    c.line(256, 146, 256, 408, 2, seam);
    c.line(176, 390, 336, 390, 2, dark);
    c.poly([[166, 398], [346, 398], [348, 414], [164, 414]], dark);
    // brilho suave
    c.poly([[180, 160], [214, 150], [204, 380], [176, 380]], light);
  } else if (kind === 'calca') {
    c.poly([[166, 86], [346, 86], [356, 162], [334, 444], [270, 444], [256, 240], [242, 444], [178, 444], [156, 162]], color);
    c.rect(166, 86, 180, 26, dark);
    c.line(256, 112, 256, 240, 2.5, seam);
    c.line(170, 134, 216, 134, 2, light);
    c.line(296, 134, 342, 134, 2, light);
    c.poly([[164, 158], [198, 158], [214, 430], [180, 430]], light);
    c.poly([[314, 158], [348, 158], [334, 430], [300, 430]], dark);
    c.line(178, 432, 242, 432, 3, dark);
    c.line(270, 432, 334, 432, 3, dark);
  } else if (kind === 'vestido') {
    c.poly([[196, 90], [232, 74], [280, 74], [316, 90], [332, 168], [322, 226], [190, 226], [180, 168]], color);
    c.poly([[190, 222], [322, 222], [400, 448], [112, 448]], color);
    c.poly([[232, 74], [256, 126], [280, 74]], light);
    c.rect(186, 214, 140, 16, dark);
    c.poly([[196, 232], [226, 232], [176, 444], [134, 444]], light);
    c.poly([[286, 232], [316, 232], [378, 444], [336, 444]], dark);
    c.line(256, 232, 256, 442, 2, seam);
  } else if (kind === 'saia') {
    c.poly([[176, 118], [336, 118], [414, 420], [98, 420]], color);
    c.rect(176, 108, 160, 26, dark);
    c.poly([[186, 136], [222, 136], [176, 416], [126, 416]], light);
    c.poly([[300, 136], [330, 136], [386, 416], [340, 416]], dark);
    c.line(256, 138, 256, 416, 2, seam);
    c.line(222, 138, 200, 416, 1.5, seam);
    c.line(290, 138, 312, 416, 1.5, seam);
  } else if (kind === 'calcado') {
    // salto alto / sapato elegante
    c.poly([[110, 356], [140, 306], [190, 286], [250, 292], [300, 322], [412, 344], [426, 372], [390, 388], [180, 388], [120, 380]], color);
    c.poly([[150, 384], [176, 384], [182, 444], [154, 444]], dark);
    c.poly([[112, 356], [150, 326], [196, 316], [192, 360]], light);
    c.line(186, 390, 410, 390, 3, seam);
    c.ellipse(336, 348, 30, 10, light);
  } else if (kind === 'bolsa') {
    // alça
    c.line(180, 180, 180, 122, 12, dark);
    c.line(180, 122, 332, 122, 12, dark);
    c.line(332, 122, 332, 180, 12, dark);
    c.roundRect(120, 176, 272, 214, 34, color);
    c.roundRect(136, 192, 240, 66, 20, light);
    c.rect(120, 250, 272, 6, dark);
    c.roundRect(236, 264, 40, 34, 8, accent);
    c.poly([[130, 372], [382, 372], [378, 388], [134, 388]], dark);
  } else if (kind === 'acessorio') {
    // colar delicado
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const angle = Math.PI * (0.12 + 0.76 * t);
      const x = 256 - Math.cos(angle) * 142;
      const y = 130 + Math.sin(angle) * 200;
      c.ellipse(x, y, 4.5, 4.5, color);
    }
    c.ellipse(256, 330, 26, 26, color);
    c.ellipse(256, 330, 14, 14, light);
    c.ellipse(252, 324, 5, 5, '#FFFFFF', 0.7);
    c.ellipse(142, 160, 7, 7, accent);
    c.ellipse(370, 160, 7, 7, accent);
    void accent;
  }

  return c;
}

const seedPieces = [
  ['blusa-linho-offwhite.png', 'blusa', '#F1E8DC', '#D9C7B6'],
  ['blusa-seda-ameixa.png', 'blusa', '#6E375F', '#F0D5DE'],
  ['blusa-rosa-suave.png', 'blusa', '#E7B4C2', '#F9E6EB'],
  ['calca-alfaiataria-preta.png', 'calca', '#2E2630', '#C9B5C3'],
  ['calca-jeans-azul.png', 'calca', '#5B7796', '#D9E2EA'],
  ['calca-linho-bege.png', 'calca', '#D6C0A8', '#F3E7D8'],
  ['vestido-midi-ameixa.png', 'vestido', '#5A2B4E', '#EBC9D5'],
  ['vestido-floral-rosa.png', 'vestido', '#D98CA3', '#FBEAF0'],
  ['saia-plissada-terracota.png', 'saia', '#B96B56', '#E9C8BE'],
  ['saia-midi-preta.png', 'saia', '#342B33', '#E2D3DE'],
  ['scarpin-nude.png', 'calcado', '#C99B87', '#EED8CD'],
  ['bota-preta.png', 'calcado', '#332A31', '#E1CFD9'],
  ['bolsa-ameixa.png', 'bolsa', '#633150', '#E9C8D5'],
  ['bolsa-palha.png', 'bolsa', '#D9BE97', '#F6ECD9'],
  ['colar-dourado.png', 'acessorio', '#C99B4E', '#F8EBC9'],
];

for (const [name, kind, color, accent] of seedPieces) {
  save(name, drawGarment(kind, color, accent), 512, 512);
}

// ---------- Base body (full-body avatar for virtual try-on) ----------
function drawBaseBody() {
  const c = new Canvas(512, 1024, 2, '#F5EFE8');
  const skin = '#E6C3AE';
  const skinShadow = '#D6AE98';
  const hair = '#3B2730';
  const base = '#E9DDD1';
  const baseDark = '#DCCBC0';

  // fundo em arco suave
  c.ellipse(256, 460, 210, 350, '#EFE4DC');
  // cabelo atrás
  c.ellipse(256, 152, 74, 96, hair);
  c.poly([[190, 150], [178, 300], [224, 310], [236, 190]], hair);
  c.poly([[322, 150], [334, 300], [288, 310], [276, 190]], hair);
  // pescoço
  c.roundRect(234, 206, 44, 56, 14, skin);
  // rosto
  c.ellipse(256, 148, 58, 72, skin);
  c.poly([[220, 168], [292, 168], [256, 210]], skinShadow);
  // cabelo frente
  c.poly([[198, 136], [204, 82], [256, 62], [310, 84], [314, 136], [288, 104], [256, 96], [220, 108]], hair);
  // braços
  c.poly([[176, 286], [148, 300], [116, 520], [144, 530], [188, 340]], skin);
  c.poly([[336, 286], [364, 300], [396, 520], [368, 530], [324, 340]], skinShadow);
  // pernas
  c.poly([[206, 560], [250, 560], [246, 940], [210, 940]], skin);
  c.poly([[262, 560], [306, 560], [302, 940], [266, 940]], skinShadow);
  // pés
  c.ellipse(226, 956, 26, 12, skin);
  c.ellipse(286, 956, 26, 12, skinShadow);
  // base / body / top neutro
  c.poly([[184, 262], [228, 246], [284, 246], [328, 262], [340, 340], [320, 370], [324, 568], [188, 568], [192, 370], [172, 340]], base);
  c.poly([[192, 560], [320, 560], [332, 790], [180, 790]], baseDark);
  c.line(256, 370, 256, 560, 1.5, '#CDBAB0');
  return c;
}
save('base-body.png', drawBaseBody(), 512, 1024);

// ---------- App icon & splash ----------
function drawLogo(size, withBg = true) {
  const c = new Canvas(size, size, 2, withBg ? '#4A2343' : null);
  const s = size / 512;
  // círculo rosa suave de fundo
  if (withBg) {
    c.ellipse(256 * s, 246 * s, 170 * s, 170 * s, '#5E3055');
    c.ellipse(256 * s, 230 * s, 118 * s, 118 * s, '#F3D7DE', 0.12);
  }
  // "V" estilizado com duas faixas (caimento de tecido)
  c.poly([[152 * s, 142 * s], [212 * s, 142 * s], [256 * s, 316 * s], [232 * s, 370 * s]], '#F3D7DE');
  c.poly([[300 * s, 142 * s], [360 * s, 142 * s], [280 * s, 370 * s], [256 * s, 316 * s]], '#FAF7F2');
  // cabide / gancho
  c.line(256 * s, 116 * s, 256 * s, 86 * s, 12 * s, '#F3D7DE');
  c.ellipse(256 * s, 78 * s, 12 * s, 12 * s, '#F3D7DE');
  return c;
}
fs.writeFileSync(path.join(ASSETS, 'icon.png'), drawLogo(1024).finish(1024, 1024));
fs.writeFileSync(path.join(ASSETS, 'favicon.png'), drawLogo(128).finish(128, 128));

function drawSplash() {
  const c = new Canvas(512, 512, 2, '#FAF7F2');
  const logo = drawLogo(512, true);
  // copiar logo centralizado (com fundo arredondado simples)
  const logoData = logo.finish(260, 260);
  // decoder RGBA simples (sem filtro, nossa PNG usa filtro 0 por linha)
  // Em vez de decodificar, desenhamos direto no canvas do splash:
  c.roundRect(126, 116, 260, 260, 64, '#4A2343');
  c.ellipse(256, 240, 86, 86, '#5E3055');
  c.poly([[192, 178], [220, 178], [256, 298], [238, 330]], '#F3D7DE');
  c.poly([[292, 178], [320, 178], [274, 330], [256, 298]], '#FAF7F2');
  c.line(256, 162, 256, 144, 8, '#F3D7DE');
  c.ellipse(256, 138, 8, 8, '#F3D7DE');
  void logoData;
  return c;
}
fs.writeFileSync(path.join(ASSETS, 'splash.png'), drawSplash().finish(512, 512));

console.log('Assets gerados em', DEMO);
