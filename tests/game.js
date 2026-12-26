//a bot plays the whole game to prove every ladder works and every item can be reached
const { openBrowser, openGame, finish } = require('./tools');

const SIZES = [
  [1440, 900],
  [390, 844],
  [320, 640],
  [560, 740],
  [834, 900],
];

//this part runs inside the page
function play() {
  const g = game();
  const { player, keys, step } = g;
  g.startPlaying();

  const letGo = () => Object.keys(keys).forEach((key) => (keys[key] = false));
  const place = (spot) => Object.assign(player, { vx: 0, vy: 0, ladder: null, hurt: 0 }, spot);
  const walkTo = (x) => {
    for (let i = 0; i < 900 && Math.abs(player.x - x) > 3; i++) {
      letGo();
      keys[player.x < x ? 'right' : 'left'] = true;
      if (player.hurt === 0 && i % 50 === 0 && g.floorAt(player.y - 1) >= 0) {
        player.jumpBuffer = 8;
      }
      step();
    }
    letGo();
    for (let i = 0; i < 40; i++) {
      step();
    }
  };
  const climb = (ladder, key, goalY) => {
    const arrived = () => Math.abs(player.y - goalY) < 2;
    for (let tries = 0; tries < 4 && !arrived(); tries++) {
      walkTo(ladder.x + 6);
      keys[key] = true;
      for (let i = 0; i < 260 && !arrived(); i++) {
        step();
      }
      letGo();
      step();
    }
    return arrived();
  };

  //every ladder from the roof to the bottom and then back up
  place({ x: g.buildingX + 30, y: g.roofY });
  const down = g.ladders.filter((ladder) => climb(ladder, 'down', ladder.bottom)).length;
  const up = [...g.ladders].reverse().filter((ladder) => climb(ladder, 'up', ladder.y)).length;

  //same random numbers every run so if it fails you can see it fail again
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const missed = [];
  for (let i = 0; i < 6; i++) {
    const room = g.rooms[i];
    place({ x: g.ladders[i + 2].x + 6, y: room.floorY });
    //the paintbrush only shows up after you stand on the button for a while
    if (i === 1) {
      walkTo(room.buttonX + 8);
      for (let k = 0; k < 400 && room.progress < 1; k++) {
        step();
      }
    }
    for (let n = 0; n < 9000 && !g.foundItems.has(i); n++) {
      const item = g.items.find((other) => other.i === i);
      if (!item) {
        break;
      }
      if (n % 14 === 0) {
        letGo();
        const toTheRight = item.x + 4 > player.x;
        if (random() < 0.62) {
          keys[toTheRight ? 'right' : 'left'] = true;
        } else if (random() < 0.6) {
          keys[toTheRight ? 'left' : 'right'] = true;
        }
        keys.up = random() < 0.6;
        if (keys.up) {
          player.jumpBuffer = 8;
        }
      }
      keys.down = false;
      player.ladder = null;
      step();
    }
    letGo();
    if (!g.foundItems.has(i)) {
      missed.push(i);
    }
  }

  //drop onto a server to turn on the sharing
  const server = g.rooms[3];
  const rack = server.racks[0];
  place({ x: rack.x + rack.w / 2, y: server.floorY - rack.h - 30, ground: false });
  for (let i = 0; i < 60; i++) {
    step();
  }

  //leave the player at the PromptForward door for the next part
  place({ x: g.doors[1].x + 7, y: g.rooms[1].floorY, ground: true });
  g.follow();
  return {
    ladders: g.ladders.length,
    down,
    up,
    missed,
    sharing: Boolean(g.rooms[3].on),
    city: Boolean(g.cityLife.c),
  };
}

async function playAt(browser, [width, height], problem) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (error) => problem('crashed: ' + error));
  await openGame(page, 'game');
  await page.waitForTimeout(600);

  const result = await page.evaluate(play);
  if (result.down !== result.ladders || result.up !== result.ladders) {
    problem(`ladders down ${result.down} up ${result.up} out of ${result.ladders}`);
  }
  if (result.missed.length) {
    problem(`couldnt reach items ${result.missed}`);
  }
  if (!result.sharing) {
    problem('servers never started sharing');
  }
  if (!result.city) {
    problem('winning didnt light up the city');
  }

  //walk through a door and come back out
  await page.waitForTimeout(700);
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(1300);
  const opened = await page.evaluate(() => document.querySelector('.panel.open h2')?.textContent);
  if (opened !== 'PromptForward') {
    problem(`door opened ${opened}`);
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1100);
  if (await page.evaluate(() => Boolean(document.querySelector('.panel.open')))) {
    problem('door didnt close');
  }

  //this fixes the test missing a crash that only happened when the climbing picture got drawn
  await page.evaluate(() => {
    const { player, ladders } = game();
    Object.assign(player, { x: ladders[3].x + 6, y: ladders[3].y, vx: 0, vy: 0, ladder: null });
  });
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(250);
  if (!(await page.evaluate(() => game().player.ladder))) {
    problem('didnt grab the ladder');
  }
  await page.keyboard.up('ArrowDown');
  console.log(width, 'found', 6 - result.missed.length, 'items and climbed', result.down, 'ladders');
}

(async () => {
  const browser = await openBrowser();
  const problems = [];
  await Promise.all(
    SIZES.map((size) => playAt(browser, size, (text) => problems.push(`${size[0]}: ${text}`))),
  );
  await browser.close();
  finish('game', problems);
})();
