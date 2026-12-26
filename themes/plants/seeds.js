//the patch of dirt at the bottom of the page where people can grow their own garden
const patchCanvas = $('#patch');
const SKY = '#cfe0c3';
//lighter than the page because the night tint goes on top of it
const NIGHT_SKY = '#293f5a';
const DIRT = '#5a3524';
const CLOSEST = 40;
const isNight = () => document.body.classList.contains('night');
let patch = null;
let patchVisible = false;
let patchRunning = false;

//petal flowers that are only used down here, made the first time someone plants one
const extraFlowers = {};
const EXTRA_COLOURS = {
  daisy: [16, 26, ['#fffdf4', '#e6e2cf', '#ffffff'], ['#e9b83f', '#c98a22', '#f8d55a']],
  cosmos: [8, 58, ['#e58bb0', '#c65f8d', '#f6bcd2'], ['#e9b83f', '#b9781f', '#f8d55a']],
  cornflower: [12, 34, ['#5b7fd0', '#3c5aa8', '#8fabea'], ['#3a3068', '#2a2250', '#6a5aa0']],
  aster: [22, 17, ['#a779c9', '#7f52a6', '#cbaae2'], ['#e0a52c', '#b9781f', '#f8d55a']],
};

function flowerFor(name) {
  if (bloomSprites[name]) {
    return bloomSprites[name];
  }
  if (!extraFlowers[name]) {
    const [petals, wide, colours, middle] = EXTRA_COLOURS[name];
    const [canvas, ctx] = makeCanvas(420, 420);
    const random = seededRandom(petals * 7);
    ctx.translate(210, 210);
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate((i / petals) * 6.283 + (random() - 0.5) * 0.12);
      ctx.translate(26, 0);
      drawPetal(ctx, 158 * (0.9 + random() * 0.14), wide, colours, random);
      ctx.restore();
    }
    const circle = Array.from({ length: 30 }, (_, i) => [
      Math.cos(i * 0.21) * 42,
      Math.sin(i * 0.21) * 42,
    ]);
    paintWash(ctx, circle, middle, random, 1);
    penLine(ctx, circle, 2, random, 0);
    for (let i = 0; i < 60; i++) {
      const a = i * 2.4;
      const r = 5 * Math.sqrt(i);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.5, 0, 7);
      ctx.fill();
    }
    extraFlowers[name] = canvas;
  }
  return extraFlowers[name];
}

//tall is how much of the sky it fills, size is how big the flower is
const SEED_KINDS = [
  { flower: 'sidequest', leaf: 'sunflower', tall: 0.8, size: 104, long: 62 },
  { flower: 'cosmos', leaf: 'fern', tall: 0.62, size: 70, long: 58 },
  { flower: 'photosynthesizer', leaf: 'poppy', tall: 0.55, size: 78, long: 60 },
  { flower: 'cornflower', leaf: 'poppy', tall: 0.7, size: 56, long: 46 },
  { bells: true, leaf: 'foxglove', tall: 0.82, long: 62 },
  { flower: 'daisy', leaf: 'poppy', tall: 0.45, size: 64, long: 50 },
  { flower: 'versetal', leaf: 'fern', tall: 0.72, size: 92, long: 60 },
  { flower: 'aster', leaf: 'foxglove', tall: 0.5, size: 60, long: 48 },
];

//at and deep are fractions so the garden still fits when the screen changes size
let garden = [];
const newPlant = (at, deep, kind, seed, startedAt) => ({
  at,
  deep,
  kind,
  seed,
  startedAt,
  sway: 0,
  speed: 0,
});

//remembers the garden for next time, some browsers dont allow this so its in a try
function saveGarden() {
  try {
    localStorage.setItem(
      'garden',
      JSON.stringify(garden.map(({ at, deep, kind, seed }) => [at, deep, kind, seed])),
    );
  } catch {}
  const count = garden.length;
  patchCanvas.setAttribute(
    'aria-label',
    count ? `A garden with ${count} plant${count > 1 ? 's' : ''} you grew` : 'An empty patch of dirt',
  );
}

function loadGarden() {
  try {
    const saved = JSON.parse(localStorage.getItem('garden')) || [];
    garden = saved
      .filter((p) => p.length === 4 && p.every(Number.isFinite) && SEED_KINDS[p[2]])
      .map(([at, deep, kind, seed]) => newPlant(clamp(at), clamp(deep), kind, seed, -1e6));
  } catch {}
  saveGarden();
}

