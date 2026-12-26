//the six project plants and how they grow and sway

//how big each leaf is, one number per leaf
const LEAF_SIZES = {
  sidequest: [80, 200, 20, 500, 500, 80, 20, 20, 20, 500],
  promptforward: [
    1200, 200, 20, 80, 1200, 1200, 200, 200, 80, 20, 200, 80, 20, 200, 200, 80, 80, 200, 200,
  ],
  versetal: [200, 20, 1200, 200, 500, 1200, 80, 80, 80, 500, 200],
  loadbalancer: [20, 1200, 200, 20, 200, 1200, 200, 1200, 80, 500, 500],
  photosynthesizer: [1200, 200, 500, 500, 80, 80, 200, 200, 20, 20],
  seedlink: [20, 500, 200, 1200, 1200, 500, 200, 80, 80, 20, 500],
};

//h is how tall, len is leaf length, stalk is the leaf stem, drop is how much it hangs
const PLANT_TYPES = {
  sidequest: { h: 0.8, leaf: 'sunflower', len: 1.5, stalk: 0.42, drop: 0.55, bloom: 150 },
  promptforward: { h: 0.93, leaf: 'foxglove', len: 1.45, stalk: 0.1, drop: 0.15, up: 0.6 },
  versetal: { h: 0.72, leaf: 'fern', len: 1.55, stalk: 0.2, drop: 0.2, up: 0.35, bloom: 150 },
  loadbalancer: { h: 0.6, leaf: 'round', len: 0.78, stalk: 0.85, drop: 0 },
  photosynthesizer: {
    h: 0.76,
    leaf: 'poppy',
    len: 1.4,
    stalk: 0.08,
    drop: 0.3,
    up: 0.45,
    bloom: 135,
  },
  seedlink: { h: 0.84, tree: true, leaf: 'beech' },
};

//sway is how far its leaning and speed is how fast
//leafSway follows a little behind so the leaves lag like real ones
const plants = $$('[data-plant]').map((canvas, index) => ({
  canvas,
  id: canvas.dataset.plant,
  index,
  grown: reducedMotion ? 1 : 0,
  visible: false,
  startedAt: 0,
  sway: 0,
  speed: 0,
  leafSway: 0,
  leafSpeed: 0,
}));

//stems and branches, isBark adds the rough lines for the tree
function drawStalk(ctx, points, startWidth, endWidth, colour, random, isBark) {
  const count = points.length;
  const leftSide = [];
  const rightSide = [];
  points.forEach((p, i) => {
    const q = points[Math.min(count - 1, i + 1)];
    const o = points[Math.max(0, i - 1)];
    const d = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
    const w = (startWidth + ((endWidth - startWidth) * i) / (count - 1)) / 2;
    const nx = (-(q[1] - o[1]) / d) * w;
    const ny = ((q[0] - o[0]) / d) * w;
    leftSide.push([p[0] + nx, p[1] + ny]);
    rightSide.push([p[0] - nx, p[1] - ny]);
  });
  tracePath(ctx, [...leftSide, ...[...rightSide].reverse()]);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  leftSide.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  rightSide.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
  ctx.stroke();
  if (startWidth > 4) {
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = 1; i < count - 1; i++) {
      const k = isBark ? 5 : 2;
      for (let j = 0; j < k; j++) {
        const u = isBark ? random() : 0.62 + random() * 0.2;
        const v = j / k;
        const a = leftSide[i];
        const b = rightSide[i];
        const e = leftSide[i + 1];
        const p = [b[0] + (a[0] - b[0]) * (1 - u), b[1] + (a[1] - b[1]) * (1 - u)];
        p[0] += (e[0] - a[0]) * v;
        p[1] += (e[1] - a[1]) * v;
        ctx.moveTo(...p);
        ctx.lineTo(
          p[0] + (isBark ? (random() - 0.5) * 2 : -1.5),
          p[1] - (isBark ? 5 + random() * 7 : 4),
        );
      }
    }
    ctx.stroke();
  }
}

