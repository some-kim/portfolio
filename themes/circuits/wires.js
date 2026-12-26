//the board itself: the name, the copper lines and the wires going into each chip
const WIPE = 620;
const SVG_NS = 'http://www.w3.org/2000/svg';
const addSvg = (parent, tag, attributes) => {
  const element = document.createElementNS(SVG_NS, tag);
  for (const name in attributes) {
    element.setAttribute(name, attributes[name]);
  }
  parent.append(element);
  return element;
};

const COPPER = '#d79f08';
const DEEP = '#c28c00';
const TIN = '#dfe4e6';
const INK = '#1c1a12';
const LIVE = '#d8361f';
const HOT = '#fff3d6';

//the name drawn as straight lines with cut corners like real circuit lines
//each one is the points then how wide the letter is
const LETTERS = {
  K: ['0,0 0,100|52,0 8,46 8,54 52,100', 52],
  I: ['12,0 12,100', 22],
  M: ['0,100 0,0 32,32 64,0 64,100', 64],
  O: ['12,0 42,0 54,12 54,88 42,100 12,100 0,88 0,12 12,0', 54],
  //one line all the way through, this fixes the joints of the n sitting on top of each other
  N: ['0,100 0,0 56,100 56,0', 56],
  E: ['50,0 12,0 0,12 0,88 12,100 50,100|0,49 40,49', 50],
  W: ['0,0 0,100 32,68 64,100 64,0', 64],
  A: ['0,100 0,28 28,0 56,28 56,100|0,62 56,62', 56],
  L: ['0,0 0,88 12,100 48,100', 48],
  R: ['0,100 0,0 40,0 52,12 52,42 40,54 4,54 50,100', 52],
};

const name = $('#name');
const wires = $('#bus');
const board = $('#front');
let nameTraces = [];

//three lines on top of each other: dark edge, silver, then red that lights up
function drawName() {
  name.replaceChildren();
  nameTraces = [];
  const rows = innerWidth < 700 ? ['KIMONE', 'WALKER'] : ['KIMONE WALKER'];
  const strokes = [];
  let widest = 0;
  rows.forEach((row, lineIndex) => {
    let offset = 12;
    for (const letter of row) {
      if (letter === ' ') {
        offset += 36;
        continue;
      }
      for (const stroke of LETTERS[letter][0].split('|')) {
        strokes.push(
          stroke.split(' ').map((point) => {
            const [a, b] = point.split(',');
            return [+a + offset, +b + 12 + lineIndex * 140];
          }),
        );
      }
      offset += LETTERS[letter][1] + 27;
    }
    widest = Math.max(widest, offset);
  });
  name.setAttribute('viewBox', `0 0 ${widest - 14} ${124 + (rows.length - 1) * 140}`);
  const drawStroke = (points, colour, width, extra) =>
    addSvg(name, 'path', {
      d: 'M' + points.map((point) => point.join(' ')).join('L'),
      fill: 'none',
      stroke: colour,
      'stroke-width': width,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
      ...extra,
    });
  for (const points of strokes) {
    drawStroke(points, INK, 21);
  }
  for (const points of strokes) {
    drawStroke(points, TIN, 15);
  }
  for (const points of strokes) {
    nameTraces.push(drawStroke(points, LIVE, 6, { pathLength: 100, 'stroke-dasharray': '0 200' }));
    const ends =
      points[0].join() === points.at(-1).join() ? [points[0]] : [points[0], points.at(-1)];
    for (const [a, b] of ends) {
      addSvg(name, 'circle', { cx: a, cy: b, r: 9, fill: TIN, stroke: INK, 'stroke-width': 1.8 });
      addSvg(name, 'circle', { cx: a, cy: b, r: 3.7, fill: INK });
    }
  }
}

drawName();
let projectTraces = [];
let powerOn = true;

