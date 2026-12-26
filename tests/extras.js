//plays with the hidden stuff in crochet and plants, once with a mouse and once with a thumb
const { devices } = require('playwright');
const { openBrowser, openSite, finish } = require('./tools');

const problems = [];

async function start(browser, theme, kind) {
  const settings = {
    mouse: { viewport: { width: 1280, height: 800 } },
    thumb: devices['iPhone 13'],
    //for people who turned animations off
    still: { viewport: { width: 800, height: 900 }, reducedMotion: 'reduce' },
  };
  const context = await browser.newContext(settings[kind]);
  const page = await context.newPage();
  const problem = (text) => problems.push(`${theme} with ${kind}: ${text}`);
  page.on('pageerror', (error) => problem('crashed: ' + error));
  page.setDefaultTimeout(12000);
  await openSite(page, theme);
  await page.waitForTimeout(1200);
  const thumb = kind === 'thumb';
  return {
    page,
    problem,
    press: (selector) => (thumb ? page.tap(selector) : page.click(selector)),
    //presses a spot inside something, x and y go from 0 to 1
    pressAt: async (selector, x, y) => {
      const box = await page.locator(selector).boundingBox();
      const spot = [box.x + box.width * x, box.y + box.height * y];
      await (thumb ? page.touchscreen.tap(...spot) : page.mouse.click(...spot));
    },
    //the colour of one dot on a canvas
    dot: (selector, x, y) =>
      page.evaluate(
        ([s, a, b]) => {
          const canvas = document.querySelector(s);
          const ctx = canvas.getContext('2d');
          return [...ctx.getImageData(canvas.width * a, canvas.height * b, 1, 1).data].join();
        },
        [selector, x, y],
      ),
    picture: (selector) => page.evaluate((s) => document.querySelector(s).toDataURL(), selector),
  };
}

async function tryCrochet(browser, kind) {
  const { page, problem, press, pressAt, dot, picture } = await start(browser, 'crochet', kind);
  const toEnd = () =>
    page.evaluate(() => document.querySelector('#pull').scrollIntoView({ block: 'center' }));
  await toEnd();
  await page.waitForSelector('#pull.ready');
  await toEnd();
  const heightBefore = await page.evaluate(() => document.querySelector('.scarf').offsetHeight);
  await press('#pull');
  await page.waitForSelector('#maker:not([hidden])');
  await page.waitForTimeout(kind === 'still' ? 100 : 900);
  if ((await page.evaluate(() => document.querySelector('.scarf').offsetHeight)) >= heightBefore) {
    problem('scarf didnt get shorter');
  }
  const swatchTop = await page.evaluate(
    () => document.querySelector('#chart').getBoundingClientRect().top,
  );
  const barBottom = await page.evaluate(
    () => document.querySelector('#bar').getBoundingClientRect().bottom,
  );
  if (swatchTop < barBottom) {
    problem('swatch opened behind the top bar');
  }

  const before = await dot('#chart', 0.31, 0.31);
  await press('#yarns button:nth-child(3)');
  await pressAt('#chart', 0.31, 0.31);
  if ((await dot('#chart', 0.31, 0.31)) === before) {
    problem('drawing on the swatch did nothing');
  }
  const drawn = await picture('#chart');
  await press('#crochetit');
  await page.waitForTimeout(kind === 'still' ? 200 : 6400);
  const crocheted = await picture('#chart');
  if (crocheted === drawn) {
    problem('the hook didnt crochet anything');
  }
  //it sews itself on after a second
  await page.waitForFunction(() => document.querySelector('#maker').hidden);
  await page.waitForTimeout(kind === 'still' ? 200 : 5000);
  const height = () => page.evaluate(() => document.querySelector('.scarf').offsetHeight);
  if ((await height()) <= heightBefore) {
    problem('the swatch didnt make the scarf longer');
  }
  await page.reload();
  await page.waitForTimeout(1200);
  if ((await page.textContent('#pull')) !== 'Pull it to make another') {
    problem('the swatch was gone after a refresh');
  }
  await toEnd();
  await page.waitForSelector('#pull.ready');
  await toEnd();
  await press('#pull');
  await page.waitForSelector('#maker:not([hidden])');
  await page.waitForTimeout(kind === 'still' ? 100 : 900);
  await press('#putback');
  await page.waitForFunction(
    (before) => Math.abs(document.querySelector('.scarf').offsetHeight - before) < 2,
    heightBefore,
  );

  await page.evaluate(() => scrollTo(0, 1e6));
  await page.waitForTimeout(1200);
  const floor = await picture('#ballfloor');
  await pressAt('#ballfloor', 0.5, 0.5);
  await page.waitForTimeout(500);
  if ((await picture('#ballfloor')) === floor) {
    problem('the ball didnt move');
  }
  await press('#windup');
  await page.waitForTimeout(1500);
  console.log('crochet with', kind, 'done');
}

