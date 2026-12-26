//looks for words on top of other words at 20 screen sizes, and for pages that scroll sideways
//in the game it also checks words against the name, doors, items, clouds and platforms
const { openBrowser, openGame, finish } = require('./tools');

const THEMES = ['game', 'circuits', 'crochet', 'plants'];
const SIZES = [
  [320, 640],
  [360, 740],
  [390, 844],
  [430, 932],
  [480, 800],
  [560, 740],
  [640, 800],
  [736, 900],
  [768, 1024],
  [820, 1180],
  [831, 900],
  [834, 900],
  [960, 700],
  [1024, 768],
  [1180, 820],
  [1280, 720],
  [1366, 768],
  [1536, 864],
  [1920, 1080],
  [2560, 1300],
];

//this part runs inside the page
function findOverlaps() {
  const found = [];
  const words =
    '#site p,#site h2,#site h3,#site li,#site b,#site .go a,#site .tag span,#site footer>a,#play,#snd,#site .lbl,.looks b,.looks span,.looks .look,.next-look span,.next-look .look,#site .btns button,#pull,#windup,.sky span';

  const boxOf = (element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const box = range.getBoundingClientRect();
    return {
      left: box.left + scrollX,
      top: box.top + scrollY,
      right: box.right + scrollX,
      bottom: box.bottom + scrollY,
    };
  };
  const touching = (a, b, slack) =>
    a.left < b.right - slack &&
    b.left < a.right - slack &&
    a.top < b.bottom - slack &&
    b.top < a.bottom - slack;

  const texts = [...document.querySelectorAll(words)]
    .filter((e) => !e.closest('#back') && e.offsetParent && !e.closest('.sr') && e.id !== 'say')
    .map((e) => [e, boxOf(e)])
    .filter(([, box]) => box.right - box.left > 2);

  texts.forEach(([a, boxA], i) => {
    for (const [b, boxB] of texts.slice(i + 1)) {
      if (!a.contains(b) && !b.contains(a) && touching(boxA, boxB, 3)) {
        found.push(a.textContent.slice(0, 22) + ' x ' + b.textContent.slice(0, 22));
      }
    }
  });

  if (window.game) {
    const { pixelSize, letters, doors, items, platforms, rooms } = game();
    const thing = (name, x, y, width, height) => [
      name,
      {
        left: x * pixelSize,
        top: y * pixelSize,
        right: (x + width) * pixelSize,
        bottom: (y + height) * pixelSize,
      },
    ];
    const robot = rooms[1];
    const props = platforms.filter((p) => !p.floor && !p.block);
    const clouds = document.querySelector('#world').clouds || [];
    const things = [
      ...letters.map((block) => thing('name', block.x, block.y, block.s, block.s)),
      ...doors.map((door) => thing('door', door.x, door.y, 14, 24)),
      ...items.map((item) => thing('item', item.x, item.y, 9, 9)),
      ...props.map((p) => thing('platform', p.x, p.y, p.w, 2)),
      ...clouds.map((cloud) => thing('cloud', ...cloud)),
      thing('easel', robot.targetX - 3, robot.floorY - 49, robot.attemptX - robot.targetX + 22, 30),
    ];
    for (const [e, box] of texts) {
      const hit = things.find(([, other]) => touching(box, other, 1));
      if (hit) {
        found.push(hit[0] + ' x ' + e.textContent.slice(0, 26));
      }
    }
  }

  const extra = document.documentElement.scrollWidth - innerWidth;
  if (extra > 0) {
    found.push(`scrolls sideways by ${extra}`);
  }
  return { found: [...new Set(found)], texts: texts.length };
}

(async () => {
  const browser = await openBrowser();
  const problems = [];
  await Promise.all(
    THEMES.map(async (theme) => {
      const page = await browser.newPage({ reducedMotion: 'reduce' });
      page.on('pageerror', (error) => problems.push(`${theme} crashed: ${error}`));
      for (const [width, height] of SIZES) {
        await page.setViewportSize({ width, height });
        await openGame(page, theme);
        await page.waitForTimeout(650);
        const { found, texts } = await page.evaluate(findOverlaps);
        //if there is barely any text then the page is broken and passing would mean nothing
        if (texts < 40) {
          problems.push(`${theme} at ${width} only had ${texts} pieces of text`);
        }
        found.forEach((text) => problems.push(`${theme} at ${width}: ${text}`));
        //the swatch only shows up after you pull the yarn so check that too
        if (theme === 'crochet') {
          await page.evaluate(() => document.querySelector('#pull').click());
          await page.waitForSelector('#maker:not([hidden])');
          const opened = await page.evaluate(findOverlaps);
          opened.found.forEach((text) => problems.push(`swatch at ${width}: ${text}`));
        }
      }
      console.log(theme, 'checked at', SIZES.length, 'sizes');
    }),
  );
  await browser.close();
  finish('overlap', problems);
})();
