//the long scarf that knits itself as you scroll
const scarfBox = $('.scarf');
const scarfCanvas = $('#scarf');
const bands = $$('.band');
let scarf;
const totalRows = () => charts.length * (BAND_ROWS + 2) + tailRows();

function buildScarf() {
  const width = scarfBox.clientWidth;
  const stitchW = width / (COLS + 1);
  const stitchH = stitchW * 0.8;
  bands.forEach(
    (band, i) => (band.style.height = i < 6 ? (BAND_ROWS + 2) * stitchH + 'px' : 'auto'),
  );
  scarf = { width, stitchW, stitchH, rows: totalRows(), fit: null, pad: stitchW * 11 };
  setScarfHeight();
  sizeCanvas();
}

//this fixes the fringe getting cut off, the canvas has extra room called pad at the top
function sizeCanvas() {
  scarfCanvas.style.height = innerHeight + 200 + scarf.pad + 'px';
  scarfCanvas.style.top = -scarf.pad + 'px';
  scarf.fit = fitCanvas(scarfCanvas);
}

function stitchColour(row, col) {
  const band = Math.floor(row / (BAND_ROWS + 2));
  const bandRow = row % (BAND_ROWS + 2);
  if (band >= 6 && sewn) {
    return sewnColour(row - 6 * (BAND_ROWS + 2), col);
  }
  if (band >= 6) {
    const tailRow = row - 6 * (BAND_ROWS + 2);
    return tailRow % 6 < 3 ? '#7a2243' : '#f3e3bf';
  }
  if (bandRow >= BAND_ROWS) {
    return bandRow === BAND_ROWS ? '#3b1730' : '#f3e3bf';
  }
  return charts[band].colours[charts[band].grid[bandRow][col]];
}

let rowsDone = 0;
let rowsWanted = 0;
let hovering = false;
let mouseX = -1;
let mouseY = -1;
let mouseSpeed = 0;
let rippleAmount = 0;

//only draws the rows you can see, the canvas slides down with you
function drawScarf(now) {
  const top = scarfBox.getBoundingClientRect().top;
  const scrolled = Math.max(0, -top - 100);
  scarfCanvas.style.transform = `translateY(${scrolled}px)`;
  const [ctx, width, height] = scarf.fit;
  const { stitchW, stitchH } = scarf;
  //rowsGone is how much of the end got pulled out
  const rows = scarf.rows - rowsGone;
  ctx.clearRect(0, -scarf.pad, width + 40, height + scarf.pad);
  ctx.save();
  ctx.translate(0, scarf.pad);
  const done = Math.floor(rowsDone);
  //the swatch slides up to the scarf before it gets sewn on
  const slide = swatchSlide();
  const firstRow = Math.max(0, Math.floor(scrolled / stitchH) - 1);
  const lastRow = Math.min(Math.ceil(rows), Math.ceil((scrolled + height) / stitchH));
  for (let row = firstRow; row < lastRow && row <= done; row++) {
    const part = row === done ? Math.floor((rowsDone - done) * COLS) : COLS;
    for (let i = 0; i < part; i++) {
      const col = row % 2 ? COLS - 1 - i : i;
      let px =
        (col + 0.35 + (row % 2 ? 0.25 : -0.1)) * stitchW +
        Math.sin(row * 0.21) * stitchW * 0.16 +
        Math.sin(row * 0.057 + 1) * stitchW * 0.35;
      let py = row * stitchH - scrolled + (row >= seamRow ? slide : 0);
      if (rippleAmount > 0.01) {
        const gapX = px - mouseX;
        const gapY = py + scrolled - mouseY;
        const distance = Math.hypot(gapX, gapY);
        const reach = width * 0.34;
        if (distance < reach) {
          const pull = (1 - distance / reach) ** 2 * rippleAmount;
          px +=
            pull * Math.sin((distance / stitchW) * 0.75 - now / 95) * stitchW * 0.55 +
            pull * mouseSpeed * 0.6;
          py += pull * Math.cos((distance / stitchW) * 0.75 - now / 95) * stitchW * 0.65;
        }
      }
      placeStitch(ctx, px, py, stitchW, stitchH, stitchColour(row, col), stitchVariant(row, col));
    }
  }
  //still growing so show the yarn its made from, when its done show the fringe
  if (rowsDone < rows - 0.01 || puttingBack) {
    const row = done;
    const pull = (rowsDone - done) * COLS;
    const col = row % 2 ? COLS - 1 - pull : pull;
    const a = (col + 0.6) * stitchW;
    const b = row * stitchH - scrolled + stitchH * 0.3;
    ctx.save();
    ctx.strokeStyle = stitchColour(row, clamp(Math.round(col), 0, COLS - 1));
    ctx.lineWidth = stitchW * 0.42;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.bezierCurveTo(
      a + stitchW * 5,
      b + stitchW * 9,
      a - stitchW * 9,
      b + stitchW * 8,
      width * 0.55,
      b + stitchW * 16,
    );
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.globalAlpha = fringeAmount();
    drawFringe(ctx, rows * stitchH - scrolled + stitchH * 0.5 + slide, 1, now);
    ctx.globalAlpha = 1;
    if (rowsGone < tailRows() && !sewing) {
      drawLooseYarn(ctx, rows, scrolled, now);
    }
  }
  if (sewn && rowsDone > seamRow + 2) {
    drawSeam(ctx, seamRow * stitchH - scrolled);
  }
  if (scrolled < stitchW * 16) {
    drawFringe(ctx, -scrolled + stitchH * 0.1, -1, now);
  }
  ctx.restore();
}

