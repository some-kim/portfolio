//the picture on each part of the scarf, one square in the grid is one stitch
const COLS = 40;
const BAND_ROWS = 40;

//four colours per project, the grid uses 0 to 3 to pick one
const PALETTES = {
  sidequest: ['#24507a', '#f3e3bf', '#efb23a', '#d9573f'],
  promptforward: ['#e9b949', '#5a2f63', '#fbf3df', '#c2456b'],
  versetal: ['#b8433f', '#f6e7c8', '#efb23a', '#7a2243'],
  loadbalancer: ['#33624a', '#f1dfb4', '#e8ab34', '#d9573f'],
  photosynthesizer: ['#e6a3ac', '#7a2243', '#f7edd6', '#3d6b4e'],
  seedlink: ['#86aeb8', '#2f5a48', '#f5ecd8', '#8a5638'],
};

//dot, block, oval and stamp are just easy ways to colour in the grid
function drawChart(id) {
  const grid = Array.from({ length: BAND_ROWS }, () => Array(COLS).fill(0));
  const dot = (x, y, c) => {
    x = Math.round(x);
    y = Math.round(y);
    if (grid[y] && x >= 0 && x < COLS) {
      grid[y][x] = c;
    }
  };
  const block = (x, y, w, h, c) => {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        dot(x + i, y + j, c);
      }
    }
  };
  const oval = (cx, cy, rx, ry, c) => {
    for (let j = -ry; j <= ry; j++) {
      for (let i = -rx; i <= rx; i++) {
        if ((i / (rx + 0.3)) ** 2 + (j / (ry + 0.3)) ** 2 <= 1) {
          dot(cx + i, cy + j, c);
        }
      }
    }
  };
  const stamp = (x, y, rows, m) =>
    rows.forEach((r, j) =>
      [...r].forEach((ch, i) => {
        if (m[ch] !== undefined) {
          dot(x + i, y + j, m[ch]);
        }
      }),
    );
  const n = Object.keys(PALETTES).indexOf(id);
  for (const y0 of [1, BAND_ROWS - 6]) {
    for (let i = 0; i < COLS; i++) {
      if (n % 3 === 0) {
        const k = i % 8;
        dot(i, y0 + (k < 4 ? k : 8 - k), 1);
        if (k === 0) {
          dot(i, y0 + 4, 2);
        }
      } else if (n % 3 === 1) {
        const k = i % 6;
        if (k === 2) {
          block(i - 1, y0 + 2, 3, 1, 1);
          dot(i, y0 + 1, 1);
          dot(i, y0 + 3, 1);
        }
        if (k === 5) {
          dot(i, y0 + 2, 3);
        }
      } else {
        if (i % 4 < 2) {
          dot(i, y0 + 1, 1);
          dot(i, y0 + 2, 1);
        } else {
          dot(i, y0 + 3, 2);
          dot(i, y0 + 4, 2);
        }
      }
    }
  }
  if (id === 'sidequest') {
    block(5, 24, 9, 8, 2);
    block(15, 17, 10, 15, 3);
    block(26, 21, 9, 11, 1);
    stamp(18, 20, ['.1.', '11.', '.1.', '.1.', '111'], { 1: 1 });
    stamp(8, 26, ['111', '..1', '111', '1..', '111'], { 1: 0 });
    stamp(29, 23, ['111', '..1', '.11', '..1', '111'], { 1: 0 });
    oval(9, 20, 2, 2, 2);
    oval(20, 13, 2, 2, 3);
    oval(30, 17, 2, 2, 1);
    stamp(17, 8, ['1.1.1.1', '1111111'], { 1: 2 });
  }
  if (id === 'promptforward') {
    const f = (x, d) => {
      stamp(
        x,
        9,
        d
          ? [
              '..111111..',
              '.11111111.',
              '1111111111',
              '1122112211',
              '1122112211',
              '1111111111',
              '1131111311',
              '.11333311.',
              '..111111..',
            ]
          : [
              '..111111..',
              '.11111111.',
              '1111111111',
              '1122112211',
              '1122112211',
              '1111111111',
              '1111331111',
              '.11311311.',
              '..111111..',
            ],
        { 1: d ? 1 : 3, 2: 2, 3: d ? 3 : 1 },
      );
      block(x + 3, 18, 4, 2, d ? 1 : 3);
      block(x + 1, 20, 8, 9, d ? 1 : 3);
      block(x + (d ? 9 : -3), 22, 3, 2, d ? 1 : 3);
    };
    f(5, 1);
    f(25, 0);
    stamp(
      17,
      12,
      ['..2222', '.2222.', '2222..', '222222', '..2222', '.2222.', '.222..', '.22...', '.2....'],
      { 2: 2 },
    );
  }
  if (id === 'versetal') {
    const bub = (x, y, w, h, c, d) => {
      block(x + 1, y, w - 2, h, c);
      block(x, y + 1, w, h - 2, c);
      for (let k = 0; k < 4; k++) {
        block(d ? x + w - 6 + k : x + 3, y + h + k, d ? 4 - k : 4 - k, 1, c);
      }
    };
    bub(4, 8, 18, 10, 1, 0);
    stamp(10, 9, ['.333.', '3...3', '...3.', '..3..', '.....', '..3..'], { 3: 3 });
    bub(14, 21, 22, 9, 2, 1);
    for (const [k, w] of [
      [23, 16],
      [25, 12],
      [27, 14],
    ]) {
      block(17, k, w, 1, 1);
    }
  }
  if (id === 'loadbalancer') {
    const box = (x, y, c) => {
      block(x, y, 9, 7, c);
      for (const k of [1, 3, 5]) {
        block(x + 1, y + k, 4, 1, 0);
        dot(x + 7, y + k, 3);
      }
    };
    box(15, 8, 1);
    block(19, 15, 1, 4, 2);
    block(7, 18, 25, 1, 2);
    for (const x of [7, 19, 31]) {
      block(x, 18, 1, 5, 2);
      block(x - 1, 21, 3, 1, 2);
      dot(x - 2, 20, 2);
      dot(x + 2, 20, 2);
    }
    box(3, 25, 1);
    box(15, 25, 1);
    box(27, 25, 1);
  }
  if (id === 'photosynthesizer') {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047;
      oval(15 + Math.cos(a) * 6, 16 + Math.sin(a) * 6, 3, 3, i % 2 ? 1 : 1);
    }
    oval(15, 16, 2, 2, 2);
    block(15, 25, 1, 8, 3);
    stamp(10, 26, ['11...', '.111.', '..111'], { 1: 3 });
    stamp(16, 27, ['..11', '111.'], { 1: 3 });
    stamp(
      27,
      11,
      ['.111111', '.111111', '.1....1', '.1....1', '.1....1', '.1....1', '11...11', '11...11'],
      { 1: 2 },
    );
    stamp(28, 24, ['.11', '.1.', '.1.', '.1.', '11.', '11.'], { 1: 2 });
  }
  if (id === 'seedlink') {
    for (const [x, y] of [[28, 8]]) {
      for (let k = 0; k < 3; k++) {
        for (let j = 0; j < 5; j++) {
          block(x - j - (k > 0), y + k * 4 + j, 1 + 2 * (j + (k > 0)), 1, 1);
        }
      }
      block(x - 1, y + 13, 2, 32 - y - 13, 3);
    }
    for (const [x, h, n] of [
      [5, 4, 1],
      [12, 8, 2],
      [19, 13, 3],
    ]) {
      block(x, 32 - h, 1, h, 1);
      for (let k = 0; k < n; k++) {
        for (const d of [-1, 1]) {
          for (let i = 1; i <= 3; i++) {
            block(x + d * i, 32 - h + k * 4 + 1 - i + (i > 2 ? 1 : 0), 1, 2, 1);
          }
        }
      }
    }
    block(2, 32, 36, 2, 3);
  }
  return grid;
}

const charts = projectIds.map((id) => ({ colours: PALETTES[id], grid: drawChart(id) }));
