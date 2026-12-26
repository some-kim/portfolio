//the flowers for each project
function drawPetal(ctx, length, width, colours, random, crumple = 0) {
  const wobbleEdge = wobble(random);
  const oneSide = [];
  const otherSide = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const f = crumple
      ? Math.pow(Math.sin(1.571 * Math.min(1, t * 1.12)), 0.8) *
        (t > 0.88 ? Math.sqrt(Math.max(0, 1 - ((t - 0.88) / 0.125) ** 2)) : 1)
      : Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.7);
    oneSide.push([
      length * t * (1 + crumple * 0.05 * wobbleEdge(t)),
      -width * f * (1 + 0.14 * wobbleEdge(t)),
    ]);
    otherSide.push([
      length * t * (1 + crumple * 0.04 * wobbleEdge(t + 0.3)),
      width * f * (1 + 0.14 * wobbleEdge(t + 0.4)),
    ]);
  }
  const outline = [...oneSide, ...otherSide.reverse()];
  paintWash(ctx, outline, colours, random, 2.5);
  for (let i = 0; i < (crumple ? 20 : 7); i++) {
    const s = (random() - 0.5) * 1.5;
    const t0 = 0.08 + random() * 0.3;
    const t1 = t0 + 0.2 + random() * 0.42;
    penLine(
      ctx,
      Array.from({ length: 8 }, (_, j) => {
        const t = t0 + ((t1 - t0) * j) / 7;
        return [length * t, width * s * Math.sin(Math.min(1.57, t * 2.2))];
      }),
      0.95,
      random,
      0.1,
    );
  }
  penLine(ctx, outline, 2, random, 0.015);
}

//one flower per project, sidequest is the sunflower
const BLOOMS = {
  sidequest() {
    const [canvas, ctx] = makeCanvas(420, 420);
    const random = seededRandom(4);
    ctx.translate(210, 210);
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 17; i++) {
        ctx.save();
        ctx.rotate((i + k * 0.5) * 0.3696 + (random() - 0.5) * 0.13);
        ctx.translate(56, 0);
        drawPetal(
          ctx,
          (k ? 112 : 134) * (0.9 + random() * 0.16),
          21,
          k ? ['#efb52a', '#d98a1c', '#f8d55a'] : ['#dd9a22', '#b96f18', '#efbd3b'],
          random,
        );
        ctx.restore();
      }
    }
    paintWash(
      ctx,
      Array.from({ length: 50 }, (_, i) => [Math.cos(i * 0.1257) * 74, Math.sin(i * 0.1257) * 72]),
      ['#7a4a24', '#4e2c18', '#9a6a2f'],
      random,
      2,
    );
    for (let i = 2; i < 330; i++) {
      const a = i * 2.39996;
      const r = 4.05 * Math.sqrt(i);
      ctx.fillStyle = i < 90 ? '#c0a046' : i % 3 ? INK : '#d9a53a';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, i < 90 ? 1.5 : 1.9, 0, 7);
      ctx.fill();
    }
    return canvas;
  },
  photosynthesizer() {
    const [canvas, ctx] = makeCanvas(420, 420);
    const random = seededRandom(12);
    ctx.translate(210, 210);
    [
      [0.5, 1],
      [2.3, 1],
      [4.2, 0.98],
      [5.6, 0.85],
      [1.45, 0.8],
    ].forEach(([a, s]) => {
      ctx.save();
      ctx.rotate(a);
      drawPetal(ctx, 178 * s, 112 * s, ['#e0523c', '#b8322c', '#f08a63', '#c93a30'], random, 1);
      ctx.restore();
    });
    for (let i = 0; i < 70; i++) {
      const a = random() * 6.28;
      const r = 24 + random() * 34;
      penLine(
        ctx,
        [
          [Math.cos(a) * 14, Math.sin(a) * 14],
          [Math.cos(a) * r, Math.sin(a) * r],
        ],
        1,
        random,
        0,
      );
      ctx.fillStyle = '#2a1c2c';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, 3.4, 2, a, 0, 7);
      ctx.fill();
    }
    paintWash(
      ctx,
      Array.from({ length: 24 }, (_, i) => [Math.cos(i * 0.262) * 19, Math.sin(i * 0.262) * 19]),
      ['#8f9d5a', '#5d7040', '#c3c98a'],
      random,
      1,
    );
    for (let i = 0; i < 9; i++) {
      penLine(
        ctx,
        [
          [0, 0],
          [Math.cos(i * 0.698) * 18, Math.sin(i * 0.698) * 18],
        ],
        1.6,
        random,
        0,
      );
    }
    return canvas;
  },
  versetal() {
    const [canvas, ctx] = makeCanvas(420, 260);
    const random = seededRandom(6);
    ctx.translate(210, 250);
    for (let i = 0; i < 19; i++) {
      const a = -1.571 + (i - 9) * 0.125;
      const l = 170 + 26 * Math.cos((i - 9) * 0.3) + random() * 22;
      const e = [Math.cos(a) * l * 1.02, Math.sin(a) * l * 0.86];
      penLine(ctx, [[0, 0], [e[0] * 0.45, e[1] * 0.55], e], 1.6, random, 0);
      for (let k = 0; k < 15; k++) {
        const q = k * 2.4;
        const r = 5.3 * Math.sqrt(k);
        const px = e[0] + Math.cos(q) * r * 1.25;
        const py = e[1] - 4 + Math.sin(q) * r * 0.72;
        ctx.fillStyle = k % 4 ? '#fffdf4' : '#efe9cf';
        for (let m = 0; m < 5; m++) {
          ctx.beginPath();
          ctx.arc(px + Math.cos(m * 1.257) * 3, py + Math.sin(m * 1.257) * 2.6, 2.5, 0, 7);
          ctx.fill();
        }
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.arc(px, py, 4.6, random() * 6, random() * 3 + 4);
        ctx.stroke();
        ctx.fillStyle = '#b9a23f';
        ctx.fillRect(px - 0.8, py - 0.8, 1.8, 1.8);
      }
    }
    return canvas;
  },
};

