//the other side of the board with the game of life and hobbies
const back = $('#back');
const flip = $('.flip');
let turning = false;
let backDrawn = false;

//turn the power off, spin the board, show the other side
async function flipBoard() {
  if (turning) {
    return;
  }
  turning = true;
  const goingBack = powerOn;
  if (goingBack) {
    powerOn = false;
  }
  if (goingBack && !reducedMotion) {
    await tween(420, () => {});
  }
  document.body.classList.toggle('dark', goingBack);
  const from = goingBack ? board : back;
  const to = goingBack ? back : board;
  const top = flip.getBoundingClientRect().top;
  const pivotY = clamp(innerHeight / 2 - top, 0, 1e6);
  const swap = () => {
    from.style.visibility = 'hidden';
    from.inert = true;
    to.style.visibility = 'visible';
    to.inert = false;
    if (goingBack) {
      flip.style.height = back.offsetHeight + 'px';
      flip.style.overflow = 'clip';
      flip.style.overflowClipMargin = '20px';
    } else {
      flip.style.height = flip.style.overflow = '';
    }
    scrollTo({ top: 0, behavior: 'instant' });
    //only draw the back the first time someone opens it, it takes a moment
    if (goingBack && !backDrawn) {
      backDrawn = true;
      const backBox = back.getBoundingClientRect();
      autoroute(
        $('#copper2'),
        [
          boxOf($('#matrix'), backBox, 20),
          ...textBoxes(backBox, '.btop h2,.silk p,.hob', back),
          boxOf($('.btns'), backBox, 12),
          boxOf($('#back .power'), backBox, 14),
        ],
        23,
        BACK_LOOK,
      );
    }
  };
  if (reducedMotion) {
    swap();
  } else {
    from.style.transformOrigin = `50% ${pivotY}px`;
    await tween(
      380,
      (progress) =>
        (from.style.transform = `rotateY(${(goingBack ? 1 : -1) * 90 * progress * progress}deg) scale(${1 - 0.12 * progress})`),
    );
    swap();
    from.style.transform = '';
    to.style.transformOrigin = `50% ${innerHeight * 0.45}px`;
    await tween(620, (progress) => {
      const swing = 1 - Math.pow(1 - progress, 3) * Math.cos(progress * 5.2);
      to.style.transform = `rotateY(${(goingBack ? -1 : 1) * 90 * (1 - swing)}deg) scale(${0.88 + 0.12 * Math.min(1, swing)})`;
    });
    to.style.transform = '';
  }
  if (!goingBack) {
    powerOn = true;
    startTime = undefined;
  }
  (goingBack ? $('#back h2') : $('#front .power')).focus({ preventScroll: true });
  turning = false;
}

$$('[data-flip]').forEach((b) => (b.onclick = flipBoard));
const matrix = $('#matrix');
const LIFE_COLS = 48;
const LIFE_ROWS = 24;
let cells = new Uint8Array(LIFE_COLS * LIFE_ROWS);
let glow = new Float32Array(LIFE_COLS * LIFE_ROWS);
let lastLifeStep = 0;
let matrixView;
let drawing = false;
let pausedUntil = 0;

//the edges wrap around so gliders come back on the other side
const cellIndex = (a, b) =>
  ((b + LIFE_ROWS) % LIFE_ROWS) * LIFE_COLS + ((a + LIFE_COLS) % LIFE_COLS);
const seedLife = () => {
  const R = seededRandom(Date.now() & 0xffff);
  cells = cells.map(() => (R() < 0.24 ? 1 : 0));
};

seedLife();

//glow makes the lights fade out slowly like real leds
function updateLife(now) {
  if (powerOn && !turning) {
    return;
  }
  if (!matrix.offsetWidth) {
    return;
  }
  if (!matrixView || matrixView.width !== matrix.offsetWidth) {
    const density = Math.min(devicePixelRatio || 1, 2);
    const width = matrix.offsetWidth;
    const height = matrix.offsetHeight;
    matrix.width = width * density;
    matrix.height = height * density;
    const ctx = matrix.getContext('2d');
    ctx.scale(density, density);
    matrixView = { ctx, width, height };
  }
  if (!reducedMotion && !drawing && now > pausedUntil && now - lastLifeStep > 130) {
    lastLifeStep = now;
    const next = new Uint8Array(LIFE_COLS * LIFE_ROWS);
    for (let row = 0; row < LIFE_ROWS; row++) {
      for (let col = 0; col < LIFE_COLS; col++) {
        let neighbours = 0;
        for (let j = -1; j < 2; j++) {
          for (let i = -1; i < 2; i++) {
            if (i || j) {
              neighbours += cells[cellIndex(col + i, row + j)];
            }
          }
        }
        const c = cells[cellIndex(col, row)];
        next[cellIndex(col, row)] = neighbours === 3 || (c && neighbours === 2) ? 1 : 0;
      }
    }
    cells = next;
  }
  const { ctx, width, height } = matrixView;
  const cellW = width / LIFE_COLS;
  const cellH = height / LIFE_ROWS;
  ctx.clearRect(0, 0, width, height);
  for (let row = 0; row < LIFE_ROWS; row++) {
    for (let col = 0; col < LIFE_COLS; col++) {
      const i = cellIndex(col, row);
      glow[i] += (cells[i] - glow[i]) * (cells[i] ? 0.5 : 0.13);
      const brightness = glow[i];
      const cx = (col + 0.5) * cellW;
      const cy = (row + 0.5) * cellH;
      if (brightness > 0.15) {
        ctx.fillStyle = `rgba(255,70,60,${brightness * 0.26})`;
        ctx.beginPath();
        ctx.arc(cx, cy, cellW * 0.72, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = `rgb(${50 + 205 * brightness},${26 + 90 * brightness},${30 + 62 * brightness})`;
      ctx.beginPath();
      ctx.arc(cx, cy, cellW * 0.34, 0, 7);
      ctx.fill();
    }
  }
}

//draw on the lights with your mouse or finger, it pauses while you draw
const paintCells = (e) => {
  const box = matrix.getBoundingClientRect();
  const col = Math.floor(((e.clientX - box.left) / box.width) * LIFE_COLS);
  const row = Math.floor(((e.clientY - box.top) / box.height) * LIFE_ROWS);
  for (const [i, j] of [
    [0, 0],
    [1, 0],
    [0, 1],
  ]) {
    cells[cellIndex(col + i, row + j)] = 1;
  }
};

matrix.onpointerdown = (e) => {
  drawing = true;
  matrix.setPointerCapture(e.pointerId);
  paintCells(e);
};

matrix.onpointermove = (e) => drawing && paintCells(e);
matrix.onpointerup = matrix.onpointercancel = () => {
  drawing = false;
  pausedUntil = performance.now() + 350;
};

$('#clear').onclick = () => cells.fill(0);

//clear a little space first or the glider crashes right away
$('#glider').onclick = () => {
  const a = Math.floor(Math.random() * LIFE_COLS);
  const b = Math.floor(Math.random() * LIFE_ROWS);
  for (let j = -1; j < 4; j++) {
    for (let i = -1; i < 4; i++) {
      cells[cellIndex(a + i, b + j)] = 0;
    }
  }
  for (const [i, j] of [
    [1, 0],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ]) {
    cells[cellIndex(a + i, b + j)] = 1;
  }
};