//fills the empty space with circuit lines and parts
//it splits the board into a grid and marks what is taken so nothing ever crosses the text
function autoroute(canvas, rects, seed, look) {
  const [ctx, width, height] = fitCanvas(canvas);
  const GRID = 11;
  const cols = Math.floor(width / GRID);
  const rows = Math.floor(height / GRID);
  const taken = new Uint8Array(cols * rows);
  const random = seededRandom(seed);
  const indexOf = (col, row) => row * cols + col;
  const free = (col, row) =>
    col > 1 && row > 1 && col < cols - 2 && row < rows - 2 && !taken[indexOf(col, row)];
  const blockOut = (l, attempt, r, row) => {
    for (
      let j = Math.max(0, Math.floor(attempt / GRID));
      j <= Math.min(rows - 1, Math.ceil(row / GRID));
      j++
    ) {
      for (
        let i = Math.max(0, Math.floor(l / GRID));
        i <= Math.min(cols - 1, Math.ceil(r / GRID));
        i++
      ) {
        taken[indexOf(i, j)] = 1;
      }
    }
  };
  rects.forEach((r) => blockOut(...r));
  const hasRoom = (col, row, wide, tall) => {
    for (let j = 0; j < tall; j++) {
      for (let i = 0; i < wide; i++) {
        if (!free(col + i, row + j)) {
          return false;
        }
      }
    }
    return true;
  };
  const DIRECTIONS = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ];
  const drawLine = (path, c, wide) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = wide;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    path.forEach(([col, row], i) =>
      i
        ? ctx.lineTo((col + 0.5) * GRID, (row + 0.5) * GRID)
        : ctx.moveTo((col + 0.5) * GRID, (row + 0.5) * GRID),
    );
    ctx.stroke();
  };
  const via = (col, row) => {
    ctx.fillStyle = look.pad;
    ctx.beginPath();
    ctx.arc((col + 0.5) * GRID, (row + 0.5) * GRID, 4.7, 0, 7);
    ctx.fill();
    ctx.strokeStyle = look.rim;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = look.hole;
    ctx.beginPath();
    ctx.arc((col + 0.5) * GRID, (row + 0.5) * GRID, 2, 0, 7);
    ctx.fill();
  };
  const markPart = (col, row, wide, tall) => {
    for (let j = -1; j <= tall; j++) {
      for (let i = -1; i <= wide; i++) {
        taken[indexOf(col + i, row + j)] = 1;
      }
    }
  };
  const colours = look.parts;
  const label = (attempt, col, row) => {
    ctx.fillStyle = look.silk;
    ctx.font = '700 11px B612';
    ctx.fillText(attempt, col, row);
  };
  let resistorCount = 1;
  let capacitorCount = 1;
  //width, height in grid squares and then how to draw it
  //resistor, capacitor, big round can, crystal, row of pins
  const PARTS = [
    [
      2,
      5,
      (p, q) => {
        ctx.fillStyle = colours.tin;
        ctx.fillRect(p + 3, q + 3, 16, 48);
        ctx.fillStyle = colours.res;
        ctx.fillRect(p + 3, q + 12, 16, 30);
        ctx.fillStyle = colours.txt;
        ctx.font = '700 9px B612';
        ctx.save();
        ctx.translate(p + 14, q + 37);
        ctx.rotate(-1.571);
        ctx.fillText('103', 0, 0);
        ctx.restore();
        ctx.strokeStyle = look.silk;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(p, q, 22, 54);
        label('R' + resistorCount++, p + 26, q + 12);
      },
    ],
    [
      5,
      2,
      (p, q) => {
        ctx.fillStyle = colours.tin;
        ctx.fillRect(p + 3, q + 3, 48, 16);
        ctx.fillStyle = colours.cap;
        ctx.fillRect(p + 13, q + 3, 28, 16);
        ctx.strokeStyle = look.silk;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(p, q, 54, 22);
        label('C' + capacitorCount++, p, q - 3);
      },
    ],
    [
      6,
      6,
      (p, q) => {
        const c = [p + 33, q + 33];
        ctx.fillStyle = look.shadow;
        ctx.beginPath();
        ctx.arc(c[0] + 5, c[1] + 8, 29, 0, 7);
        ctx.fill();
        ctx.fillStyle = colours.can;
        ctx.beginPath();
        ctx.arc(...c, 29, 0, 7);
        ctx.fill();
        ctx.fillStyle = colours.tin;
        ctx.beginPath();
        ctx.arc(...c, 24, 0, 7);
        ctx.fill();
        ctx.fillStyle = colours.can;
        ctx.beginPath();
        ctx.arc(...c, 24, -0.62, 0.62);
        ctx.fill();
        ctx.strokeStyle = '#9aa2a6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (const col of [1.57, 2.75, 4.9]) {
          ctx.moveTo(...c);
          ctx.lineTo(c[0] + Math.cos(col) * 17, c[1] + Math.sin(col) * 17);
        }
        ctx.stroke();
      },
    ],
    [
      3,
      6,
      (p, q) => {
        ctx.fillStyle = look.shadow;
        ctx.fillRect(p + 8, q + 10, 28, 56);
        ctx.fillStyle = colours.tin;
        ctx.beginPath();
        ctx.roundRect(p + 2, q + 3, 28, 58, 13);
        ctx.fill();
        ctx.strokeStyle = '#8f979b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(p + 6, q + 7, 20, 50, 10);
        ctx.stroke();
      },
    ],
    [
      8,
      2,
      (p, q) => {
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = colours.hdr;
          ctx.fillRect(p + i * 22, q, 21, 22);
          ctx.fillStyle = '#e8c46a';
          ctx.fillRect(p + i * 22 + 7, q + 7, 7, 7);
        }
      },
    ],
  ];
  for (let attempt = 0, count = 0; attempt < 2600 && count < look.count; attempt++) {
    const [wide, tall, drawPart] = PARTS[Math.floor(random() ** 1.4 * 5)];
    const col = 2 + Math.floor(random() * (cols - wide - 4));
    const row = 2 + Math.floor(random() * (rows - tall - 4));
    if (!hasRoom(col - 1, row - 2, wide + 3, tall + 3)) {
      continue;
    }
    drawPart(col * GRID, row * GRID);
    markPart(col, row - 1, wide + 1, tall + 1);
    count++;
  }
  //each line starts somewhere random and walks until it hits something or gets long enough
  for (let attempt = 0; attempt < look.tries; attempt++) {
    let col = Math.floor(random() * cols);
    let row = Math.floor(random() * rows);
    if (!free(col, row)) {
      continue;
    }
    let direction = Math.floor(random() * 4) * 2;
    const path = [[col, row]];
    const goal = 14 + random() * 60;
    let run = 0;
    let min = 4 + random() * 9;
    while (path.length < goal) {
      if (run > min && random() < 0.3) {
        direction = (direction + (random() < 0.5 ? 1 : 7)) % 8;
        run = 0;
        min = direction % 2 ? 2 + random() * 7 : 5 + random() * 13;
      }
      const nextCol = col + DIRECTIONS[direction][0];
      const nextRow = row + DIRECTIONS[direction][1];
      if (!free(nextCol, nextRow)) {
        if (run < 2) {
          break;
        }
        const turnTo = [1, 7]
          .map((k) => (direction + k) % 8)
          .find(
            (k) =>
              free(col + DIRECTIONS[k][0], row + DIRECTIONS[k][1]) &&
              free(col + 2 * DIRECTIONS[k][0], row + 2 * DIRECTIONS[k][1]),
          );
        if (turnTo === undefined) {
          break;
        }
        direction = turnTo;
        run = 0;
        continue;
      }
      col = nextCol;
      row = nextRow;
      path.push([col, row]);
      run++;
    }
    if (path.length < 9) {
      continue;
    }
    const isHorizontal =
      Math.abs(path.at(-1)[0] - path[0][0]) > Math.abs(path.at(-1)[1] - path[0][1]);
    const count = 1 + Math.floor(random() * random() * 8);
    const bundle = [];
    for (let k = 0; k < count; k++) {
      const shifted = path.map(([i, j]) => (isHorizontal ? [i, j + k] : [i + k, j]));
      let length = 0;
      while (length < shifted.length && free(...shifted[length])) {
        length++;
      }
      const clear = shifted.slice(0, length);
      if (clear.length < 8) {
        break;
      }
      bundle.push(clear);
    }
    for (const clear of bundle) {
      clear.forEach(([i, j]) => (taken[indexOf(i, j)] = 1));
    }
    for (const clear of bundle) {
      drawLine(clear, look.trace, random() < 0.12 ? 6.5 : 4.2);
      if (random() < 0.86) {
        via(...clear[0]);
      }
      if (random() < 0.86) {
        via(...clear.at(-1));
      }
    }
  }
  //the squiggly lines
  for (let attempt = 0, count = 0; attempt < 900 && count < look.squig; attempt++) {
    const wide = 9 + Math.floor(random() * 9);
    const col = Math.floor(random() * cols);
    const row = Math.floor(random() * rows);
    if (!hasRoom(col, row, wide, 5)) {
      continue;
    }
    const path = [[col, row + 2]];
    for (let i = 1; i < wide - 1; i++) {
      path.push([col + i, row + (i % 2 ? 0 : 4)], [col + i + 1, row + (i % 2 ? 0 : 4)]);
    }
    path.push([col + wide - 1, row + 2]);
    ctx.save();
    drawLine(path, look.trace, 4.2);
    ctx.restore();
    via(...path[0]);
    via(...path.at(-1));
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < wide; i++) {
        taken[indexOf(col + i, row + j)] = 1;
      }
    }
    count++;
  }
  //fill whatever is still empty with a criss cross pattern
  ctx.strokeStyle = look.hatch;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (let row = 2; row < rows - 2; row++) {
    for (let col = 2; col < cols - 2; col++) {
      if (
        free(col, row) &&
        free(col - 1, row) &&
        free(col + 1, row) &&
        free(col, row - 1) &&
        free(col, row + 1)
      ) {
        ctx.moveTo(col * GRID, row * GRID);
        ctx.lineTo((col + 1) * GRID, (row + 1) * GRID);
        ctx.moveTo((col + 1) * GRID, row * GRID);
        ctx.lineTo(col * GRID, (row + 1) * GRID);
      }
    }
  }
  ctx.stroke();
  for (const [col, row] of [
    [34, 34],
    [width - 34, 34],
  ]) {
    ctx.fillStyle = look.pad;
    ctx.beginPath();
    ctx.arc(col, row, 23, 0, 7);
    ctx.fill();
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor;
    ctx.beginPath();
    ctx.arc(col, row, 13, 0, 7);
    ctx.fill();
  }
}