//every strand gets its own length and bend
//this fixes the ends of the scarf looking fake and too even
const FRINGE_YARN = (() => {
  const random = seededRandom(77);
  const knots = [];
  for (let end = 0; end < 2; end++) {
    for (let i = 0; i < 27; i++) {
      knots.push({
        e: end,
        u: (i + 0.5 + (random() - 0.5) * 0.35) / 27,
        s: Array.from({ length: 8 }, () => ({
          a: random() - 0.5,
          l: 0.72 + random() * 0.42,
          b: random() - 0.5,
          c: random() - 0.5,
          k: random(),
        })),
      });
    }
  }
  return knots;
})();

function drawFringe(ctx, y, direction, now) {
  const { width, stitchW } = scarf;
  const length = stitchW * 9.5;
  const edgeWidth = width * 0.965;
  const colours =
    direction > 0 ? ['#7a2243', '#8c2f52', '#6a1b39'] : ['#24507a', '#2f618f', '#1c4166'];
  ctx.lineCap = 'round';
  for (const knot of FRINGE_YARN) {
    if ((knot.e ? 1 : -1) !== direction) {
      continue;
    }
    const knotX = stitchW * 0.5 + knot.u * edgeWidth;
    const sway = reducedMotion
      ? 0
      : Math.sin(now / 1500 + knot.u * 5) * stitchW * 0.22 + mouseSpeed * rippleAmount * 0.3;
    knot.s.forEach((strand, i) => {
      const from = [knotX + strand.a * stitchW * 0.3, y + direction * stitchW * 0.95];
      const tip = [
        knotX + strand.a * stitchW * 1.9 + strand.c * stitchW * 0.8 + sway,
        y + direction * length * strand.l,
      ];
      const bend1 = [from[0] + strand.b * stitchW * 1.5, from[1] + direction * length * 0.28];
      const bend2 = [
        tip[0] - strand.b * stitchW * 1.7 + strand.c * stitchW,
        y + direction * length * strand.l * 0.7,
      ];
      const c = colours[i % 3];
      for (const [o, lw, q] of [
        [0.09, 0.27, shadeColour(c, 0.6)],
        [0, 0.22, c],
        [-0.045, 0.07, shadeColour(c, 1.45)],
      ]) {
        ctx.strokeStyle = q;
        ctx.lineWidth = stitchW * lw;
        ctx.beginPath();
        ctx.moveTo(from[0] + o * stitchW, from[1]);
        ctx.bezierCurveTo(
          bend1[0] + o * stitchW,
          bend1[1],
          bend2[0] + o * stitchW,
          bend2[1],
          tip[0] + o * stitchW,
          tip[1],
        );
        ctx.stroke();
      }
      ctx.strokeStyle = c;
      ctx.lineWidth = stitchW * 0.05;
      ctx.beginPath();
      for (let f = 0; f < 4; f++) {
        ctx.moveTo(tip[0], tip[1] - direction * stitchW * 0.15);
        ctx.lineTo(
          tip[0] + (f - 1.5) * stitchW * 0.13 + strand.b * stitchW * 0.1,
          tip[1] + direction * stitchW * (0.22 + 0.1 * (f % 2)),
        );
      }
      ctx.stroke();
    });
    drawYarn(
      ctx,
      knotX - stitchW * 0.26,
      y - direction * stitchW * 0.45,
      knotX - stitchW * 0.2,
      y + direction * stitchW * 0.75,
      stitchW * 0.3,
      colours[0],
    );
    drawYarn(
      ctx,
      knotX + stitchW * 0.26,
      y - direction * stitchW * 0.45,
      knotX + stitchW * 0.2,
      y + direction * stitchW * 0.75,
      stitchW * 0.3,
      colours[1],
    );
    drawYarn(
      ctx,
      knotX - stitchW * 0.36,
      y + direction * stitchW * 0.62,
      knotX + stitchW * 0.36,
      y + direction * stitchW * 0.5,
      stitchW * 0.36,
      colours[0],
    );
  }
}