//one foxglove bell for PromptForward
function drawBell(seed) {
  const random = seededRandom(seed + 20);
  const [canvas, ctx] = makeCanvas(150, 190);
  ctx.translate(75, 14);
  const oneSide = [];
  const otherSide = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const w = 14 + 34 * Math.pow(t, 0.62) + (t > 0.86 ? (t - 0.86) * 90 : 0);
    oneSide.push([-w, 150 * t]);
    otherSide.push([w, 150 * t]);
  }
  const lip = Array.from({ length: 22 }, (_, i) => {
    const t = i / 21;
    return [-61 + 122 * t, 150 + 12 * Math.abs(Math.sin(t * 9.42)) + 7 * Math.sin(t * 3.14)];
  });
  const outline = [...oneSide, ...lip, ...otherSide.reverse()];
  paintWash(
    ctx,
    outline,
    [
      ['#a862a8', '#7c3f88', '#cf96c4'],
      ['#955699', '#6d357c', '#bd82b8'],
    ][seed % 2],
    random,
    3,
  );
  ctx.save();
  tracePath(ctx, outline);
  ctx.clip();
  ctx.strokeStyle = INK;
  for (let i = 0; i < 48; i++) {
    const t = random() * 0.85;
    const w = 20 + 30 * t;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(w * (0.2 + random() * 0.6), 150 * t);
    ctx.lineTo(w * (0.3 + random() * 0.65), 150 * t + 22);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.fillStyle = '#f0d9ea';
  ctx.beginPath();
  ctx.ellipse(0, 150, 48, 12, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#5a2044';
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.ellipse(-30 + random() * 60, 146 + random() * 9, 2.8, 1.9, 0, 0, 7);
    ctx.fill();
  }
  penLine(ctx, [...outline, outline[0]], 2.3, random, 0.015);
  return canvas;
}

const bellSprites = [0, 1, 2, 3].map(drawBell);
const bloomSprites = {};
for (const k in BLOOMS) {
  bloomSprites[k] = BLOOMS[k]();
}

//this fixes flowers looking crunchy when theyre small, we shrink in steps instead of all at once
const smallerCopies = (sprite) => {
  if (!sprite.m) {
    sprite.m = [sprite];
    while (sprite.m.at(-1).width > 40) {
      const previous = sprite.m.at(-1);
      const [half, ctx] = makeCanvas(previous.width / 2, previous.height / 2);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(previous, 0, 0, half.width, half.height);
      sprite.m.push(half);
    }
  }
  return sprite.m;
};

const density = Math.min(devicePixelRatio || 1, 2);

//puts a leaf or flower somewhere, anchor is the point its attached by
const placeSprite = (ctx, sprite, x, y, angle, length, anchorX, anchorY, flip = 1) => {
  if (length < 1) {
    return;
  }
  const copies = smallerCopies(sprite);
  let i = 0;
  while (i < copies.length - 1 && copies[i + 1].width >= length * density * 1.05) {
    i++;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const scale = length / sprite.width;
  ctx.scale(scale, scale * flip);
  ctx.drawImage(copies[i], -anchorX, -anchorY, sprite.width, sprite.height);
  ctx.restore();
};
