//draws all the leaves by code, pen lines on top of watercolour
const WIPE = 680;
const INK = '#1d2a1b';
const makeCanvas = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
};

//a smooth wiggle so nothing is perfectly straight
const wobble = (random, waveCount = 5) => {
  const waves = Array.from({ length: waveCount }, () => [
    random() * 6.28,
    1 + random() * 4,
    random(),
  ]);
  return (t) => waves.reduce((s, [p, f, k]) => s + Math.sin(t * 6.28 * f + p) * k, 0) / waveCount;
};

//an ink line that gets thicker and thinner and skips a little like a real pen
function penLine(ctx, points, width, random, skipChance = 0.03) {
  const swell = wobble(random);
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  for (let i = 1; i < points.length; i++) {
    if (random() < skipChance) {
      continue;
    }
    ctx.lineWidth = Math.max(0.5, width * (1 + 0.75 * swell(i / points.length)));
    ctx.beginPath();
    ctx.moveTo(...points[i - 1]);
    ctx.lineTo(...points[i]);
    ctx.stroke();
  }
}

const tracePath = (ctx, points) => {
  ctx.beginPath();
  points.forEach((point, i) => (i ? ctx.lineTo(...point) : ctx.moveTo(...point)));
  ctx.closePath();
};

//blotchy watercolour, its a bit off from the pen lines on purpose
function paintWash(ctx, points, colours, random, offset = 3) {
  ctx.save();
  ctx.translate(offset * (random() - 0.2), -offset * random());
  tracePath(ctx, points);
  ctx.fillStyle = colours[0];
  ctx.fill();
  ctx.clip();
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  for (let i = 0; i < 16; i++) {
    const px = left + random() * (right - left);
    const py = top + random() * (bottom - top);
    const radius = (right - left) * (0.08 + random() * 0.2);
    const blob = ctx.createRadialGradient(px, py, radius * 0.2, px, py, radius);
    blob.addColorStop(0, colours[1 + (i % (colours.length - 1))] + '88');
    blob.addColorStop(0.6, colours[1 + (i % (colours.length - 1))] + '44');
    blob.addColorStop(1, colours[1 + (i % (colours.length - 1))] + '00');
    ctx.fillStyle = blob;
    ctx.fillRect(px - radius, py - radius, 2 * radius, 2 * radius);
  }
  ctx.restore();
}

//w is how wide, f is the shape, teeth and tooth are the jagged edge, v is how many veins
const LEAF_SHAPES = {
  sunflower: {
    w: 0.36,
    f: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.5)), 0.8),
    teeth: 15,
    tooth: 0.09,
    v: 6,
    cols: ['#6d9440', '#4c7431', '#93ad4c', '#3d6530'],
  },
  foxglove: {
    w: 0.2,
    f: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.75),
    teeth: 24,
    tooth: 0.07,
    v: 9,
    cols: ['#7e9a68', '#58784f', '#a3b483', '#4c6a4a'],
  },
  poppy: {
    w: 0.27,
    f: (t) =>
      Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.6) *
      (0.24 + 0.76 * Math.pow(Math.abs(Math.sin(t * 17.3)), 0.75)),
    teeth: 44,
    tooth: 0.13,
    v: 5,
    cols: ['#6f9489', '#4c7268', '#9db5a0', '#41665b'],
  },
  beech: {
    w: 0.27,
    f: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.85),
    teeth: 11,
    tooth: 0.035,
    v: 8,
    cols: ['#7f9b3e', '#577a33', '#b2b04a', '#476a31'],
  },
};