//some leaves go behind the stem and some in front so it doesnt look flat
function drawPlant(plant, now) {
  const [ctx, canvasWidth, height] = plant.fit || (plant.fit = fitCanvas(plant.canvas));
  const width = canvasWidth / 1.6;
  ctx.clearRect(0, 0, canvasWidth, height);
  const type = PLANT_TYPES[plant.id];
  const random = seededRandom(plant.index * 97 + 11);
  const leafSizes = LEAF_SIZES[plant.id];
  const scale = Math.min(plant.big ? 1.5 : 1.12, width / 215);
  const stemHeight = (height - 24) * type.h * Math.min(1, 0.72 + width / 650);
  const baseX = canvasWidth / 2;
  const lean = (random() - 0.5) * width * 0.14;
  const air = reducedMotion ? 0 : Math.sin(now / 1900 + plant.index * 1.3) * 0.012;
  const stemSwing = air + plant.sway;
  const leafSwing = air * 3 + plant.leafSway * 2.4;
  const grown = easeOut(plant.grown);
  const stemAt = (u) => [
    baseX +
      Math.sin(u * 2.8 + plant.index * 1.7) * width * 0.05 * u +
      lean * u * u +
      stemSwing * stemHeight * u * u * 1.1,
    height + 3 - stemHeight * u + Math.abs(stemSwing) * stemHeight * u * u * 0.25,
  ];
  if (type.tree) {
    return drawTree(ctx, plant, random, leafSizes, scale, stemHeight, stemAt, grown, leafSwing);
  }
  const leaves = [];
  leafSizes.forEach((lines, i) => {
    const u = 0.1 + ((plant.id === 'promptforward' ? 0.52 : 0.72) * (i + 0.4)) / leafSizes.length;
    leaves.push([
      u,
      i % 2 ? 1 : -1,
      (24 + Math.log10(lines + 1) * 15) * scale * type.len * (1.12 - u * 0.35),
      random(),
      random(),
    ]);
  });
  const drawLeafOnStem = ([u, d, size, r1, r2]) => {
    const k = easeOut(clamp((grown - u) * 4.2));
    if (!k) {
      return;
    }
    const [a, b] = stemAt(u);
    const up = (type.up || 0.42) + r1 * 0.35;
    const ang = d > 0 ? -up : Math.PI + up;
    const sl = size * type.stalk * k;
    const e = [a + Math.cos(ang) * sl + leafSwing * sl * 0.3, b + Math.sin(ang) * sl * 0.9];
    drawStalk(
      ctx,
      Array.from({ length: 7 }, (_, i) => {
        const v = i / 6;
        return [a + (e[0] - a) * v, b + (e[1] - b) * v - Math.sin(v * 3.14) * sl * 0.14];
      }),
      3 * scale,
      2 * scale,
      '#8aa25a',
      random,
    );
    if (type.leaf === 'round') {
      placeSprite(
        ctx,
        leafSprites.round[Math.floor(r2 * 4)],
        e[0],
        e[1],
        (d > 0 ? 0 : Math.PI) + leafSwing + r1 * 0.6,
        size * k,
        108,
        130,
        d > 0 ? 1 : -1,
      );
    } else {
      const q = ang + d * (type.drop + (1 - k) * -0.7 + r2 * 0.3) + leafSwing * (1.1 - u * 0.3);
      placeSprite(
        ctx,
        leafSprites[type.leaf][Math.floor(r2 * leafSprites[type.leaf].length)],
        e[0],
        e[1],
        q,
        size * k,
        18,
        150,
        d > 0 ? 1 : -1,
      );
    }
  };
  leaves.filter((_, i) => i % 3 === 0).forEach(drawLeafOnStem);
  const top = Math.max(0.02, grown);
  drawStalk(
    ctx,
    Array.from({ length: 26 }, (_, i) => stemAt((top * i) / 25)),
    (plant.id === 'sidequest' ? 10 : 7.5) * scale,
    3.2 * scale,
    plant.id === 'photosynthesizer' ? '#879c72' : '#84a052',
    random,
  );
  leaves.filter((_, i) => i % 3).forEach(drawLeafOnStem);
  const k = easeOut(clamp((grown - 0.86) * 7));
  if (!k) {
    return;
  }
  const [a, b] = stemAt(top);
  if (plant.id === 'promptforward') {
    for (let i = 0; i < 17; i++) {
      const u = top - 0.012 - i * 0.021;
      const p = stemAt(u);
      const d = [1, -1, 0.25][i % 3];
      const z = (11 + i * 1.75) * scale * k;
      placeSprite(
        ctx,
        bellSprites[i % 4],
        p[0] + d * 2 * scale,
        p[1],
        -d * (1.05 - Math.abs(d) * 0.12) + leafSwing * 1.6,
        z,
        75,
        14,
      );
    }
  } else if (type.bloom) {
    const c = bloomSprites[plant.id];
    const z = type.bloom * scale * k;
    placeSprite(
      ctx,
      c,
      a,
      b,
      leafSwing * 1.3 + stemSwing,
      z,
      210,
      plant.id === 'versetal' ? 250 : 210,
    );
  } else {
    for (let i = 0; i < 3; i++) {
      placeSprite(
        ctx,
        leafSprites.round[i],
        a + (i - 1) * 9 * scale,
        b - 3 - (i % 2) * 8 * scale,
        i + leafSwing,
        26 * scale * k,
        130,
        130,
      );
    }
  }
}