const mostPlants = () => Math.floor((patch.width - 40) / CLOSEST);
//a phone cant fit as many so it only shows the newest ones
const shownPlants = () => garden.slice(-mostPlants());
const plantX = (plant) => 30 + plant.at * (patch.width - 60);
const plantY = (plant) =>
  patch.ground + 26 + plant.deep * Math.max(10, patch.height - patch.ground - 90);

//everything that doesnt move gets drawn once: the sky, the dirt hanging down and the ground
function buildPatch() {
  const [ctx, width, height] = fitCanvas(patchCanvas);
  const ground = Math.round(height * 0.66);
  const random = seededRandom(52);
  const back = document.createElement('canvas');
  back.width = patchCanvas.width;
  back.height = patchCanvas.height;
  const paint = back.getContext('2d');
  paint.scale(back.width / width, back.height / height);
  const roof = [];
  const floor = [];
  //starts and ends off the edge so the outline doesnt show on the sides
  for (let x = -12; x <= width + 24; x += 12) {
    roof.push([x, 20 + Math.sin(x / 90) * 8 + Math.sin(x / 31 + 1) * 5 + random() * 5]);
    floor.push([x, ground + Math.sin(x / 130 + 2) * 5 + random() * 2]);
  }
  const sky = new Path2D();
  roof.forEach((p, i) => (i ? sky.lineTo(...p) : sky.moveTo(...p)));
  [...floor].reverse().forEach((p) => sky.lineTo(...p));
  sky.closePath();
  paint.fillStyle = DIRT;
  paint.fillRect(0, 0, width, height);
  paint.fillStyle = isNight() ? NIGHT_SKY : SKY;
  paint.fill(sky);
  paint.strokeStyle = INK;
  paint.lineWidth = 1.4;
  paint.stroke(sky);
  paint.lineCap = 'round';
  //little roots poking out of the dirt above
  for (let i = 0; i < width / 34; i++) {
    const [x, y] = roof[Math.floor(random() * roof.length)];
    const long = 8 + random() * 22;
    for (const [colour, thick] of [
      ['#2a150c', 3.2],
      ['#cfa77a', 1.6],
    ]) {
      paint.strokeStyle = colour;
      paint.lineWidth = thick;
      paint.beginPath();
      paint.moveTo(x, y - 6);
      paint.quadraticCurveTo(x + long * 0.3, y + long * 0.5, x - long * 0.15, y + long);
      paint.stroke();
    }
  }
  for (let i = 0; i < width / 3; i++) {
    const x = random() * width;
    const y = floor[Math.floor(x / 12) + 1][1] + 2;
    const long = 5 + random() * random() * 20;
    paint.strokeStyle = ['#5d7a3a', '#7f9a48', '#3f5f34', '#a3a653'][Math.floor(random() * 4)];
    paint.lineWidth = 1 + random() * 1.3;
    paint.beginPath();
    paint.moveTo(x, y);
    paint.quadraticCurveTo(x, y - long * 0.6, x + (random() - 0.5) * 12, y - long);
    paint.stroke();
  }
  for (let i = 0; i < width / 26; i++) {
    const r = 2 + random() * 6;
    paint.fillStyle = ['#8d7560', '#a89078', '#6f5a48', '#74503a'][i % 4];
    paint.strokeStyle = '#2a150c';
    paint.lineWidth = 1;
    paint.beginPath();
    paint.ellipse(
      random() * width,
      ground + 22 + random() * (height - ground - 30),
      r * 1.4,
      r,
      random(),
      0,
      7,
    );
    paint.fill();
    paint.stroke();
  }
  //a few seeds already waiting in the dirt
  const seedCount = Math.min(9, Math.floor(width / 75));
  const seeds = Array.from({ length: seedCount }, (_, i) => [
    (i + 0.3 + random() * 0.4) / seedCount,
    0.1 + random() * 0.8,
  ]);
  patch = { ctx, width, height, ground, sky, back, seeds };
  garden.forEach((plant) => (plant.roots = null));
}

function drawSeed(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#ecd3ad';
  ctx.strokeStyle = '#2a150c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.quadraticCurveTo(-2, -7, 8, -1);
  ctx.quadraticCurveTo(0, 7, -8, 0);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(4, -0.5);
  ctx.stroke();
  ctx.restore();
}

