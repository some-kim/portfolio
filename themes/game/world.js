//builds the whole level: sky, city, name, floors, ladders and rooms
//everything here is in game pixels, pixelSize is how many real pixels one of those is
let pixelSize = 4;
let worldWidth;
let worldHeight;
let roofY;
let roomHeight;
let buildingX;
let buildingWidth;
let isMobile;
let background;
let platforms = [];
let ladders = [];
let doors = [];
let items = [];
let foundItems = new Set();
let rooms = [];
let letters = [];
let clock = 0;
let particles = [];

//coyoteTime lets you still jump right after walking off a ledge
//jumpBuffer remembers a jump you pressed a tiny bit too early
//squash is the bounce when you land, goal is where you tapped
const player = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  face: 0,
  ground: true,
  ladder: null,
  walk: 0,
  squash: 0,
  coyoteTime: 0,
  jumpBuffer: 0,
  hurt: 0,
  goal: null,
};

const keys = {};
let playing = false;
const cityLife = { w: 0, h: 0, c: null, t: 0 };
const arcadeLife = { w: 26, h: 18, c: null };

//conways game of life, it runs on the arcade screen and on the city windows once you win
const newLife = (board, width, height, seed) => {
  const random = seededRandom(seed);
  board.w = width;
  board.h = height;
  board.c = new Uint8Array(width * height).map(() => (random() < 0.3 ? 1 : 0));
};

//a cell lives with 2 or 3 neighbours and a new one is born with exactly 3
//gives back how many cells changed so we know when it got boring
const stepLife = (board) => {
  const next = new Uint8Array(board.w * board.h);
  for (let y = 0; y < board.h; y++) {
    for (let x = 0; x < board.w; x++) {
      let neighbours = 0;
      for (let j = -1; j < 2; j++) {
        for (let i = -1; i < 2; i++) {
          if (i || j) {
            neighbours +=
              board.c[((y + j + board.h) % board.h) * board.w + ((x + i + board.w) % board.w)];
          }
        }
      }
      next[y * board.w + x] =
        neighbours === 3 || (neighbours === 2 && board.c[y * board.w + x]) ? 1 : 0;
    }
  }
  let changed = 0;
  for (let i = 0; i < next.length; i++) {
    changed += next[i] !== board.c[i];
  }
  board.c = next;
  return changed;
};

//every single thing in the background is made with this, rounding keeps the pixels crisp
const rect = (ctx, colour, left, top, width, height) => {
  ctx.fillStyle = colour;
  ctx.fillRect(Math.round(left), Math.round(top), Math.round(width), Math.round(height));
};

const SKY_COLOURS = ['#a9dcd3', '#b9e3d3', '#cbe9d1', '#def0d0', '#eef4d2'];
const WALL_COLOURS = [
  ['#2f5fa8', '#2a5699'],
  ['#b5402f', '#a63828'],
  ['#f0c987', '#ebc27d'],
  ['#1f6652', '#1c5f4c'],
  ['#bfe0b8', '#b0d6aa'],
  ['#5a3d2e', '#503527'],
];

WALL_COLOURS[6] = ['#f1f3e8', '#dfe4d6'];
WALL_COLOURS[7] = ['#fbf1d8', '#e6d6ae'];
WALL_COLOURS[8] = ['#dcebe6', '#c3d9d2'];
WALL_COLOURS[9] = ['#26324d', '#1f2940'];
let cityWindows = [];
let floors = [];

//top floor to bottom floor, 0 to 5 are the projects in order
//6 to 9 are the floors with regular text on them
const FLOOR_ORDER = [7, 8, 0, 1, 2, 3, 4, 5, 9, 6];
const READING_FLOORS = { 7: 'hi', 8: 'work', 9: 'lead', 6: 'end' };

