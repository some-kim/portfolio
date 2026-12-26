//finds the four hidden things in every screen size and checks what you win
const { openBrowser, openSite, openGame, finish } = require('./tools');

const problems = [];
const SIZES = [
  [360, 740],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
];

async function hunt(browser, [width, height]) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: width < 800,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const problem = (text) => problems.push(`${width} wide: ${text}`);
  page.on('pageerror', (error) => problem('crashed: ' + error));
  for (const theme of ['circuits', 'crochet', 'plants', 'game']) {
    await openSite(page, theme);
    await page.waitForTimeout(700);
    await page.evaluate(() =>
      document.querySelector('.secret').scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    await page.waitForTimeout(900);
    //the hidden thing should never cover words, only look at words you can really see
    const covered = await page.evaluate(() => {
      const box = document.querySelector('.secret').getBoundingClientRect();
      const words = document.createTreeWalker(document.querySelector('#site'), NodeFilter.SHOW_TEXT);
      const hits = [];
      while (words.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(words.currentNode);
        for (const r of range.getClientRects()) {
          if (
            words.currentNode.data.trim() &&
            r.left < box.right &&
            r.right > box.left &&
            r.top < box.bottom &&
            r.bottom > box.top
          ) {
            hits.push(words.currentNode.data.trim().slice(0, 30));
          }
        }
      }
      if (box.right > document.documentElement.clientWidth || box.left < 0) {
        hits.push('the edge of the screen');
      }
      return hits;
    });
    if (covered.length) {
      problem(`secret in ${theme} covers ${covered}`);
    }
    //a real press so this fails if something is on top of it
    await (width < 800 ? page.tap('.secret') : page.click('.secret'));
    const found = await page.evaluate(() => JSON.parse(localStorage.getItem('secrets')));
    if (!found.includes(theme)) {
      problem(`pressing the secret in ${theme} did nothing`);
    }
  }
  if (!(await page.evaluate(() => document.documentElement.classList.contains('has-scarf')))) {
    problem('found all four but no scarf');
  }
  await context.close();
}

async function sitDown(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (error) => problems.push('crochet break crashed: ' + error));
  await openGame(page, 'game');
  await page.waitForTimeout(800);
  const idle = await page.evaluate(() => {
    const { step, player, keys, startPlaying } = window.game();
    startPlaying();
    for (let i = 0; i < 700; i++) {
      step();
    }
    const waited = player.idle;
    keys.right = true;
    step();
    keys.right = false;
    return [waited, player.idle];
  });
  if (idle[0] < 480 || idle[1] !== 0) {
    problems.push(`sitting down is broken, idle was ${idle}`);
  }
  await page.close();
}

(async () => {
  const browser = await openBrowser();
  const jobs = [...SIZES.map((size) => hunt(browser, size)), sitDown(browser)];
  for (const job of await Promise.allSettled(jobs)) {
    if (job.status === 'rejected') {
      problems.push(String(job.reason).slice(0, 400));
    }
  }
  await browser.close();
  finish('secrets', problems);
})();