//front is the yellow side, back is the dark side you see when work mode is off
const FRONT_LOOK = {
  trace: COPPER,
  pad: TIN,
  rim: '#8b7a3c',
  hole: INK,
  silk: INK,
  hatch: '#e2ae14',
  shadow: '#8c690a44',
  tries: 5200,
  count: 46,
  squig: 9,
  parts: {
    tin: TIN,
    res: '#23262b',
    cap: '#b98a52',
    can: '#23456f',
    hdr: '#23262b',
    txt: '#f3efe4',
  },
};

const BACK_LOOK = {
  trace: '#5b501f',
  pad: '#a8ab9c',
  rim: '#2a250e',
  hole: '#17141c',
  silk: '#f7dc85',
  hatch: '#443c18',
  shadow: '#0004',
  tries: 4200,
  count: 16,
  squig: 6,
  parts: {
    tin: '#a8ab9c',
    res: '#17141c',
    cap: '#80633d',
    can: '#1b2f4c',
    hdr: '#17141c',
    txt: '#a8ab9c',
  },
};

const boxOf = (element, board, padding = 10) => {
  const box = element.getBoundingClientRect();
  return [
    box.left - board.left - padding,
    box.top - board.top - padding,
    box.right - board.left + padding,
    box.bottom - board.top + padding,
  ];
};

