//the roots under the plants and the grass on top
const rootCanvas = $('#roots');
let roots;

function buildRoots() {
  const [ctx, width, height] = fitCanvas(rootCanvas);
  const random = seededRandom(31);
  const all = [];
  //roots split into smaller roots and slowly bend down
  const grow = (x, y, angle, length, thickness, startAt) => {
    const points = [[x, y]];
    for (let i = 0; i < length; i++) {
      angle += (random() - 0.5) * 0.62 + (1.57 - angle) * 0.035;
      x += Math.cos(angle) * 6;
      y += Math.sin(angle) * 6;
      points.push([x, y]);
      if (thickness > 0.8 && random() < 0.24) {
        grow(
          x,
          y,
          angle + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.7),
          length * (0.25 + random() * 0.4),
          thickness * 0.5,
          startAt + i,
        );
      }
    }
    all.push({ p: points, wd: thickness, st: startAt });
  };
  const clumps = width < 960 ? 2 : 6;
  for (let i = 0; i < clumps; i++) {
    for (let k = -1; k < 2; k++) {
      grow(
        (width * (i + 0.5)) / clumps + k * 5,
        -2,
        1.57 - k * 0.55 + (random() - 0.5) * 0.3,
        (k ? 11 : 17) + random() * 12,
        k ? 3 : 5.4,
        random() * 4,
      );
    }
  }
  roots = { x: ctx, w: width, h: height, all };
}

//dark first and then light on top so they have an outline
function drawRoots(progress) {
  const { x: ctx, w: width, h: height, all } = roots;
  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    for (const root of all) {
      const reached = clamp((progress * 42 - root.st) / root.p.length) * (root.p.length - 1);
      if (reached <= 0) {
        continue;
      }
      for (let i = 1; i <= reached; i++) {
        const taper = 1 - (i / root.p.length) * 0.75;
        ctx.strokeStyle = pass ? '#cfa77a' : '#2a150c';
        ctx.lineWidth = root.wd * taper + (pass ? 0 : 2);
        ctx.beginPath();
        ctx.moveTo(...root.p[i - 1]);
        ctx.lineTo(...root.p[i]);
        ctx.stroke();
      }
    }
  }
}

buildRoots();
const turfCanvas = $('#turf');

//blades of grass and a few stones
function drawTurf() {
  const [ctx, width, height] = fitCanvas(turfCanvas);
  const random = seededRandom(3);
  for (let i = 0; i < width / 2.6; i++) {
    const a = random() * width;
    const l = 5 + random() * random() * 24;
    const b = (random() - 0.5) * 12;
    ctx.strokeStyle = ['#5d7a3a', '#7f9a48', '#3f5f34', '#a3a653'][Math.floor(random() * 4)];
    ctx.lineWidth = 1 + random() * 1.3;
    ctx.beginPath();
    ctx.moveTo(a, height);
    ctx.quadraticCurveTo(a + b * 0.2, height - l * 0.6, a + b, height - l);
    ctx.stroke();
  }
  for (let i = 0; i < width / 46; i++) {
    const a = random() * width;
    const r = 2 + random() * 5;
    ctx.fillStyle = ['#8d7560', '#a89078', '#6f5a48'][i % 3];
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(a, height - r * 0.3, r * 1.4, r, 0, 3.14, 6.29);
    ctx.fill();
    ctx.stroke();
  }
}

drawTurf();
