//the chips for each project and the little screens on them

//each letter is 7 rows, every two characters is one row of dots
const LCD_LETTERS = {
  A: '0e11111f111111',
  B: '1e11111e11111e',
  C: '0e11101010110e',
  E: '1f10101e10101f',
  F: '1f10101e101010',
  G: '0e11101711110f',
  I: '0e04040404040e',
  J: '0702020202120c',
  K: '11121418141211',
  N: '11191513111111',
  O: '0e11111111110e',
  P: '1e11111e101010',
  R: '1e11111e141211',
  S: '0f10100e01011e',
  T: '1f040404040404',
  B: '1e11111e11111e',
  D: '1e11111111111e',
  H: '1111111f111111',
  L: '1010101010101f',
  M: '111b1515111111',
  W: '1111111515150a',
  U: '1111111111110e',
  Y: '1111110a040404',
  '?': '0e110102040004',
  '!': '04040404040004',
  ' ': '00000000000000',
};

const letterRows = (ch) =>
  (LCD_LETTERS[ch] || LCD_LETTERS[' ']).match(/../g).map((h) => parseInt(h, 16));
const screens = $$('[data-mod]').map((canvas, index) => ({
  canvas,
  index,
  power: 0,
  visible: false,
}));
onVisible(
  screens.map((screen) => screen.canvas),
  (canvas, isVisible) => (screens.find((screen) => screen.canvas === canvas).visible = isVisible),
  { threshold: 0 },
);

//a bit of noise so the plastic doesnt look flat
const grain = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const random = seededRandom(5);
  const pixels = ctx.createImageData(128, 128);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = random() * 255;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v;
    pixels.data[i + 3] = 22;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
})();

//the plastic body of a chip
function drawCase(ctx, left, top, width, height, radius, colour, edgeColour, depth = 6) {
  ctx.fillStyle = '#7c5b0055';
  ctx.beginPath();
  ctx.roundRect(left + 7, top + depth + 7, width, height, radius);
  ctx.fill();
  ctx.fillStyle = edgeColour;
  ctx.beginPath();
  ctx.roundRect(left, top + depth, width, height, radius);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, radius);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = ctx.createPattern(grain, 'repeat');
  ctx.fillRect(left, top, width, height);
  ctx.restore();
  ctx.strokeStyle = '#ffffff38';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(left + radius, top + 1);
  ctx.lineTo(left + width - radius, top + 1);
  ctx.stroke();
}

//the metal legs on both sides
function drawPins(ctx, width, height, count, firstY, spacing) {
  for (const side of [0, 1]) {
    for (let k = 0; k < count; k++) {
      const y = firstY + k * spacing;
      const pinX = side ? width - 1 : 1;
      const direction = side ? 1 : -1;
      ctx.fillStyle = '#b9c0c3';
      ctx.beginPath();
      ctx.ellipse(pinX + direction * 17, y + 5, 7, 5.5, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#e9edef';
      ctx.fillRect(side ? pinX : pinX - 15, y + 1.5, 15, 5);
      ctx.fillStyle = '#868e92';
      ctx.fillRect(side ? pinX : pinX - 15, y + 6, 15, 2.4);
      ctx.fillStyle = '#fff';
      ctx.fillRect(pinX + direction * 17 - 2, y + 2.6, 4, 1.6);
    }
  }
}

const drawScrew = (ctx, x, y, angle) => {
  ctx.fillStyle = '#d5dbdd';
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, 7);
  ctx.fill();
  ctx.strokeStyle = '#767e82';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(angle) * 4, y - Math.sin(angle) * 4);
  ctx.lineTo(x + Math.cos(angle) * 4, y + Math.sin(angle) * 4);
  ctx.moveTo(x + Math.sin(angle) * 4, y - Math.cos(angle) * 4);
  ctx.lineTo(x - Math.sin(angle) * 4, y + Math.cos(angle) * 4);
  ctx.stroke();
};

const drawGlare = (ctx, left, top, width, height) => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, width, height);
  ctx.clip();
  ctx.fillStyle = '#ffffff12';
  ctx.beginPath();
  ctx.moveTo(left + width * 0.5, top);
  ctx.lineTo(left + width * 0.78, top);
  ctx.lineTo(left + width * 0.5, top + height);
  ctx.lineTo(left + width * 0.22, top + height);
  ctx.fill();
  ctx.restore();
};