//they turn around before hitting the bottom, this fixes roots getting cut off
function growRoots(plant) {
  const random = seededRandom(plant.seed + 5);
  const roots = [];
  const grow = (x, y, angle, length, thick, startAt) => {
    const points = [[x, y]];
    for (let i = 0; i < length; i++) {
      angle += (random() - 0.5) * 0.7 + (1.57 - angle) * 0.03;
      x += Math.cos(angle) * 5;
      y += Math.sin(angle) * 5;
      if (y > patch.height - 8) {
        break;
      }
      points.push([x, y]);
      if (thick > 1.4 && random() < 0.28) {
        const side = random() < 0.5 ? -1 : 1;
        grow(x, y, angle + side * (0.6 + random() * 0.6), length * 0.5, thick * 0.55, startAt + i);
      }
    }
    roots.push({ points, thick, startAt });
  };
  [-0.9, 0, 0.9].forEach((lean) =>
    grow(plantX(plant), plantY(plant), 1.57 + lean, 7 + random() * 7, 2.6, 0),
  );
  return roots;
}

function drawRootsOf(ctx, plant, progress) {
  plant.roots ??= growRoots(plant);
  for (const [colour, extra] of [
    ['#2a150c', 1.8],
    ['#cfa77a', 0],
  ]) {
    ctx.strokeStyle = colour;
    for (const { points, thick, startAt } of plant.roots) {
      const reach = clamp((progress * 24 - startAt) / 14) * (points.length - 1);
      ctx.lineWidth = thick + extra;
      ctx.beginPath();
      points.slice(0, Math.ceil(reach) + 1).forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      ctx.stroke();
    }
  }
}

function drawGrownPlant(ctx, plant, now) {
  const { height, ground, width } = patch;
  const kind = SEED_KINDS[plant.kind];
  const random = seededRandom(plant.seed);
  const age = reducedMotion ? 1 : clamp((now - plant.startedAt) / 4600);
  const x = plantX(plant);
  const y = plantY(plant);
  const scale = clamp(ground / 330, 0.7, 1.15) * (0.88 + random() * 0.24);
  const tall = (ground - 70) * kind.tall * (0.82 + random() * 0.24);
  const lean = (random() - 0.5) * 34;
  const bend = (random() - 0.5) * 22;
  const air = reducedMotion ? 0 : Math.sin(now / 1900 + plant.seed) * 0.014;
  const swing = air + plant.sway;
  const top = ground - tall;
  drawRootsOf(ctx, plant, clamp(age * 2.2));
  drawSeed(ctx, x, y, plant.seed % 3);
  const grown = easeOut(clamp((age - 0.25) / 0.75));
  if (!grown) {
    return;
  }
  //only the part above the ground leans and sways
  const stemAt = (u) => {
    const stemY = y - (y - top) * u;
    const above = clamp((ground - stemY) / tall);
    const stemX =
      x + Math.sin(above * 3) * bend + lean * above * above + swing * tall * above * above;
    return [clamp(stemX, 14, width - 14), stemY];
  };
  const groundAt = (y - ground) / (y - top);
  const leafCount = kind.bells ? 7 : 6;
  const leaves = Array.from({ length: leafCount }, (_, i) => ({
    u: groundAt + (1 - groundAt) * (0.06 + ((kind.bells ? 0.42 : 0.66) * i) / leafCount),
    side: i % 2 ? 1 : -1,
    long: kind.long * scale * (1.1 - i * 0.08) * (0.85 + random() * 0.3),
    up: 0.45 + random() * 0.4,
    which: random(),
  }));
  const drawLeaf = ({ u, side, long, up, which }) => {
    const open = easeOut(clamp((grown - u) * 5));
    const [leafX, leafY] = stemAt(u);
    const sprites = leafSprites[kind.leaf];
    placeSprite(
      ctx,
      sprites[Math.floor(which * sprites.length)],
      leafX,
      leafY,
      (side > 0 ? -up : Math.PI + up) + swing * 2.2,
      long * open,
      18,
      150,
      side,
    );
  };
  leaves.filter((_, i) => i % 3 === 0).forEach(drawLeaf);
  const stem = Array.from({ length: 18 }, (_, i) => stemAt((grown * i) / 17));
  drawStalk(ctx, stem, 6.5 * scale, 2.8 * scale, '#84a052', random);
  leaves.filter((_, i) => i % 3).forEach(drawLeaf);
  const open = easeOut(clamp((grown - 0.88) * 8.4));
  if (!open) {
    return;
  }
  if (kind.bells) {
    for (let i = 0; i < 13; i++) {
      const [bellX, bellY] = stemAt(1 - i * 0.026);
      const side = [1, -1, 0.25][i % 3];
      placeSprite(
        ctx,
        bellSprites[i % 4],
        bellX + side * 2,
        bellY,
        -side * 1.02 + swing * 1.6,
        (9 + i * 1.5) * scale * open,
        75,
        14,
      );
    }
    return;
  }
  const [flowerX, flowerY] = stemAt(grown);
  placeSprite(
    ctx,
    flowerFor(kind.flower),
    flowerX,
    flowerY,
    swing * 1.4 + lean * 0.006,
    kind.size * scale * open,
    210,
    kind.flower === 'versetal' ? 250 : 210,
  );
}