//where all the words are so the lines can go around them
const textBoxes = (board, selector, root) =>
  $$(selector, root).map((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return boxOf(range, board, 9);
  });

//the red wires that go from the projects title into each chip
function drawWires() {
  wires.replaceChildren();
  projectTraces = [];
  const boardBox = board.getBoundingClientRect();
  const width = boardBox.width;
  const height = boardBox.height;
  const narrow = innerWidth < 832;
  wires.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const titleBox = $('.ptitle').getBoundingClientRect();
  const top = (narrow ? titleBox.bottom + 14 : titleBox.top + 20) - boardBox.top;
  const gap = narrow ? 7 : 14;
  const busX = narrow ? name.getBoundingClientRect().left - boardBox.left + 20 : width / 2;
  //spots the background lines have to stay out of
  const keepClear = [];
  let low = 0;
  $$('.part').forEach((part, i) => {
    const box = $('.chip', part).getBoundingClientRect();
    const left = !narrow && i % 2 === 0;
    const startX = busX + (narrow ? 2.5 - i : [2.5, -2.5, 1.5, -1.5, 0.5, -0.5][i] * -1) * gap;
    const pinX = (left ? box.right + 21 : box.left - 21) - boardBox.left;
    const pinY = box.top - boardBox.top + [81, 73, 75, 73, 87, 79][i];
    const dir = left ? -1 : 1;
    const cut = Math.max(2, Math.min(34, Math.abs(pinX - startX) - 2));
    const side = `M${startX} ${top}V${pinY - cut}L${startX + dir * cut} ${pinY}H${pinX}`;
    low = Math.max(low, pinY);
    addSvg(wires, 'path', { d: side, fill: 'none', stroke: DEEP, 'stroke-width': narrow ? 4 : 7 });
    const live = addSvg(wires, 'path', {
      d: side,
      fill: 'none',
      stroke: LIVE,
      'stroke-width': narrow ? 3 : 4,
    });
    const length = live.getTotalLength();
    live.style.strokeDasharray = `0 ${length}`;
    const dot = addSvg(wires, 'circle', {
      r: narrow ? 5 : 7,
      fill: HOT,
      stroke: LIVE,
      'stroke-width': 3,
      opacity: 0,
    });
    addSvg(wires, 'circle', {
      cx: startX,
      cy: top,
      r: narrow ? 3.4 : 6.5,
      fill: TIN,
      stroke: INK,
      'stroke-width': 1,
    });
    addSvg(wires, 'circle', { cx: startX, cy: top, r: narrow ? 1.3 : 2.6, fill: INK });
    projectTraces.push({ line: live, length, dot, part, top, bottom: pinY, drawn: 0, pulse: 0 });
    keepClear.push([
      Math.min(startX, pinX) - 4,
      pinY - cut - 6,
      Math.max(startX, pinX) + 4,
      pinY + 8,
    ]);
  });
  keepClear.push([busX - 3.2 * gap, top - 12, busX + 3.2 * gap, low]);
  $$('.chip').forEach((chip, i) => {
    const box = chip.getBoundingClientRect();
    const pinCount = [7, 6, 5, 5, 6, 4][i];
    const left = narrow ? false : i % 2 === 0;
    const x = (left ? box.left - 22 : box.right + 22) - boardBox.left;
    const side = left ? -1 : 1;
    for (let k = 0; k < pinCount; k++) {
      const pinY =
        box.top - boardBox.top + [28, 24, 26, 22, 34, 26][i] + 5 + k * [24, 22, 22, 23, 24, 24][i];
      const q = 12 + ((k * 17) % 53);
      const slant = k < pinCount / 2 ? -1 : 1;
      const e = x + side * (q + 22);
      const f = pinY + slant * 22;
      if (e < 12 || e > width - 12) {
        continue;
      }
      addSvg(wires, 'path', {
        d: `M${x - side * 6} ${pinY}h${side * (q + 6)}L${e} ${f}`,
        fill: 'none',
        stroke: DEEP,
        'stroke-width': 4,
      });
      addSvg(wires, 'circle', { cx: e, cy: f, r: 5.5, fill: TIN, stroke: '#8b7a3c' });
      addSvg(wires, 'circle', { cx: e, cy: f, r: 2.2, fill: INK });
    }
    keepClear.push([
      box.left - boardBox.left - (left ? 96 : 26),
      box.top - boardBox.top - 28,
      box.right - boardBox.left + (left ? 26 : 96),
      box.bottom - boardBox.top + 28,
    ]);
  });
  autoroute(
    $('#copper'),
    [
      ...keepClear,
      boxOf(name, boardBox, 6),
      boxOf($('#front .power'), boardBox, 14),
      ...textBoxes(boardBox, '.hrow p,.silk h3,.silk p,.ptitle', board),
      ...$$('.sec', board).map((e) => boxOf(e, boardBox, narrow ? 6 : 26)),
      //this fixes wires going through the theme pictures, separate pages dont have any
      ...$$('.looks,.next-look,.hunt', board).map((e) => boxOf(e, boardBox, 12)),
      boxOf($('footer>a'), boardBox, 6),
      boxOf($('footer>a:last-child'), boardBox, 6),
      [0, height - 160, width, height],
    ],
    7,
    FRONT_LOOK,
  );
}