//which bars light up for each number
const DIGIT_SEGMENTS = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgedc',
  7: 'abc',
  8: 'abcdefg',
  9: 'abfgcd',
};

const DRAW_PART = [
  (ctx, width, height, time, power) => {
    drawPins(ctx, width, height, 7, 28, 24);
    drawCase(ctx, 0, 0, width, height, 7, '#24407c', '#132650');
    [
      [12, 12, 0.4],
      [width - 12, height - 12, 1.2],
      [12, height - 12, 2],
    ].forEach((q) => drawScrew(ctx, ...q));
    const a = 26;
    const b = 24;
    const W = width - 52;
    const H = height - 50;
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(a, b, W, H);
    const g = W / 64;
    const rows = Math.floor(H / g);
    if (power > 0.05) {
      ctx.globalAlpha = power;
      const v = [0, 1, 2].map(
        (i) =>
          rows *
          (0.34 + 0.2 * Math.sin(time / 1300 + i * 2.1) + 0.1 * Math.sin(time / 610 + i * 4)),
      );
      const lead = v.indexOf(Math.max(...v));
      const col = ['#7fd0ff', '#ffd65c', '#ff8a6b'];
      const px = (q, r, u, z, c) => {
        for (let i = 0; i < u; i++) {
          for (let j = 0; j < z; j++) {
            ctx.fillStyle = c;
            ctx.fillRect(a + (q + i) * g + 0.4, b + (r + j) * g + 0.4, g - 0.8, g - 0.8);
          }
        }
      };
      v.forEach((q, i) => {
        const n = Math.round(q);
        const X = 9 + i * 17;
        px(X, rows - n - 1, 12, n, col[i]);
        px(X + 4, rows - n - 7, 4, 4, col[i]);
        if (i === lead) {
          px(X + 3, rows - n - 10, 6, 1, '#fff');
          px(X + 3, rows - n - 11, 1, 1, '#fff');
          px(X + 5, rows - n - 11, 2, 1, '#fff');
          px(X + 8, rows - n - 11, 1, 1, '#fff');
        }
      });
      ctx.globalAlpha = 1;
    }
    drawGlare(ctx, a, b, W, H);
  },
  (ctx, width, height, time, power) => {
    drawPins(ctx, width, height, 6, 24, 22);
    drawCase(ctx, 0, 0, width, height, 12, '#2a2d33', '#101215', 8);
    [
      [14, 14, 0.7],
      [width - 14, height - 14, 0.1],
      [14, height - 14, 1.9],
    ].forEach((q) => drawScrew(ctx, ...q));
    const r = Math.min(height * 0.3, width * 0.17);
    const beat = Math.floor(time / 620) % 4;
    [
      [width * 0.29, '#e8402b', '#9c2010', beat === 0 || beat === 2],
      [width * 0.71, '#f3efe2', '#aaa38e', beat === 1 || beat === 2],
    ].forEach(([a, c, d, hit]) => {
      const y = height * 0.5;
      const q = power > 0.5 && hit ? 5 : 0;
      ctx.fillStyle = '#0a0b0d';
      ctx.beginPath();
      ctx.arc(a, y + 4, r * 1.3, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#4b5058';
      ctx.beginPath();
      ctx.arc(a, y + 1, r * 1.22, 0, 7);
      ctx.fill();
      ctx.fillStyle = d;
      ctx.beginPath();
      ctx.arc(a, y + 3, r, 0, 7);
      ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(a, y - 7 + q, r, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#00000026';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(a, y - 7 + q, r * 0.78, 0, 7);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff80';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(a, y - 7 + q, r * 0.86, 3.6, 4.6);
      ctx.stroke();
      if (power > 0.5 && hit) {
        ctx.strokeStyle = c;
        ctx.lineWidth = 3;
        for (let k = 0; k < 7; k++) {
          const z = -2.7 + k * 0.38;
          ctx.beginPath();
          ctx.moveTo(a + Math.cos(z) * r * 1.42, y - 4 + Math.sin(z) * r * 1.42);
          ctx.lineTo(a + Math.cos(z) * r * 1.62, y - 4 + Math.sin(z) * r * 1.62);
          ctx.stroke();
        }
      }
    });
  },
  (ctx, width, height, time, power) => {
    drawPins(ctx, width, height, 5, 26, 22);
    drawCase(ctx, 0, 0, width, height, 3, '#2c7346', '#17452a');
    ctx.fillStyle = '#e1e6e7';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(20 + (i * (width - 60)) / 14, 10, 3.6, 0, 7);
      ctx.fill();
    }
    [
      [11, height - 11, 0.3],
      [width - 11, height - 11, 1],
    ].forEach((q) => drawScrew(ctx, ...q));
    ctx.fillStyle = '#16181b';
    ctx.beginPath();
    ctx.roundRect(10, 22, width - 20, height - 46, 4);
    ctx.fill();
    const a = 22;
    const b = 33;
    const W = width - 44;
    const H = height - 68;
    ctx.fillStyle =
      power > 0.05 ? `rgb(${120 + 68 * power},${132 + 77 * power},${70 - 22 * power})` : '#75814a';
    ctx.fillRect(a, b, W, H);
    const n = 12;
    const cw = W / (n + 0.6);
    const d = cw / 6.4;
    const ro = H / 2.25;
    const ln = [
      ['ANY TICKETS', 'LIKE THIS?'],
      ['READING', 'THOUSANDS'],
      ['FOUND IT!', 'HERE YOU GO'],
    ][Math.floor(time / 2600) % 3];
    const k = Math.floor((time % 2600) / 75);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < n; c++) {
        const ch = (r * 12 + c < k ? ln[r][c] : ' ') || ' ';
        const B = letterRows(ch);
        for (let j = 0; j < 7; j++) {
          for (let i = 0; i < 5; i++) {
            const lit = power > 0.6 && (B[j] >> (4 - i)) & 1;
            ctx.fillStyle = lit ? '#1f2a12' : '#2a351a14';
            ctx.fillRect(
              a + cw * 0.4 + c * cw + i * d * 1.08,
              b + ro * 0.17 + r * ro + (j * ro) / 8.6,
              d,
              ro / 9.6,
            );
          }
        }
      }
    }
    ctx.fillStyle = '#00000030';
    ctx.fillRect(a, b, W, 4);
    drawGlare(ctx, a, b, W, H);
  },
  (ctx, width, height, time, power) => {
    drawPins(ctx, width, height, 5, 22, 23);
    drawCase(ctx, 0, 0, width, height, 4, '#e9e6dc', '#a9a596', 9);
    ctx.fillStyle = '#1a1416';
    ctx.fillRect(12, 13, width - 24, height - 26);
    const m = 4;
    const W = (width - 48) / m;
    const H = height - 54;
    const cy = time % 9000;
    const n = String(
      reducedMotion
        ? 0
        : cy < 1800
          ? 173
          : cy < 5200
            ? Math.round(173 * (1 - (cy - 1800) / 3400) ** 1.6)
            : 0,
    ).padStart(4, ' ');
    for (let i = 0; i < m; i++) {
      const X = 26 + i * W;
      const Y = 27;
      const u = W - 20;
      const th = Math.min(9, u * 0.2);
      const L = DIGIT_SEGMENTS[n[i]] || '';
      const on = (k) => power > 0.5 && L.includes(k);
      const sg = (k, a, b, v) => {
        ctx.fillStyle = on(k) ? '#ff3b2a' : '#3b1d1e';
        ctx.shadowColor = '#ff3b2a';
        ctx.shadowBlur = on(k) ? 9 : 0;
        ctx.beginPath();
        if (v) {
          const l = H / 2 - th;
          ctx.moveTo(a, b + th / 2);
          ctx.lineTo(a + th / 2, b);
          ctx.lineTo(a + th, b + th / 2);
          ctx.lineTo(a + th, b + l);
          ctx.lineTo(a + th / 2, b + l + th / 2);
          ctx.lineTo(a, b + l);
        } else {
          const l = u - th;
          ctx.moveTo(a + th / 2, b);
          ctx.lineTo(a + l - th / 2, b);
          ctx.lineTo(a + l, b + th / 2);
          ctx.lineTo(a + l - th / 2, b + th);
          ctx.lineTo(a + th / 2, b + th);
          ctx.lineTo(a, b + th / 2);
        }
        ctx.fill();
      };
      ctx.save();
      ctx.transform(1, 0, -0.09, 1, 5, 0);
      sg('a', X + th / 2, Y);
      sg('g', X + th / 2, Y + H / 2 - th / 2);
      sg('d', X + th / 2, Y + H - th);
      sg('f', X, Y + th * 0.6, 1);
      sg('b', X + u - th, Y + th * 0.6, 1);
      sg('e', X, Y + H / 2 + th * 0.3, 1);
      sg('c', X + u - th, Y + H / 2 + th * 0.3, 1);
      ctx.restore();
      ctx.shadowBlur = 0;
    }
  },
  (ctx, width, height, time, power) => {
    drawPins(ctx, width, height, 6, 34, 24);
    const r = Math.min(width, height) / 2 - 2;
    const a = width / 2;
    const b = height / 2;
    ctx.fillStyle = '#7c5b0055';
    ctx.beginPath();
    ctx.arc(a + 8, b + 13, r, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#878f93';
    ctx.beginPath();
    ctx.arc(a, b + 6, r, 0, 7);
    ctx.fill();
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, '#eef1f2');
    g.addColorStop(0.5, '#b5bdc1');
    g.addColorStop(1, '#dfe4e6');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(a, b, r, 0, 7);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      drawScrew(
        ctx,
        a + Math.cos(i * 1.571 + 0.785) * r * 0.89,
        b + Math.sin(i * 1.571 + 0.785) * r * 0.89,
        i,
      );
    }
    const v = power * (Math.sin(time / 70) * 0.012 + Math.max(0, Math.sin(time / 420)) * 0.045);
    ctx.fillStyle = '#191a1d';
    ctx.beginPath();
    ctx.arc(a, b, r * 0.79, 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#34363c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(a, b, r * 0.7, 0, 7);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(a, b);
      ctx.rotate(i * 0.785);
      ctx.scale(1 + v * 2, 1 + v * 2);
      ctx.fillStyle = i % 2 ? '#e9607e' : '#d13e62';
      ctx.beginPath();
      ctx.moveTo(r * 0.14, 0);
      ctx.bezierCurveTo(r * 0.25, -r * 0.27, r * 0.58, -r * 0.23, r * 0.6, 0);
      ctx.bezierCurveTo(r * 0.58, r * 0.23, r * 0.25, r * 0.27, r * 0.14, 0);
      ctx.fill();
      ctx.strokeStyle = '#7d1c3866';
      ctx.lineWidth = 1.4;
      for (const c of [-0.09, 0, 0.09]) {
        ctx.beginPath();
        ctx.moveTo(r * 0.22, c * r * 0.5);
        ctx.lineTo(r * 0.5, c * r);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#f2bd1d';
    ctx.beginPath();
    ctx.arc(a, b, r * (0.17 + v), 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#fff8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(a, b, r * 0.11, 3.4, 4.7);
    ctx.stroke();
  },
  (ctx, width, height, time, power) => {
    drawPins(ctx, width, height, 4, 26, 24);
    drawCase(ctx, 0, 0, width, height, 3, '#ded9ca', '#9b9581', 9);
    ctx.fillStyle = '#24262a';
    ctx.fillRect(9, 9, width - 18, height - 18);
    const n = 10;
    const u = (width - 36) / n;
    const lv = reducedMotion ? 10 : (time / 420) % 15;
    for (let i = 0; i < n; i++) {
      const on = power > 0.5 && i < lv;
      const c =
        i < 3 ? ['#ff4a2b', '#4a2320'] : i < 6 ? ['#ffb52e', '#4a3a1d'] : ['#59d06a', '#1f3f26'];
      ctx.fillStyle = on ? c[0] : c[1];
      ctx.shadowColor = c[0];
      ctx.shadowBlur = on ? 10 : 0;
      ctx.beginPath();
      ctx.roundRect(18 + i * u + 3, 21, u - 6, height - 42, 3);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff2c';
      ctx.fillRect(18 + i * u + 6, 24, 3, height - 48);
    }
  },
];

//only draws chips that are on screen, the 24 is extra room for the pins and shadow
function updateParts(now) {
  for (const screen of screens) {
    const lit = screen.canvas.closest('.part').classList.contains('lit') ? 1 : 0;
    if (!screen.visible && screen.fit) {
      continue;
    }
    screen.power += (lit - screen.power) * 0.12;
    const [ctx, width, height] =
      screen.fit ||
      (screen.fit = (() => {
        const canvas = screen.canvas;
        const density = Math.min(devicePixelRatio || 1, 2);
        const width = canvas.offsetWidth;
        const height = canvas.offsetHeight;
        canvas.width = width * density;
        canvas.height = height * density;
        const ctx = canvas.getContext('2d');
        ctx.scale(density, density);
        return [ctx, width, height];
      })());
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(24, 24);
    DRAW_PART[screen.index](ctx, width - 48, height - 48, reducedMotion ? 900 : now, screen.power);
    ctx.restore();
  }
}