function drawHook(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.82);
  ctx.scale(size, size);
  ctx.fillStyle = '#c9ced6';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-12, -9, 2, -8);
  ctx.lineTo(150, -8);
  ctx.lineTo(150, 8);
  ctx.lineTo(20, 8);
  ctx.lineTo(8, 0);
  ctx.lineTo(1, -1);
  ctx.lineTo(2, 8);
  ctx.quadraticCurveTo(-11, 9, -16, 0);
  ctx.fill();
  ctx.fillStyle = '#8f98a5';
  ctx.fillRect(22, 3, 128, 5);
  ctx.fillStyle = '#e8eaee';
  ctx.beginPath();
  ctx.roundRect(62, -11, 52, 22, 8);
  ctx.fill();
  ctx.restore();
}

//which project your mouse is on
const bandAt = (event) => {
  const y = event.clientY - scarfBox.getBoundingClientRect().top;
  return Math.floor(y / scarf.stitchH / (BAND_ROWS + 2));
};

//remembers where the mouse is on the screen, null when its gone
let mouse = null;
addEventListener('pointermove', (e) => {
  mouse = [e.clientX, e.clientY];
  if (hovering) {
    mouseSpeed = clamp(mouseSpeed + e.movementX * 0.25, -14, 14);
  }
});
//no relatedTarget means it left the window or you lifted your finger
addEventListener('pointerout', (e) => {
  if (!e.relatedTarget) {
    mouse = null;
  }
});

//the scarf ripples where your mouse is, only if its really on the stitches
//this runs every frame, this fixes the ripple getting left behind when you scroll
function findMouse(box) {
  const x = mouse ? mouse[0] - box.left : -1;
  const y = mouse ? mouse[1] - box.top : -1;
  hovering = x >= 0 && x <= box.width && y >= 0 && y <= rowsDone * scarf.stitchH;
  //keeps the last spot when you leave so it calms down there
  if (hovering) {
    mouseX = x;
    mouseY = y;
  }
}

scarfBox.addEventListener('click', (e) => {
  const b = $$('[data-open]')[bandAt(e)];
  if (b) {
    openProject(b.dataset.open, b);
  }
});