//this replaced the smooth leaves that looked ai, real ones have veins, shadows and spots
function drawLeaf(kind, seed) {
  const shape = LEAF_SHAPES[kind];
  const random = seededRandom(seed * 131 + 7);
  const [canvas, ctx] = makeCanvas(440, 300);
  const length = 390;
  const bend = (random() - 0.5) * 70 + 18;
  const wobbleTop = wobble(random);
  const wobbleBottom = wobble(random);
  ctx.translate(20, 150);
  const midribAt = (t) => [length * t, bend * (t * t - 0.45 * t)];
  const normalAt = (t) => {
    const a = midribAt(t);
    const b = midribAt(t + 0.01);
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  };
  const edgeAt = (t, s) => {
    const m = midribAt(t);
    const q = normalAt(t);
    const u = (t * shape.teeth) % 1;
    const w =
      length *
      shape.w *
      shape.f(clamp(t, 0.0001, 0.9999)) *
      (1 +
        0.13 * (s > 0 ? wobbleTop : wobbleBottom)(t) +
        shape.tooth * (u < 0.8 ? u / 0.8 : (1 - u) * 5) -
        0.04);
    return [m[0] + q[0] * s * w + shape.tooth * 14 * u, m[1] + q[1] * s * w];
  };
  const STEPS = 170;
  const topEdge = [];
  const bottomEdge = [];
  for (let i = 0; i <= STEPS; i++) {
    topEdge.push(edgeAt(i / STEPS, -1));
    bottomEdge.push(edgeAt(i / STEPS, 1));
  }
  const all = [...topEdge, ...[...bottomEdge].reverse()];
  paintWash(ctx, all, shape.cols, random, 5);
  ctx.save();
  tracePath(ctx, [
    ...Array.from({ length: 40 }, (_, i) => midribAt(i / 39)),
    ...[...bottomEdge].reverse(),
  ]);
  ctx.clip();
  ctx.fillStyle = '#17301c33';
  ctx.fillRect(0, -150, 440, 300);
  ctx.restore();
  const vein = (t, s, k) => {
    const P = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const a = midribAt(t);
      const b = edgeAt(Math.min(0.985, t + 0.2 - 0.07 * t), s * k);
      const cx = a[0] + (b[0] - a[0]) * 0.4;
      const cy = a[1] + (b[1] - a[1]) * 0.62;
      P.push([
        (1 - u) ** 2 * a[0] + 2 * u * (1 - u) * cx + u * u * b[0],
        (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * cy + u * u * b[1],
      ]);
    }
    return P;
  };
  const veins = [];
  for (let i = 0; i < shape.v; i++) {
    for (const s of [-1, 1]) {
      const t = 0.05 + (0.76 * (i + (s > 0 ? 0.3 : 0) + random() * 0.15)) / shape.v;
      veins.push([t, s]);
      ctx.save();
      ctx.strokeStyle = '#e4ebb5aa';
      ctx.lineWidth = 5 * (1 - t * 0.6);
      ctx.beginPath();
      vein(t, s, 0.93).forEach((p, j) => (j ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      ctx.stroke();
      ctx.restore();
      penLine(ctx, vein(t, s, 0.9), 1.5 * (1.2 - t * 0.5), random, 0.07);
    }
  }
  ctx.save();
  tracePath(ctx, all);
  ctx.clip();
  ctx.strokeStyle = INK;
  for (const [s, step, al] of [
    [1, 0.0105, 0.62],
    [-1, 0.03, 0.4],
  ]) {
    for (let t = 0.02; t < 0.9; t += step * (0.7 + random() * 0.7)) {
      const P = vein(t, s, 1);
      const a = Math.floor((s > 0 ? 0 : 9) + random() * 5);
      const b = Math.floor((s > 0 ? 8 : 13) + random() * 7);
      ctx.globalAlpha = al * (0.5 + random() * 0.5);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let j = a; j <= Math.min(16, b); j++) {
        if (j === a) {
          ctx.moveTo(...P[j]);
        } else {
          ctx.lineTo(...P[j]);
        }
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = INK;
  for (let i = 0; i < 110; i++) {
    const t = random() ** 1.6 * 0.8;
    const q = edgeAt(t, random() * 1.7 - 0.8);
    ctx.beginPath();
    ctx.arc(q[0], q[1], 0.6 + random() * 0.7, 0, 7);
    ctx.fill();
  }
  if (random() < 0.45) {
    const q = edgeAt(0.55 + random() * 0.4, random() < 0.5 ? -1 : 1);
    ctx.globalAlpha = 0.6;
    const g = ctx.createRadialGradient(...q, 2, ...q, 34);
    g.addColorStop(0, '#9a6a2c');
    g.addColorStop(1, '#9a6a2c00');
    ctx.fillStyle = g;
    ctx.fillRect(q[0] - 40, q[1] - 40, 80, 80);
  }
  ctx.restore();
  penLine(
    ctx,
    Array.from({ length: 40 }, (_, i) => midribAt(i / 39)),
    2.8,
    random,
    0,
  );
  penLine(ctx, topEdge, 2.1, random, 0.025);
  penLine(ctx, bottomEdge, 3, random, 0.012);
  return canvas;
}

//ivy is the one that grows on the name
function drawIvy(seed) {
  const random = seededRandom(seed * 77 + 3);
  const [canvas, ctx] = makeCanvas(330, 330);
  ctx.translate(36, 165);
  const tips = [
    [-2.0, 0.5],
    [-0.88, 0.74],
    [0, 1.04],
    [0.88, 0.74],
    [2.0, 0.5],
  ].map(([a, l]) => [a + (random() - 0.5) * 0.16, l * 245 * (0.9 + random() * 0.18)]);
  const stem = [62, 0];
  const outline = [];
  const polar = (a, l) => [stem[0] + Math.cos(a) * l, stem[1] + Math.sin(a) * l];
  const curve = (a, b, canvas) => {
    for (let i = 0; i < 18; i++) {
      const u = i / 18;
      outline.push([
        (1 - u) ** 2 * a[0] + 2 * u * (1 - u) * b[0] + u * u * canvas[0],
        (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * b[1] + u * u * canvas[1],
      ]);
    }
  };
  const start = [34, 0];
  curve(start, polar(-2.75, 85), polar(...tips[0]));
  for (let i = 0; i < 4; i++) {
    const [a, l] = tips[i];
    const [b, m] = tips[i + 1];
    const s = (a + b) / 2;
    const k = Math.min(l, m) * (i % 3 ? 0.56 : 0.5);
    curve(polar(a, l), polar(a + 0.24, l * 0.66), polar(s, k));
    curve(polar(s, k), polar(b - 0.24, m * 0.66), polar(b, m));
  }
  curve(polar(...tips[4]), polar(2.75, 85), start);
  const colours = [
    ['#5f8447', '#3f6535', '#8ba354', '#33552f'],
    ['#79974a', '#567b3a', '#a9b25a', '#486b35'],
    ['#4c7544', '#335a35', '#7a9a55', '#2b4c2e'],
    ['#8d9f4c', '#667f3a', '#c0b45c', '#8a6a34'],
  ][seed % 4];
  paintWash(ctx, outline, colours, random, 5);
  ctx.save();
  tracePath(ctx, outline);
  ctx.clip();
  ctx.fillStyle = '#17301c30';
  ctx.beginPath();
  ctx.rect(0, stem[1] + 4, 330, 200);
  ctx.fill();
  ctx.strokeStyle = INK;
  for (let i = 0; i < 190; i++) {
    const lo = random() < 0.72;
    const a = lo ? random() * 2.1 : -random() * 2.1;
    const l = 50 + random() * 165;
    const s = polar(a, l);
    ctx.globalAlpha = 0.3 + random() * 0.4;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(...s);
    ctx.lineTo(...polar(a + 0.05, l + 12 + random() * 24));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  for (const [a, l] of tips) {
    const bow = (random() - 0.5) * 0.2;
    const M = Array.from({ length: 22 }, (_, i) =>
      polar(a + bow * Math.sin((i / 21) * 3.14), (l * 0.94 * i) / 21),
    );
    ctx.strokeStyle = '#e7edbf';
    ctx.lineWidth = 6;
    ctx.beginPath();
    M.forEach((m, i) => (i ? ctx.lineTo(...m) : ctx.moveTo(...m)));
    ctx.stroke();
    penLine(ctx, M, 2, random, 0.04);
    for (let k = 6; k < 17; k += 4) {
      for (const s of [-1, 1]) {
        const m = M[k];
        const e = l * 0.17 * (1 - k / 26);
        penLine(
          ctx,
          [
            m,
            [m[0] + Math.cos(a + s * 0.7) * e * 0.5, m[1] + Math.sin(a + s * 0.7) * e * 0.5],
            [m[0] + Math.cos(a + s * 0.55) * e, m[1] + Math.sin(a + s * 0.55) * e],
          ],
          1,
          random,
          0,
        );
      }
    }
  }
  penLine(ctx, [...outline, outline[0]], 2.7, random, 0.012);
  return canvas;
}

function drawRoundLeaf(seed) {
  const random = seededRandom(seed * 59 + 5);
  const [canvas, ctx] = makeCanvas(260, 260);
  const wobbleEdge = wobble(random);
  const outline = [];
  ctx.translate(130, 130);
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * 6.283;
    outline.push([
      Math.cos(a) * 112 * (1 + 0.05 * wobbleEdge(i / 90)),
      Math.sin(a) * 104 * (1 + 0.05 * wobbleEdge(i / 90)),
    ]);
  }
  outline[90] = outline[0];
  paintWash(
    ctx,
    outline,
    [
      ['#4d7f52', '#2f5f3e', '#82a868', '#28533a'],
      ['#5f8d4c', '#3e6d3b', '#97b268', '#335e36'],
    ][seed % 2],
    random,
    4,
  );
  ctx.save();
  tracePath(ctx, outline);
  ctx.clip();
  ctx.strokeStyle = INK;
  for (let i = 0; i < 170; i++) {
    const a = 0.2 + random() * 2.4;
    const l = 60 + random() * 48;
    ctx.globalAlpha = 0.25 + random() * 0.4;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * l, Math.sin(a) * l);
    ctx.lineTo(Math.cos(a + 0.12) * (l + 16), Math.sin(a + 0.12) * (l + 16));
    ctx.stroke();
  }
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = '#f1f4d8';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(-6, -4, 82, 3.6, 4.7);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + random() * 0.2;
    penLine(
      ctx,
      Array.from({ length: 12 }, (_, j) => [
        -22 + Math.cos(a + j * 0.012) * j * 9.4 * (0.8 + 0.3 * Math.max(0, Math.cos(a))),
        Math.sin(a + j * 0.012) * j * 8,
      ]),
      1.4,
      random,
      0.1,
    );
  }
  ctx.fillStyle = '#e9e6b0';
  ctx.beginPath();
  ctx.arc(-22, 0, 7, 0, 7);
  ctx.fill();
  penLine(ctx, outline, 2.8, random, 0.012);
  return canvas;
}

function drawFern(seed) {
  const random = seededRandom(seed * 41 + 9);
  const [canvas, ctx] = makeCanvas(440, 300);
  ctx.translate(16, 150);
  const bend = 35 - random() * 70;
  const stemAt = (t) => [400 * t, bend * t * t];
  const sprig = (px, py, a, l, d) => {
    const e = [px + Math.cos(a) * l, py + Math.sin(a) * l];
    if (!d) {
      ctx.fillStyle = ['#7fa04b', '#658c40', '#9bb45c'][Math.floor(random() * 3)];
      ctx.beginPath();
      ctx.ellipse((px + e[0]) / 2 + 1.5, (py + e[1]) / 2 - 1, l * 0.56, l * 0.2, a, 0, 7);
      ctx.fill();
    }
    penLine(
      ctx,
      [[px, py], [(px + e[0]) / 2 + (random() - 0.5) * 2, (py + e[1]) / 2], e],
      d ? 1.4 : 0.95,
      random,
      0,
    );
    if (d) {
      for (let i = 1; i <= (d > 1 ? 7 : 4); i++) {
        const u = i / (d > 1 ? 7.5 : 4.6);
        for (const s of [-1, 1]) {
          sprig(
            px + (e[0] - px) * u,
            py + (e[1] - py) * u,
            a + s * (0.85 - u * 0.3),
            l * (d > 1 ? 0.33 : 0.44) * (1.15 - u * 0.75),
            d - 1,
          );
        }
      }
    }
  };
  for (let i = 1; i < 9; i++) {
    const t = 0.1 + i * 0.1;
    const p = stemAt(t);
    for (const s of [-1, 1]) {
      sprig(
        ...p,
        s * (1.0 - t * 0.35),
        130 * Math.sin(Math.PI * Math.pow(1 - t * 0.93, 0.8)) * (0.88 + random() * 0.2) + 9,
        1,
      );
    }
  }
  penLine(
    ctx,
    Array.from({ length: 30 }, (_, i) => stemAt(i / 30)),
    2.4,
    random,
    0,
  );
  return canvas;
}

//make a few of each once and reuse them, drawing them every frame would be way too slow
const leafSprites = {};
for (const k in LEAF_SHAPES) {
  leafSprites[k] = [0, 1, 2, 3].map((i) => drawLeaf(k, i + 1));
}

leafSprites.ivy = [0, 1, 2, 3, 4, 5].map(drawIvy);
leafSprites.round = [0, 1, 2, 3].map(drawRoundLeaf);
leafSprites.fern = [0, 1, 2].map(drawFern);
