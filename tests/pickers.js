//checks the theme pictures in the intro and the button at the end of the page
//also makes sure there is no email anywhere on the site
const { openBrowser, openSite, finish } = require('./tools');

const WIDTHS = [1280, 700, 390, 375, 360, 320];
//the order the end button goes in, starting from the game
const LOOP = ['circuits', 'crochet', 'plants', 'game'];
const problems = [];

//this part runs inside the page
function lookAtThePage() {
  const bar = document.querySelector('#themes');
  const pictures = [...document.querySelectorAll('.look:not(.secret *)')];
  return {
    theme: document.body.dataset.theme,
    focused: document.activeElement.dataset.theme,
    scrolled: scrollY,
    picturesLoaded: pictures.every((e) => getComputedStyle(e).backgroundImage.startsWith('url')),
    pictureCount: pictures.length,
    barFits: bar.scrollWidth <= bar.clientWidth,
    email: /mailto:|[\w.]+@[\w.]+\.(com|edu)/.test(document.documentElement.innerHTML),
  };
}

//this fixes something invisible sitting on a link so you cant click it, runs inside the page
async function findBlockedLinks() {
  const blocked = [];
  for (const link of document.querySelectorAll('#site .go a, footer > a, .looks button, .next-look')) {
    link.scrollIntoView({ block: 'center', behavior: 'instant' });
    //this fixes checking before the scarf slides into place
    await new Promise((done) => setTimeout(done, 150));
    const box = link.getBoundingClientRect();
    for (const part of [0.05, 0.5, 0.95]) {
      const onTop = document.elementFromPoint(box.left + box.width * part, box.top + box.height / 2);
      if (!link.contains(onTop)) {
        blocked.push(link.textContent);
        break;
      }
    }
  }
  scrollTo(0, 0);
  return blocked;
}

async function tryPickers(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  const problem = (text) => problems.push(`${width}: ${text}`);
  page.on('pageerror', (error) => problem('crashed: ' + error));
  page.setDefaultTimeout(5000);
  await openSite(page, 'game');
  await page.waitForTimeout(800);

  for (const theme of LOOP) {
    await page.locator(`.looks [data-theme=${theme}]`).click();
    await page.waitForTimeout(700);
    const now = await page.evaluate(lookAtThePage);
    if (now.theme !== theme) problem(`intro picture opened ${now.theme} instead of ${theme}`);
    if (now.focused !== theme) problem(`${theme} lost the keyboard spot`);
    //four in the bar, four in the intro, one at the end and four small ones in each of the two found lists
    if (!now.picturesLoaded || now.pictureCount !== 17) problem(`${theme} is missing pictures`);
    if (!now.barFits) problem(`${theme} bar is too wide`);
    if (now.email) problem(`${theme} shows an email`);
    const blocked = await page.evaluate(findBlockedLinks);
    if (blocked.length) problem(`${theme} has something on top of ${blocked}`);
  }

  for (const theme of LOOP) {
    await page.locator('.next-look').click();
    await page.waitForTimeout(700);
    const now = await page.evaluate(lookAtThePage);
    if (now.theme !== theme) problem(`end button opened ${now.theme} instead of ${theme}`);
    if (now.scrolled !== 0) problem(`end button didnt go to the top of ${theme}`);
  }
  console.log(width, 'tried every picker');
}

(async () => {
  const browser = await openBrowser();
  const jobs = await Promise.allSettled(WIDTHS.map((width) => tryPickers(browser, width)));
  jobs
    .filter((job) => job.status === 'rejected')
    .forEach((job) => problems.push(String(job.reason).slice(0, 400)));
  await browser.close();
  finish('pickers', problems);
})();
