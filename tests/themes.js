//switches through every theme and checks you stay on the same section, projects open and close,
//and the theme is still there after a refresh
//then it hovers, draws, flips and clicks everything to make sure nothing crashes
const { openBrowser, openSite, finish } = require('./tools');

const SCREENS = [
  { width: 1440, height: 900, reducedMotion: 'no-preference' },
  { width: 390, height: 844, reducedMotion: 'no-preference' },
  { width: 320, height: 640, reducedMotion: 'reduce' },
];
const SECTIONS = ['highlights', 'experience', 'projects', 'leadership', 'skills', 'contact'];
const problems = [];

const goToLeadership = (page) =>
  page.evaluate(() => {
    const section = document.querySelector('[data-sec=leadership]');
    scrollTo(0, section.getBoundingClientRect().top + scrollY - 70);
  });

const framesPerSecond = (page) =>
  page.evaluate(
    () =>
      new Promise((done) => {
        let count = 0;
        const start = performance.now();
        (function tick() {
          count++;
          if (performance.now() - start < 1500) {
            requestAnimationFrame(tick);
          } else {
            done(Math.round(count / 1.5));
          }
        })();
      }),
  );

async function switchThemes(browser, { width, height, reducedMotion }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion });
  const page = await context.newPage();
  const problem = (text) => problems.push(`${width}: ${text}`);
  const still = reducedMotion === 'reduce';
  page.on('pageerror', (error) => problem('crashed: ' + error));
  await openSite(page);
  await page.waitForTimeout(1500);

  for (const theme of ['plants', 'crochet', 'circuits', 'game']) {
    await goToLeadership(page);
    await page.waitForTimeout(300);
    await page.locator(`#themes [data-theme=${theme}]`).click();
    //this fixes the test measuring too early on a busy computer, the cover hides when the switch is done
    await page.waitForFunction(
      (id) =>
        document.body.dataset.theme === id &&
        getComputedStyle(document.querySelector('#cover')).display === 'none',
      theme,
    );
    await page.waitForTimeout(still ? 900 : 500);
    const now = await page.evaluate(() => ({
      theme: document.body.dataset.theme,
      top: document.querySelector('[data-sec=leadership]').getBoundingClientRect().top,
      pressed: document.querySelector('#themes [aria-pressed=true]').dataset.theme,
    }));
    if (now.theme !== theme || now.pressed !== theme) {
      problem(`${theme} didnt turn on`);
    }
    if (now.top < -20 || now.top > 200) {
      problem(`${theme} lost your spot, off by ${now.top}`);
    }

    await page.locator('[data-open]').nth(3).click();
    await page.waitForTimeout(still ? 300 : 1700);
    const opened = await page.evaluate(
      () => document.querySelector('.panel.open h2')?.textContent,
    );
    if (opened !== 'Load Balancing Simulator') {
      problem(`${theme} opened ${opened}`);
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(still ? 300 : 1500);
    const closed = await page.evaluate(
      () => !document.querySelector('.panel.open') && !document.querySelector('#site').inert,
    );
    if (!closed) {
      problem(`${theme} project didnt close`);
    }
  }

  const frames = await framesPerSecond(page);
  await page.reload();
  await page.waitForTimeout(700);
  const remembered = await page.evaluate(() => document.body.dataset.theme);
  if (remembered !== 'game') {
    problem(`refresh went to ${remembered}`);
  }
  console.log(width, 'themes switched,', frames, 'frames a second');
}

async function flipTheBoard(page, problem) {
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator('#front .power').click();
  await page.waitForTimeout(2200);
  await page.locator('#clear').click();
  const lights = await page.locator('#matrix').boundingBox();
  await page.mouse.move(lights.x + 40, lights.y + 40);
  await page.mouse.down();
  await page.mouse.move(lights.x + 200, lights.y + 90, { steps: 6 });
  await page.mouse.up();
  await page.locator('#glider').click();
  await page.waitForTimeout(400);
  await page.locator('#back .power').click();
  await page.waitForTimeout(1700);
  if (await page.evaluate(() => document.querySelector('#front').inert)) {
    problem('board didnt flip back');
  }
}

async function pressGameKeys(page) {
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator('#snd').click();
  await page.locator('#play').click();
  for (const key of ['ArrowRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft']) {
    await page.keyboard.down(key);
    await page.waitForTimeout(350);
    await page.keyboard.up(key);
  }
}

async function tryEverything(browser, theme) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const problem = (text) => problems.push(`${theme}: ${text}`);
  page.on('pageerror', (error) => problem('crashed: ' + error));
  page.setDefaultTimeout(5000);
  await openSite(page, theme);
  await page.waitForTimeout(1200);

  for (const section of SECTIONS) {
    await page.locator(`#bar nav a[href="#${section}"]`).click();
    await page.waitForTimeout(200);
    const top = await page.evaluate(
      (id) => document.getElementById(id).getBoundingClientRect().top,
      section,
    );
    if (top < -120 || top > 800) {
      problem(`link to ${section} went to the wrong place`);
    }
  }
  const blanks = await page.evaluate(() => document.body.innerText.match(/{{|}}|undefined|NaN/g));
  if (blanks) {
    problem(`unfinished text ${blanks}`);
  }

  for (let i = 0; i < 6; i++) {
    const project = page.locator('[data-open]').nth(i);
    await project.scrollIntoViewIfNeeded();
    await project.hover({ force: true });
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(250);
  }
  if (theme === 'circuits') {
    await flipTheBoard(page, problem);
  }
  if (theme === 'game') {
    await pressGameKeys(page);
  }
  //resizing redraws everything so its a good way to catch crashes
  await page.setViewportSize({ width: 700, height: 800 });
  await page.waitForTimeout(500);
  console.log(theme, 'clicked everything');
}

(async () => {
  const browser = await openBrowser();
  const jobs = [
    ...SCREENS.map((screen) => switchThemes(browser, screen)),
    ...['game', 'circuits', 'crochet', 'plants'].map((theme) => tryEverything(browser, theme)),
  ];
  for (const job of await Promise.allSettled(jobs)) {
    if (job.status === 'rejected') {
      problems.push(String(job.reason).slice(0, 400));
    }
  }
  await browser.close();
  finish('themes', problems);
})();