//Seedlink is a tree so it needs branches
function drawTree(ctx, plant, random, leafSizes, scale, stemHeight, stemAt, grown, leafSwing) {
  const width = ctx.canvas.width / density / 1.6;
  const branches = [];
  const leaves = [];
  leafSizes.forEach((lines, i) => {
    const u = 0.34 + (0.62 * (i + 0.3)) / leafSizes.length;
    const d = i % 2 ? 1 : -1;
    const k = easeOut(clamp((grown - u * 0.8) * 4.5));
    const crown = Math.sin(Math.PI * clamp((u - 0.16) / 0.92));
    const len = Math.min(
      width * 0.4,
      (62 + Math.log10(lines + 2) * 13) * scale * (0.3 + crown * 0.95),
    );
    const r = [random(), random(), random()];
    if (!k) {
      return;
    }
    const [a, b] = stemAt(u * Math.max(0.35, Math.min(1, grown * 1.05)));
    const up = 0.3 + u * 0.75 + r[0] * 0.2;
    const P = [];
    for (let j = 0; j <= 9; j++) {
      const v = (j / 9) * k;
      const q = up + v * 0.35;
      P.push([
        a +
          d * Math.cos(q) * len * v +
          Math.sin(v * 7 + r[1] * 6) * 2.2 * scale +
          leafSwing * len * v * 0.35,
        b - Math.sin(q) * len * v,
      ]);
    }
    branches.push([P, (6.2 - u * 3.6) * scale, 1.3 * scale]);
    for (let m = 0; m < 5; m++) {
      const v = 0.26 + m * 0.165;
      const j = Math.min(9, Math.round(v * 9));
      const p = P[j];
      const q = (m % 2 ? 1 : -1) * 0.75;
      const tl = len * (0.4 - 0.035 * m) * k;
      const an = (d > 0 ? -up : Math.PI + up) + q;
      const e = [p[0] + Math.cos(an) * tl + leafSwing * tl * 0.5, p[1] + Math.sin(an) * tl];
      branches.push([
        [p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 - 2 * scale], e],
        1.9 * scale,
        0.9 * scale,
      ]);
      for (let z = 0; z < 4; z++) {
        const y = 0.35 + z * 0.22;
        const f = [p[0] + (e[0] - p[0]) * y, p[1] + (e[1] - p[1]) * y];
        leaves.push([
          f,
          an + (z % 2 ? 0.8 : -0.7) + (random() - 0.5) * 0.7,
          (19 + random() * 10) * scale * k,
          Math.floor(random() * 4),
          z % 2 ? 1 : -1,
        ]);
      }
    }
    leaves.push([P[9], d > 0 ? -up : Math.PI + up, 25 * scale * k, 1, 1]);
  });
  leaves.forEach((f, i) => {
    if (i % 3 === 0) {
      placeSprite(
        ctx,
        leafSprites.beech[f[3]],
        ...f[0],
        f[1] + leafSwing * 1.8,
        f[2],
        18,
        150,
        f[4],
      );
    }
  });
  branches.forEach((branch) => drawStalk(ctx, ...branch, '#8b7355', random));
  drawStalk(
    ctx,
    Array.from({ length: 22 }, (_, i) => {
      const u = (i / 21) * Math.max(0.03, grown);
      const p = stemAt(u);
      return [p[0] + Math.sin(u * 9) * 3.4 * scale, p[1]];
    }),
    17 * scale,
    2.4 * scale,
    '#97805f',
    random,
    true,
  );
  leaves.forEach((f, i) => {
    if (i % 3) {
      placeSprite(
        ctx,
        leafSprites.beech[f[3]],
        ...f[0],
        f[1] + leafSwing * 1.8,
        f[2],
        18,
        150,
        f[4],
      );
    }
  });
}

onVisible(
  plants.map((plant) => plant.canvas),
  (canvas, isVisible) => {
    const plant = plants.find((plant) => plant.canvas === canvas);
    plant.visible = isVisible;
    if (isVisible && !plant.startedAt) {
      plant.startedAt = performance.now() + (plant.index % 6) * 140;
    }
  },
  { threshold: 0.15 },
);

//brushing past a plant pushes it, the faster you go the more it swings
plants.forEach((plant) => {
  const plot = plant.canvas.parentNode;
  plot.addEventListener(
    'pointerenter',
    (e) => (plant.speed += (e.offsetX < plot.clientWidth / 2 ? 1 : -1) * 0.0125),
  );
  plot.addEventListener(
    'pointermove',
    (e) => (plant.speed += clamp(e.movementX, -30, 30) * 0.00033),
  );
});