//the scarf should only move when the mouse is on it, even after scrolling
async function tryRipple(browser) {
  const { page, problem } = await start(browser, 'crochet', 'mouse');
  await page.evaluate(() => {
    const top = document.querySelector('.scarf').getBoundingClientRect().top + scrollY;
    scrollTo({ top: top - 100, behavior: 'instant' });
  });
  await page.waitForTimeout(4500);
  const box = await page.locator('.scarf').boundingBox();
  const isMoving = () =>
    page.evaluate(async () => {
      const canvas = document.querySelector('#scarf');
      //only the strip right under the mouse, which is always 450 down
      const strip = 450 - 40 - canvas.getBoundingClientRect().top;
      const look = () =>
        canvas.getContext('2d').getImageData(0, strip, canvas.width, 80).data;
      const before = look();
      await new Promise((done) => setTimeout(done, 250));
      const changed = look().filter((value, i) => Math.abs(value - before[i]) > 12).length;
      //a few dots can still be settling down so it has to be more than that
      return changed / before.length > 0.04;
    });
  const check = async (where, x, wanted, scroll = 0) => {
    await page.mouse.move(x, 450, { steps: 4 });
    if (scroll) {
      await page.mouse.wheel(0, scroll);
    }
    await page.waitForTimeout(2200);
    if ((await isMoving()) !== wanted) {
      problem(`scarf ${wanted ? 'didnt ripple' : 'moved by itself'} with the mouse ${where}`);
    }
  };
  const onScarf = box.x + box.width / 2;
  const onWords = box.x + box.width + 150;
  await check('on the words', onWords, false);
  await check('on the scarf', onScarf, true);
  await check('on the scarf after scrolling', onScarf, true, 400);
  await check('back on the words', onWords, false);
  await check('on the words after scrolling', onWords, false, 300);
  console.log('scarf ripple done');
}

async function tryPlants(browser, kind) {
  const { page, problem, press, pressAt } = await start(browser, 'plants', kind);
  const count = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('garden') || '[]').length);
  await page.evaluate(() => scrollTo(0, 1e6));
  await page.waitForTimeout(400);
  //all in the same spot on purpose, they should move over for each other
  for (let i = 0; i < 4; i++) {
    await pressAt('#patch', 0.5, 0.8);
  }
  await press('#plantone');
  if ((await count()) !== 5) {
    problem(`planted 5 but got ${await count()}`);
  }
  const gaps = await page.evaluate(() => {
    const width = document.querySelector('#patch').clientWidth - 60;
    const spots = JSON.parse(localStorage.getItem('garden')).map((p) => p[0] * width);
    spots.sort((a, b) => a - b);
    return spots.slice(1).map((x, i) => x - spots[i]);
  });
  if (Math.min(...gaps) < 39) {
    problem('plants are growing on top of each other');
  }
  await page.reload();
  await page.waitForTimeout(800);
  if ((await count()) !== 5) {
    problem('garden didnt come back after a refresh');
  }
  //way more than can fit
  for (let i = 0; i < 40; i++) {
    await page.evaluate(() => document.querySelector('#plantone').click());
  }
  await page.waitForTimeout(kind === 'still' ? 200 : 5000);

  await press('.under [data-night]');
  await page.waitForTimeout(1100);
  const night = await page.evaluate(() => ({
    dark: getComputedStyle(document.body).backgroundColor,
    flies: [...document.querySelector('#flies').getContext('2d').getImageData(0, 0, 900, 900).data].some(Boolean),
    words: [...document.querySelectorAll('[data-night]')].map((b) => b.textContent.trim()),
  }));
  if (night.dark !== 'rgb(26, 44, 73)' || !night.flies) {
    problem(`night didnt work ${JSON.stringify(night)}`);
  }
  if (new Set(night.words).size !== 1) {
    problem('the two night buttons say different things');
  }
  if (kind !== 'still') {
    const frames = await page.evaluate(
      () =>
        new Promise((done) => {
          let n = 0;
          const from = performance.now();
          (function tick() {
            n++;
            performance.now() - from < 1000 ? requestAnimationFrame(tick) : done(n);
          })();
        }),
    );
    console.log('full garden at night with', kind, 'runs at', frames, 'frames a second');
  }
  await press('.under [data-night]');
  await press('#digup');
  if ((await count()) !== 0) {
    problem('dig it all up left something behind');
  }
  console.log('plants with', kind, 'done');
}

(async () => {
  const browser = await openBrowser();
  const jobs = ['mouse', 'thumb', 'still'].flatMap((kind) => [
    tryCrochet(browser, kind),
    tryPlants(browser, kind),
  ]);
  jobs.push(tryRipple(browser));
  for (const job of await Promise.allSettled(jobs)) {
    if (job.status === 'rejected') {
      problems.push(String(job.reason).slice(0, 400));
    }
  }
  await browser.close();
  finish('extras', problems);
})();