//draws the background once and saves it so the game doesnt redraw the whole building every frame
function buildWorld() {
  world.clouds = [];
  const viewWidth = document.documentElement.clientWidth;
  isMobile = viewWidth < 832;
  pixelSize = isMobile ? 2 : clamp(Math.round(viewWidth / 360), 3, 6);
  worldWidth = Math.ceil(viewWidth / pixelSize);
  const viewHeight = innerHeight / pixelSize;
  buildingX = isMobile ? 6 : Math.round(worldWidth * 0.055);
  buildingWidth = worldWidth - 2 * buildingX;
  //how big the name blocks can be, on phones the name goes on two lines
  const signCell = isMobile
    ? Math.min(6, Math.floor((buildingWidth - 5) / 35))
    : Math.min(7, Math.floor((buildingWidth - 8) / 70));
  const signHeight = isMobile ? 14 * signCell + 14 : 7 * signCell + 5;
  //this fixes the name covering the play button on medium screens
  //the roof now moves down to fit the text plus the name instead of being a fixed height
  //leaves room for the sunflower when it has to grow on top of the name
  const flowerRoom = !huntIsOn ? 0 : isMobile ? 14 : buildingWidth - 70 * signCell < 90 ? 7 : 0;
  roofY = Math.round(
    Math.max(
      Math.ceil($('#hero').offsetHeight / pixelSize) + signHeight + (isMobile ? 5 : 12) + flowerRoom,
      isMobile ? 0 : Math.min(240, viewHeight * 0.84),
    ),
  );
  roomHeight = isMobile ? (worldWidth < 175 ? 184 : 166) : worldWidth < 330 ? 112 : 96;
  //each reading floor gets as tall as its text so words never spill into the next floor
  const floorHeights = FLOOR_ORDER.map((n, k) => {
    if (!(n in READING_FLOORS)) {
      return roomHeight;
    }
    const e = $(`[data-floor=${READING_FLOORS[n]}]`);
    const w = isMobile ? buildingWidth - 32 : Math.min(buildingWidth - 58, 300);
    e.style.width = w * pixelSize + 'px';
    e.style.left = (isMobile ? buildingX + (k % 2 ? 25 : 7) : buildingX + 29) * pixelSize + 'px';
    return Math.ceil(e.offsetHeight / pixelSize) + (isMobile ? 16 : 20) + 50;
  });
  const floorTops = floorHeights.map(
    (h, k) => roofY + floorHeights.slice(0, k).reduce((a, b) => a + b, 0),
  );
  worldHeight = roofY + floorHeights.reduce((a, b) => a + b, 0);
  canvas.width = worldWidth;
  canvas.height = worldHeight;
  canvas.style.width = worldWidth * pixelSize + 'px';
  canvas.style.height = worldHeight * pixelSize + 'px';
  world.style.height = worldHeight * pixelSize + 'px';
  world.style.overflow = 'hidden';
  const hero = $('#hero');
  hero.style.left = (buildingX + (isMobile ? 2 : 0)) * pixelSize + 'px';
  platforms = [];
  ladders = [];
  doors = [];
  items = [];
  letters = [];
  rooms = [];
  floors = [];
  background = document.createElement('canvas');
  background.width = worldWidth;
  background.height = worldHeight;
  const ctx = background.getContext('2d');
  const random = seededRandom(12);
  const groundY = floorTops[7];
  SKY_COLOURS.forEach((colours, i) =>
    rect(ctx, colours, 0, i * roofY * 0.22, worldWidth, worldHeight),
  );
  for (let i = 0; i < 5; i++) {
    const w = 26 + random() * 34;
    const a = isMobile
      ? worldWidth * 0.62 + random() * worldWidth * 0.4
      : worldWidth * 0.5 + i * worldWidth * 0.12 + random() * 20;
    const b = 12 + ((i * 37) % 60) + random() * 12;
    if (isMobile && i > 1) {
      break;
    }
    //this fixes clouds floating behind the intro text, any cloud that would touch words gets skipped
    const base = world.getBoundingClientRect();
    if (
      [...hero.querySelectorAll('p,button')].some((e) => {
        const grid = document.createRange();
        grid.selectNodeContents(e);
        return [...grid.getClientRects()].some(
          (px) =>
            px.left / pixelSize < a + w + 5 &&
            px.right / pixelSize > a - 5 &&
            (px.top - base.top) / pixelSize < b + 9 &&
            (px.bottom - base.top) / pixelSize > b - 11,
        );
      })
    ) {
      continue;
    }
    (world.clouds = world.clouds || []).push([a, b - 7, w, 12]);
    rect(ctx, '#fff', a, b, w, 4);
    rect(ctx, '#fff', a + 7, b - 4, w * 0.55, 4);
    rect(ctx, '#fff', a + 12, b - 7, w * 0.25, 3);
    rect(ctx, '#d3ece2', a + 3, b + 4, w * 0.8, 1);
  }
  //the city, buildings stay lower than the intro so the text sits on clean sky
  cityWindows = [];
  let a = -4;
  while (a < worldWidth) {
    const w = 5 * (4 + Math.floor(random() * 5)) + 3;
    const top = Math.max(
      Math.round(roofY * (0.44 + random() * 0.34)),
      a < (hero.offsetLeft + hero.offsetWidth) / pixelSize
        ? Math.ceil(hero.offsetHeight / pixelSize) + 13 + Math.floor(random() * 9)
        : 0,
    );
    const colours = ['#7fb8b4', '#8fc3b9', '#73aeb0'][Math.floor(random() * 3)];
    rect(ctx, colours, a, top, w, groundY - top);
    rect(ctx, '#63a0a6', a + w - 2, top, 2, groundY - top);
    if (random() < 0.5) {
      rect(ctx, colours, a + w / 2, top - 9, 2, 9);
    }
    for (let y = top + 5; y < roofY - 3; y += 6) {
      for (let px = a + 3; px < a + w - 4; px += 5) {
        cityWindows.push([px, y]);
      }
    }
    a += w + (random() < 0.3 ? 3 : 0);
  }
  rect(ctx, '#5f7f3c', 0, groundY - 3, worldWidth, 3);
  rect(ctx, '#4b3126', 0, groundY, worldWidth, worldHeight - groundY);
  for (let i = 0; i < worldWidth * 3; i++) {
    rect(
      ctx,
      ['#5c3e30', '#3e281f', '#6b4a38'][i % 3],
      random() * worldWidth,
      groundY + 4 + random() * (worldHeight - groundY),
      2 + random() * 4,
      1 + random() * 2,
    );
  }
  rect(ctx, '#c9b48a', buildingX - 4, roofY, buildingWidth + 8, groundY - roofY);
  rect(ctx, '#efe0b9', buildingX - 4, roofY, buildingWidth + 8, 4);
  for (let y = roofY + 8; y < groundY; y += 4) {
    for (const px of [buildingX - 4, buildingX + buildingWidth]) {
      rect(ctx, '#a8926a', px + (y % 8 ? 0 : 2), y, 2, 1);
    }
  }
  //anything you can stand on, you can jump up through them from below
  const addPlatform = (X0, Y0, w, options = {}) => {
    const p = { x: X0, y: Y0, w, ...options };
    platforms.push(p);
    return p;
  };
  //one floor at a time, each room gets its own wallpaper
  for (let k = 0; k < FLOOR_ORDER.length; k++) {
    const i = FLOOR_ORDER[k];
    const y = floorTops[k];
    const h = floorHeights[k];
    const floorY = y + h - 7;
    const colours = WALL_COLOURS[i];
    rooms[i] = { y, h, floorY, k };
    floors.push(rooms[i]);
    if (i in READING_FLOORS) {
      $(`[data-floor=${READING_FLOORS[i]}]`).style.top =
        (y + (isMobile ? 9 : 13)) * pixelSize + 'px';
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(buildingX, y, buildingWidth, h);
    ctx.clip();
    rect(ctx, colours[0], buildingX, y, buildingWidth, h);
    if (i === 0) {
      for (let px = buildingX + 4; px < buildingX + buildingWidth; px += 12) {
        rect(ctx, colours[1], px, y, 5, h);
      }
    }
    if (i === 1) {
      for (let py = y; py < y + h; py += 8) {
        for (
          let px = buildingX + ((py / 8) & 1 ? 0 : 9);
          px < buildingX + buildingWidth;
          px += 18
        ) {
          rect(ctx, colours[1], px, py + 7, 17, 1);
          rect(ctx, colours[1], px, py, 1, 7);
        }
      }
    }
    if (i === 2) {
      for (let py = y; py < y + h; py += 9) {
        for (let px = buildingX; px < buildingX + buildingWidth; px += 9) {
          if (((py - y + px - buildingX) / 9) & 1) {
            rect(ctx, colours[1], px, py, 9, 9);
          }
        }
      }
    }
    if (i === 3) {
      for (let px = buildingX + 6; px < buildingX + buildingWidth; px += 26) {
        rect(ctx, colours[1], px, y + 4, 20, h);
        rect(ctx, '#2c7d66', px + 9, y + 20, 3, 3);
      }
    }
    if (i === 4) {
      for (let px = buildingX; px < buildingX + buildingWidth; px += 34) {
        rect(ctx, '#d4ecc9', px + 2, y + 6, 30, h - 24);
        rect(ctx, '#eaf6e2', px + 6, y + 8, 4, h - 30);
        rect(ctx, '#8fb795', px, y, 2, h);
      }
      rect(ctx, '#8fb795', buildingX, floorY - 16, buildingWidth, 2);
    }
    if (i === 5) {
      for (let k = 0; k < buildingWidth * 0.7; k++) {
        rect(
          ctx,
          [colours[1], '#6a4937', '#452d22'][k % 3],
          buildingX + random() * buildingWidth,
          y + random() * h,
          3 + random() * 7,
          2 + random() * 3,
        );
      }
      for (
        let px = buildingX + 4;
        px < buildingX + buildingWidth;
        px += Math.max(60, (buildingWidth / 4) | 0)
      ) {
        rect(ctx, '#8f5a2d', px, y, 5, h);
        rect(ctx, '#c98a4b', px, y, 2, h);
      }
      rect(ctx, '#8f5a2d', buildingX, y + 4, buildingWidth, 4);
    }
    if (i > 5) {
      const skirtingY = floorY - 22;
      rect(ctx, colours[1], buildingX, skirtingY, buildingWidth, 22);
      if (i === 6) {
        for (let py = skirtingY, n = 0; py < floorY; py += 7, n++) {
          rect(ctx, colours[0], buildingX, py, buildingWidth, 1);
          for (let px = buildingX + (n & 1 ? 7 : 0); px < buildingX + buildingWidth; px += 14) {
            rect(ctx, colours[0], px, py, 1, 7);
          }
        }
      } else {
        for (let px = buildingX + 3; px < buildingX + buildingWidth; px += 16) {
          rect(ctx, colours[0], px, skirtingY + 4, 12, 14);
        }
      }
    }
    ctx.restore();
    rect(ctx, i === 5 || i === 4 ? '#3e281f' : '#6b5136', buildingX, floorY, buildingWidth, 7);
    rect(ctx, i === 5 ? '#8f5a2d' : '#efe0b9', buildingX, floorY, buildingWidth, 2);
    addPlatform(buildingX, floorY, buildingWidth, { floor: 1 });
  }
  addPlatform(buildingX - 4, roofY, buildingWidth + 8, { floor: 1 });
  //the name on the roof, every block with nothing above it is a platform
  const lines = isMobile ? ['KIMONE', 'WALKER'] : ['KIMONE WALKER'];
  lines.forEach((word, lineIndex) => {
    const cells = [...word].reduce(
      (s, colours) => s + (colours === ' ' ? 3 : LETTERS[colours][0].length + 1) * signCell,
      -signCell,
    );
    const blockSize = signCell;
    const scale = blockSize / signCell;
    const signWidth = cells * scale;
    let px = isMobile ? buildingX + 4 : Math.round(buildingX + buildingWidth - signWidth - 14);
    const base = roofY - 5 - (isMobile ? (1 - lineIndex) * (7 * blockSize + 9) : 0);
    rect(ctx, '#5b6476', px - 3, base, signWidth + 6, 2);
    for (let k = px + 4; k < px + signWidth; k += 22) {
      rect(ctx, '#5b6476', k, base, 2, roofY - base);
    }
    addPlatform(px - 3, base, signWidth + 6);
    for (const letter of word) {
      if (letter === ' ') {
        px += 3 * blockSize;
        continue;
      }
      const grid = LETTERS[letter];
      grid.forEach((r, j) =>
        [...r].forEach((py, i) => {
          if (py === '1') {
            const options = {
              x: px + i * blockSize,
              y: base - (7 - j) * blockSize,
              s: blockSize,
              d: 0,
              lit: 0,
            };
            letters.push(options);
            if (!j || grid[j - 1][i] === '0') {
              addPlatform(options.x, options.y, blockSize, { block: options });
            }
          }
        }),
      );
      px += (grid[0].length + 1) * blockSize;
    }
  });
  placeSunflower();
  //one ladder per floor, they switch sides so you have to walk across
  for (let i = 0; i < floors.length; i++) {
    const px = i % 2 ? buildingX + 7 : buildingX + buildingWidth - 19;
    const top = i ? floors[i - 1].floorY : roofY;
    const bottom = floors[i].floorY;
    ladders.push({ x: px, w: 12, y: top, bottom });
    rect(ctx, '#1d2433', px - 1, top, 14, 8);
    for (let py = top; py < bottom; py += 5) {
      rect(ctx, '#d69a1e', px + 2, py + 2, 8, 2);
    }
    rect(ctx, '#ffd447', px, top - 1, 2, bottom - top + 1);
    rect(ctx, '#ffd447', px + 10, top - 1, 2, bottom - top + 1);
  }
  //puts the real project text on top of each room, its normal text so it can be read and searched
  $$('.room').forEach((e, i) => {
    const r = rooms[i];
    let left = buildingX + (isMobile ? 26 : 28);
    let w = isMobile ? buildingWidth - 50 : Math.min(150, buildingWidth * 0.42);
    if (!isMobile && i % 2 === 0 && i < 6) {
      left = buildingX + 16;
    }
    if (!isMobile && i % 2 === 1) {
      left = buildingX + buildingWidth - w - 16;
    }
    if (isMobile && i % 2 === 0 && i < 6) {
      left = buildingX + 8;
    }
    e.style.left = left * pixelSize + 'px';
    e.style.top = (r.y + 9) * pixelSize + 'px';
    e.style.width = w * pixelSize + 'px';
    rect(
      ctx,
      WALL_COLOURS[i][0],
      left - 4,
      r.y + 5,
      w + 8,
      Math.ceil(e.offsetHeight / pixelSize) + 8,
    );
    if (i < 6) {
      const side = isMobile
        ? buildingX + (i % 2 ? 26 : 8)
        : i % 2
          ? buildingX + 26
          : buildingX + buildingWidth * 0.45;
      const toyWidth = isMobile ? buildingWidth - 36 : buildingWidth * 0.55 - 32;
      const doorX = isMobile
        ? i % 2
          ? buildingX + buildingWidth - 20
          : buildingX + 8
        : i % 2
          ? buildingX + buildingWidth - 34
          : buildingX + 20;
      doors.push({ x: doorX, y: r.floorY - 24, i });
      r.s = side;
      r.w = toyWidth;
      drawDoor(ctx, doorX, r.floorY - 24);
      if (isMobile) {
        if (i % 2) {
          r.w -= 18;
        } else {
          r.s += 20;
          r.w -= 22;
        }
      }
      furnishRoom(ctx, i, r, addPlatform);
    }
  });
  $('#projects').style.top = (rooms[0].y + 16) * pixelSize + 'px';
  furnishReadingFloors(ctx, addPlatform);
  const e = rooms[6];
  const px = isMobile ? buildingX + buildingWidth - 60 : buildingX + buildingWidth - 62;
  drawCabinet(ctx, px, e.floorY);
  e.cabinetX = px;
  rect(ctx, '#b57f42', buildingX + 30, e.floorY - 9, 46, 3);
  rect(ctx, '#8f5a2d', buildingX + 34, e.floorY - 6, 3, 6);
  rect(ctx, '#8f5a2d', buildingX + 69, e.floorY - 6, 3, 6);
  addPlatform(buildingX + 30, e.floorY - 9, 46);
  newLife(arcadeLife, 26, 18, Date.now() & 0xffff);
  if (!player.x || player.x > buildingX + buildingWidth) {
    Object.assign(player, {
      x: buildingX + (isMobile ? buildingWidth * 0.62 : 5),
      y: roofY,
      vy: 0,
      ladder: null,
    });
  }
}

//trophies for the highlights, desks for the jobs, people for the clubs
function furnishReadingFloors(ctx, addPlatform) {
  const startX = buildingX + (isMobile ? 26 : 44);
  const space = buildingWidth - (isMobile ? 48 : 88);
  {
    const room = rooms[7];
    const gap = Math.min(46, space / 5);
    const firstX = startX + (space - gap * 5) / 2;
    for (let i = 0; i < 5; i++) {
      const left = Math.round(firstX + gap * i + gap / 2 - 8);
      const height = [10, 14, 18, 14, 10][i];
      const top = room.floorY - height;
      const colour = ['#d8412f', '#33507f', '#1f6652', '#b0436a', '#e8622c'][i];
      rect(ctx, colour, left, top, 16, height);
      rect(ctx, '#ffffff55', left, top, 16, 2);
      rect(ctx, '#00000033', left + 14, top, 2, height);
      rect(ctx, '#d69a1e', left + 5, top - 2, 6, 2);
      rect(ctx, '#ffd447', left + 7, top - 6, 2, 4);
      rect(ctx, '#ffd447', left + 4, top - 13, 8, 7);
      rect(ctx, '#d69a1e', left + 10, top - 13, 2, 7);
      rect(ctx, '#d69a1e', left + 2, top - 12, 2, 4);
      rect(ctx, '#d69a1e', left + 12, top - 12, 2, 4);
      rect(ctx, '#fff', left + 5, top - 12, 1, 4);
      addPlatform(left, top, 16);
    }
  }
  {
    const room = rooms[8];
    const gap = Math.min(76, space / 3);
    const firstX = startX + (space - gap * 3) / 2;
    room.screens = [];
    for (let i = 0; i < 3; i++) {
      const left = Math.round(firstX + gap * i + gap / 2 - 16);
      const top = room.floorY - 13;
      rect(ctx, '#8f5a2d', left, top, 32, 3);
      rect(ctx, '#c98a4b', left, top, 32, 1);
      rect(ctx, '#6b4226', left + 2, top + 3, 2, 10);
      rect(ctx, '#6b4226', left + 28, top + 3, 2, 10);
      rect(ctx, '#5b6476', left + 13, top - 3, 6, 3);
      rect(ctx, '#1d2433', left + 6, top - 17, 20, 14);
      room.screens.push([left + 8, top - 15]);
      rect(ctx, '#fff', left + 27, top - 4, 3, 4);
      addPlatform(left, top, 32);
    }
  }
  {
    const room = rooms[9];
    const count = isMobile ? 5 : 7;
    const gap = space / count;
    room.crew = [];
    for (let i = 0; i < count; i++) {
      room.crew.push(Math.round(startX + gap * i + gap / 2 - 4));
    }
  }
}

function drawDoor(ctx, left, top) {
  rect(ctx, '#1d2433', left - 2, top - 2, 18, 26);
  rect(ctx, '#efe0b9', left - 1, top - 1, 16, 25);
  rect(ctx, '#d8412f', left + 1, top + 1, 12, 23);
  rect(ctx, '#8e2419', left + 1, top + 1, 1, 23);
  rect(ctx, '#8e2419', left + 4, top + 4, 6, 6);
  rect(ctx, '#a9dcd3', left + 5, top + 5, 4, 4);
  rect(ctx, '#ffd447', left + 10, top + 14, 2, 2);
}

function drawCabinet(ctx, left, floorY) {
  rect(ctx, '#1d2433', left - 1, floorY - 47, 34, 47);
  rect(ctx, '#d8412f', left, floorY - 46, 32, 46);
  rect(ctx, '#8e2419', left + 29, floorY - 46, 3, 46);
  rect(ctx, '#ffd447', left + 2, floorY - 44, 27, 6);
  rect(ctx, '#1d2433', left + 2, floorY - 36, 28, 20);
  rect(ctx, '#e9ecdf', left + 1, floorY - 14, 30, 4);
  rect(ctx, '#1d2433', left + 6, floorY - 17, 1, 4);
  rect(ctx, '#d8412f', left + 5, floorY - 19, 3, 3);
  rect(ctx, '#33507f', left + 17, floorY - 14, 3, 2);
  rect(ctx, '#ffd447', left + 22, floorY - 14, 3, 2);
  rect(ctx, '#8e2419', left + 9, floorY - 7, 14, 7);
}

const addItem = (index, x, y) => items.push({ i: index, x, y });

//each project room gets something to play with
//by room: 0 podium, 1 robot artist, 2 ticket desk, 3 servers, 4 flowers, 5 seedlings
function furnishRoom(ctx, index, room, addPlatform) {
  const floorY = room.floorY;
  const startX = room.s;
  const space = room.w;
  const middle = startX + space / 2;
  if (index === 0) {
    const gap = Math.min(26, space / 3 - 2);
    const left = middle - gap * 1.5;
    [
      [0, 14, '#ffd447', '#d69a1e', '2'],
      [1, 26, '#d8412f', '#8e2419', '1'],
      [2, 9, '#f3e6c8', '#c9b48a', '3'],
    ].forEach(([step, h, colour, shadow]) => {
      rect(ctx, colour, left + step * gap, floorY - h, gap, h);
      rect(ctx, '#ffffff66', left + step * gap, floorY - h, gap, 2);
      rect(ctx, shadow, left + step * gap + gap - 2, floorY - h, 2, h);
      addPlatform(left + step * gap, floorY - h, gap, step === 1 ? { top: 1 } : {});
    });
    //the 2 1 3 on the podium
    const numbers = [
      ['111', '001', '111', '100', '111'],
      ['010', '110', '010', '010', '111'],
      ['111', '001', '011', '001', '111'],
    ];
    numbers.forEach((grid, step) =>
      grid.forEach((line, py) =>
        [...line].forEach(
          (cell, j) =>
            cell === '1' &&
            rect(
              ctx,
              '#1d2433',
              left + step * gap + gap / 2 - 2 + j,
              floorY - [14, 26, 9][step] + 3 + py,
              1,
              1,
            ),
        ),
      ),
    );
    room.u = gap;
    room.a = left;
    addItem(0, middle - 4, floorY - (isMobile ? 52 : 54));
  }
  if (index === 1) {
    room.targetX = middle - 46 > startX ? middle - 46 : startX;
    room.attemptX = room.targetX + (isMobile ? 28 : 32);
    for (const px of [room.targetX, room.attemptX]) {
      rect(ctx, '#1d2433', px - 3, floorY - 44, 22, 22);
      rect(ctx, '#ffd447', px - 2, floorY - 43, 20, 20);
      rect(ctx, '#8f5a2d', px + 2, floorY - 22, 2, 22);
      rect(ctx, '#8f5a2d', px + 12, floorY - 22, 2, 22);
    }
    room.buttonX = room.attemptX + (isMobile ? 44 : 50);
    TARGET_PICTURE.forEach((px, j) =>
      [...px].forEach((colour, step) =>
        rect(ctx, PALETTE[colour], room.targetX + step, floorY - 41 + j, 1, 1),
      ),
    );
    room.progress = 0;
    rect(ctx, '#5b6476', room.buttonX, floorY - 3, 16, 3);
  }
  if (index === 2) {
    const left = isMobile ? startX + space - 44 : middle + 6;
    const b = 44;
    rect(ctx, '#fff', left, floorY - 19, b, 19);
    rect(ctx, '#1f6652', left - 1, floorY - 21, b + 2, 3);
    for (let step = 0; step < 3; step++) {
      rect(ctx, '#c9d3d6', left + 2 + step * 14, floorY - 17, 12, 7);
      rect(ctx, '#c9d3d6', left + 2 + step * 14, floorY - 9, 12, 7);
      rect(ctx, '#5b6476', left + 6 + step * 14, floorY - 14, 4, 1);
      rect(ctx, '#5b6476', left + 6 + step * 14, floorY - 6, 4, 1);
    }
    addPlatform(left - 1, floorY - 21, b + 2);
    rect(ctx, '#8f5a2d', left - 44, floorY - 37, 36, 2);
    addPlatform(left - 44, floorY - 37, 36);
    [
      ['#d8412f', left - 41],
      ['#33507f', left - 33],
      ['#4c9b4a', left - 24],
    ].forEach(([colour, px], step) => {
      rect(ctx, colour, px, floorY - 45 - (step % 2), 6, 8 + (step % 2));
      rect(ctx, '#fff', px + 1, floorY - 42, 4, 2);
    });
    addItem(2, left + b - 14, floorY - 32);
    room.ticket = {
      x: left - 26,
      d: 1,
      l: Math.max(startX, left - (isMobile ? 52 : 70)),
      r: left - 12,
    };
  }
  if (index === 3) {
    const count = 6;
    const gap = Math.floor(Math.min(15, space / count));
    const left = middle - (gap * count) / 2;
    room.piles = [];
    //servers are stairs too so you can climb them
    room.racks = [];
    for (let step = 0; step < 3; step++) {
      const h = [14, 24, 34][step];
      const px = Math.round(left + step * gap * 2);
      const width = gap * 2 - 5;
      rect(ctx, '#1d2433', px, floorY - h, width, h);
      rect(ctx, '#5b6476', px, floorY - h, width, 2);
      for (let py = 4; py < h - 2; py += 5) {
        rect(ctx, '#38425a', px + 2, floorY - h + py, width - 4, 3);
        rect(ctx, '#8a93a3', px + width - 7, floorY - h + py + 1, 4, 1);
      }
      room.racks.push({ x: px, w: width, h });
      addPlatform(px, floorY - h, width, { rack: 1 });
    }
    room.rejected = room.rejected ?? 173;
    room.sx = Math.round(left);
    room.balls = [];
    room.py = isMobile ? room.y + 100 : room.y + 12;
    rect(
      ctx,
      '#8a93a3',
      room.racks[0].x + room.racks[0].w / 2 - 4,
      isMobile ? room.py - 5 : room.y,
      8,
      isMobile ? 5 : 12,
    );
    addItem(3, room.racks[2].x + room.racks[2].w / 2 - 4, floorY - (isMobile ? 58 : 57));
  }
  if (index === 4) {
    room.flowers = [];
    const count = 5;
    const gap = Math.min(24, (space - 8) / count);
    const left = middle - (gap * count) / 2;
    for (let step = 0; step < count; step++) {
      const px = left + step * gap + gap / 2 - 6;
      rect(ctx, '#c0582f', px, floorY - 8, 12, 8);
      rect(ctx, '#e07b45', px - 1, floorY - 9, 14, 3);
      room.flowers.push({
        x: px + 6,
        h: [10, 16, 12, 20, 14][step],
        c: ['#ea6f93', '#ffd447', '#d8412f', '#fff', '#e8622c'][step],
        v: 0,
        s: 0,
      });
    }
    addItem(4, left + 3 * gap + gap / 2 - 3, floorY - 52);
  }
  if (index === 5) {
    room.stumps = [];
    const count = 4;
    const gap = space / count;
    for (let step = 0; step < count; step++) {
      const px = Math.round(startX + step * gap + gap / 2 - 8);
      room.stumps.push({ x: px, grown: step === 0 ? 1 : 0 });
      addPlatform(px + 1, floorY - 7, 14, { stump: step });
    }
    addItem(5, startX + gap * 2.5 - 4, floorY - 34);
  }
}