function drawPatch(now) {
  const { ctx, width, height, sky, back, seeds } = patch;
  ctx.drawImage(back, 0, 0, width, height);
  const plants = shownPlants();
  //a seed goes away once something grows there
  seeds.forEach(([at, deep], i) => {
    const spot = { at, deep };
    if (!plants.some((plant) => Math.abs(plantX(plant) - plantX(spot)) < 24)) {
      drawSeed(ctx, plantX(spot), plantY(spot), i * 1.3);
    }
  });
  for (const plant of plants) {
    if (!reducedMotion) {
      plant.speed = (plant.speed - plant.sway * 0.011) * 0.955;
      plant.sway = clamp(plant.sway + plant.speed, -0.3, 0.3);
    }
    drawGrownPlant(ctx, plant, now);
  }
  if (isNight()) {
    ctx.save();
    ctx.clip(sky);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#a3b1cf';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
    const box = patchCanvas.getBoundingClientRect();
    drawFireflies(ctx, box.left, box.top);
    ctx.restore();
  }
}

function patchFrame(now) {
  drawPatch(now);
  if (patchVisible && !reducedMotion) {
    requestAnimationFrame(patchFrame);
  } else {
    patchRunning = false;
  }
}

//day and night have a different sky so the background gets drawn again
function changePatchSky() {
  buildPatch();
  drawPatch(performance.now());
}

function runPatch() {
  if (patch && !patchRunning) {
    patchRunning = true;
    requestAnimationFrame(patchFrame);
  }
}

//looks for the closest empty spot, this fixes plants growing on top of each other
function plantSeed(x, y) {
  const others = shownPlants();
  const isFree = (spot) => others.every((plant) => Math.abs(plantX(plant) - spot) >= CLOSEST);
  let spot = null;
  for (let away = 0; away < patch.width && spot === null; away += 4) {
    spot = [x - away, x + away].find((s) => s > 29 && s < patch.width - 29 && isFree(s)) ?? null;
  }
  if (spot === null) {
    //no room left so it takes over from the plant you clicked on
    const nearest = others.reduce((a, b) =>
      Math.abs(plantX(a) - x) < Math.abs(plantX(b) - x) ? a : b,
    );
    spot = plantX(nearest);
    garden.splice(garden.indexOf(nearest), 1);
  }
  //picks whatever you have the least of so the garden stays mixed
  const count = (kind) => garden.filter((plant) => plant.kind === kind).length;
  const least = Math.min(...SEED_KINDS.map((_, kind) => count(kind)));
  const choices = SEED_KINDS.map((_, kind) => kind).filter((kind) => count(kind) === least);
  const deepest = Math.max(10, patch.height - patch.ground - 90);
  garden.push(
    newPlant(
      (spot - 30) / (patch.width - 60),
      clamp((y - patch.ground - 26) / deepest),
      choices[Math.floor(Math.random() * choices.length)],
      Math.floor(Math.random() * 1e6),
      performance.now(),
    ),
  );
  garden = garden.slice(-60);
  saveGarden();
  runPatch();
}

//click and not pointerdown, this fixes planting by accident when you scroll with your thumb
patchCanvas.addEventListener('click', (e) => {
  const box = patchCanvas.getBoundingClientRect();
  plantSeed(e.clientX - box.left, e.clientY - box.top);
});
patchCanvas.addEventListener('pointermove', (e) => {
  const x = e.clientX - patchCanvas.getBoundingClientRect().left;
  shownPlants().forEach((plant) => {
    if (Math.abs(plantX(plant) - x) < 45) {
      plant.speed += clamp(e.movementX, -30, 30) * 0.0004;
    }
  });
});
$('#plantone').addEventListener('click', () => {
  plantSeed(
    30 + Math.random() * (patch.width - 60),
    patch.ground + 26 + Math.random() * (patch.height - patch.ground - 90),
  );
  patchCanvas.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'instant' : 'smooth' });
});
$('#digup').addEventListener('click', () => {
  garden = [];
  saveGarden();
  runPatch();
});

loadGarden();
buildPatch();
onVisible(
  [patchCanvas],
  (_, isVisible) => {
    patchVisible = isVisible;
    if (isVisible) {
      runPatch();
    }
  },
  { threshold: 0.02 },
);
