//the blank swatch you get after pulling the yarn, draw a pattern and the hook makes it
const CHART_COLS = 20;
const CHART_ROWS = 16;
const BLANK = '#f3e3bf';
const YARNS = [
  ['Pink', '#a3325f'],
  ['Gold', '#e9a92f'],
  ['Blue', '#2f618f'],
  ['Green', '#5d7a3a'],
  ['Plum', '#3b1730'],
  ['Cream', BLANK],
];
const chartCanvas = $('#chart');
const pattern = Array.from({ length: CHART_ROWS }, () => Array(CHART_COLS).fill(BLANK));
let chartFit = null;
let yarnColour = YARNS[0][1];
let stitchesDone = 0;
let crocheting = false;
let lastCell = null;
//where the arrow keys are, only shows if you use them
let keyCell = null;

function fitMaker() {
  if (!maker.hidden) {
    chartFit = fitCanvas(chartCanvas);
    drawSwatch();
  }
}

function drawSwatch() {
  if (!chartFit) {
    return;
  }
  const [ctx, width, height] = chartFit;
  const size = width / CHART_COLS;
  const tall = size * 0.8;
  ctx.clearRect(0, 0, width, height);
  pattern.forEach((cells, row) =>
    cells.forEach((colour, col) => {
      ctx.fillStyle = colour === BLANK ? '#fbf4e3' : colour;
      ctx.fillRect(col * size, row * tall, size, tall);
    }),
  );
  ctx.strokeStyle = '#c9b48f';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let col = 0; col <= CHART_COLS; col++) {
    const x = clamp(col * size, 0.5, width - 0.5);
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CHART_ROWS * tall);
  }
  for (let row = 0; row <= CHART_ROWS; row++) {
    ctx.moveTo(0, Math.max(0.5, row * tall));
    ctx.lineTo(width, Math.max(0.5, row * tall));
  }
  ctx.stroke();
  //goes back and forth like real crochet
  const spot = (n) => {
    const row = Math.floor(n / CHART_COLS);
    const along = n % CHART_COLS;
    return [row, row % 2 ? CHART_COLS - 1 - along : along];
  };
  for (let n = 0; n < stitchesDone; n++) {
    const [row, col] = spot(n);
    placeStitch(ctx, col * size, row * tall, size, tall, pattern[row][col], stitchVariant(row, col));
  }
  if (crocheting && stitchesDone < CHART_COLS * CHART_ROWS) {
    const [row, col] = spot(stitchesDone);
    drawHook(ctx, (col + 0.5) * size, (row + 0.5) * tall, size / 20);
  }
  if (keyCell) {
    ctx.strokeStyle = '#3b1730';
    ctx.lineWidth = 3;
    ctx.strokeRect(keyCell[0] * size, keyCell[1] * tall, size, tall);
  }
}

function colourCell(col, row) {
  if (pattern[row]?.[col]) {
    pattern[row][col] = yarnColour;
  }
}

//fills in the squares between too, this fixes gaps when you draw fast
function drawOnChart(e) {
  const box = chartCanvas.getBoundingClientRect();
  const size = box.width / CHART_COLS;
  const cell = [
    Math.floor((e.clientX - box.left) / size),
    Math.floor((e.clientY - box.top) / (size * 0.8)),
  ];
  const from = lastCell || cell;
  const steps = Math.max(1, Math.abs(cell[0] - from[0]), Math.abs(cell[1] - from[1]));
  for (let i = 0; i <= steps; i++) {
    colourCell(
      Math.round(from[0] + ((cell[0] - from[0]) * i) / steps),
      Math.round(from[1] + ((cell[1] - from[1]) * i) / steps),
    );
  }
  lastCell = cell;
  keyCell = null;
  drawSwatch();
}

chartCanvas.addEventListener('pointerdown', (e) => {
  chartCanvas.setPointerCapture(e.pointerId);
  lastCell = null;
  drawOnChart(e);
});
chartCanvas.addEventListener('pointermove', (e) => lastCell && drawOnChart(e));
['pointerup', 'pointercancel'].forEach((type) =>
  chartCanvas.addEventListener(type, () => (lastCell = null)),
);

//arrow keys move around and space colours a square
chartCanvas.addEventListener('keydown', (e) => {
  const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!move && e.key !== ' ' && e.key !== 'Enter') {
    return;
  }
  e.preventDefault();
  keyCell ??= [Math.floor(CHART_COLS / 2), Math.floor(CHART_ROWS / 2)];
  if (move) {
    keyCell = [
      clamp(keyCell[0] + move[0], 0, CHART_COLS - 1),
      clamp(keyCell[1] + move[1], 0, CHART_ROWS - 1),
    ];
  } else {
    colourCell(...keyCell);
  }
  drawSwatch();
});
chartCanvas.addEventListener('blur', () => {
  keyCell = null;
  drawSwatch();
});

async function crochetIt() {
  if (crocheting) {
    return;
  }
  crocheting = true;
  await tween(reducedMotion ? 1 : 6000, (progress) => {
    stitchesDone = Math.floor(progress * CHART_COLS * CHART_ROWS);
    drawSwatch();
  });
  crocheting = false;
  drawSwatch();
  //a second to look at it before it goes on the scarf
  setTimeout(() => {
    if (!maker.hidden && !crocheting && stitchesDone) {
      sewSwatch();
    }
  }, 1100);
}

$('#crochetit').addEventListener('click', crochetIt);
$('#clearchart').addEventListener('click', () => {
  if (!crocheting) {
    pattern.forEach((cells) => cells.fill(BLANK));
    stitchesDone = 0;
    drawSwatch();
  }
});

//the colours are little balls of yarn
YARNS.forEach(([name, colour]) => {
  const button = document.createElement('button');
  const canvas = document.createElement('canvas');
  button.setAttribute('aria-label', name + ' yarn');
  button.setAttribute('aria-pressed', colour === yarnColour);
  canvas.width = canvas.height = 88;
  drawBall(canvas.getContext('2d'), 44, 44, 38, colour, 0.4);
  button.append(canvas);
  button.addEventListener('click', () => {
    yarnColour = colour;
    $$('#yarns button').forEach((b) => b.setAttribute('aria-pressed', b === button));
  });
  $('#yarns').append(button);
});
