//the loose bit of yarn at the end of the scarf, pull it and the end comes undone
const PLAIN_ROWS = 20;
//the row where the last project ends, a swatch gets sewn on right here
const seamRow = charts.length * (BAND_ROWS + 2);
const pullButton = $('#pull');
const maker = $('#maker');
let rowsGone = 0;
let puttingBack = false;
let unravelling = false;
let hand = null;
let sewing = false;
let sewProgress = 1;
//the pattern thats sewn on, empty until someone makes one
let sewn = null;

//a sewn on swatch is bigger than the plain striped end, each square is 2 by 2 stitches
const tailRows = () => (sewn ? CHART_ROWS * 2 + 4 : PLAIN_ROWS);

//the box gets shorter as the scarf does so there is no big empty gap left behind
function setScarfHeight() {
  const { stitchW, stitchH, rows } = scarf;
  const room = pullButton.offsetHeight + 16;
  const gone = rowsGone / tailRows();
  scarfBox.style.height =
    (rows - rowsGone) * stitchH + stitchW * 13 + room * (1 - gone) + 'px';
  bands[6].style.minHeight = (tailRows() - rowsGone) * stitchH + 'px';
}

//a long wobbly piece of yarn that goes through all the points
function strokeYarn(ctx, points, width, colour) {
  if (points.length < 2) {
    return;
  }
  const line = new Path2D();
  line.moveTo(...points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nextX, nextY] = points[i + 1];
    line.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  }
  line.lineTo(...points.at(-1));
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = shadeColour(colour, 0.6);
  ctx.lineWidth = width * 1.25;
  ctx.stroke(line);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke(line);
  //the little light dashes make it look twisted
  ctx.setLineDash([width * 0.35, width * 0.75]);
  ctx.lineCap = 'butt';
  ctx.strokeStyle = shadeColour(colour, 1.3);
  ctx.lineWidth = width * 0.5;
  ctx.stroke(line);
  ctx.restore();
}

function drawLooseYarn(ctx, rows, scrolled, now) {
  const { stitchW, stitchH } = scarf;
  const row = Math.max(0, Math.ceil(rows) - 1);
  const along = unravelling ? (rows - row) * COLS : COLS;
  const col = row % 2 ? COLS - along : along;
  const from = [(col + 0.6) * stitchW, (row + 0.6) * stitchH - scrolled];
  //hangs above the button until someone grabs it
  const bottom = pullButton.offsetTop - 8 - scrolled;
  const to = hand
    ? [hand[0], hand[1] - scrolled]
    : [stitchW * 3 + (unravelling ? Math.sin(now / 160) * stitchW * 3 : 0), bottom];
  const loose = unravelling ? 1.6 : 0.8;
  const points = Array.from({ length: 16 }, (_, i) => {
    const u = i / 15;
    const wave = reducedMotion ? 0 : now / (unravelling ? 90 : 900);
    return [
      from[0] + (to[0] - from[0]) * u + Math.sin(u * 9 + wave) * stitchW * loose * Math.sin(u * 3.14),
      from[1] + (to[1] - from[1]) * u,
    ];
  });
  strokeYarn(ctx, points, Math.max(2.5, stitchW * 0.42), stitchColour(row, 0));
}

//the fringe disappears while its coming undone and shows up again at the new end
const fringeAmount = () => {
  const gone = rowsGone / tailRows();
  return clamp(Math.max(1 - gone * 8, (gone - 0.88) * 8.4));
};

async function pullYarn() {
  if (unravelling || puttingBack || sewing || rowsGone) {
    return;
  }
  unravelling = true;
  await tween(reducedMotion ? 1 : sewn ? 3800 : 2600, (progress) => {
    rowsGone = tailRows() * progress;
    setScarfHeight();
  });
  unravelling = false;
  hand = null;
  if (sewn) {
    //your pattern stays on the chart so you can change it
    forgetSwatch();
    rowsGone = PLAIN_ROWS;
    scarf.rows = totalRows();
    stitchesDone = 0;
  }
  pullButton.hidden = true;
  maker.hidden = false;
  fitMaker();
  maker.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'instant' : 'smooth' });
  chartCanvas.focus({ preventScroll: true });
}

async function putScarfBack() {
  if (puttingBack || !rowsGone) {
    return;
  }
  puttingBack = true;
  maker.hidden = true;
  pullButton.hidden = false;
  scarfBox.scrollIntoView({ block: 'end', behavior: 'instant' });
  await tween(reducedMotion ? 1 : 1800, (progress) => {
    rowsGone = PLAIN_ROWS * (1 - progress);
    setScarfHeight();
  });
  puttingBack = false;
  pullButton.focus({ preventScroll: true });
}

const handAt = (e) => {
  const box = scarfBox.getBoundingClientRect();
  hand = [e.clientX - box.left, e.clientY - box.top];
};

//you can hold it and drag it around or just click it, both work
pullButton.addEventListener('pointerdown', (e) => {
  pullButton.setPointerCapture(e.pointerId);
  handAt(e);
  pullYarn();
});
pullButton.addEventListener('pointermove', (e) => hand && handAt(e));
['pointerup', 'pointercancel'].forEach((type) =>
  pullButton.addEventListener(type, () => (hand = null)),
);
//this is for the keyboard, the mouse already started it above
pullButton.addEventListener('click', pullYarn);
$('#putback').addEventListener('click', putScarfBack);
