//small helpers the tests share
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const SITE = path.join(__dirname, '..', 'index.html');

exports.openBrowser = () => chromium.launch();

exports.openSite = (page, theme) =>
  page.goto('file://' + SITE + (theme ? '?theme=' + theme : ''));

//opens a copy of the site where the tests can see inside the game
//the real index.html never gets this
exports.openGame = async (page, theme) => {
  const hook = "const solidColour = '#1d2433';";
  const inside = `window.game = () => ({
    pixelSize, letters, doors, items, platforms, rooms, floors, ladders, player, keys,
    foundItems, cityLife, buildingX, roofY, step, floorAt, startPlaying,
    follow: () => (cameraFollows = true),
  });\n`;
  const site = fs.readFileSync(SITE, 'utf8');
  if (site.split(hook).length !== 2) {
    throw new Error('couldnt find the spot to look inside the game, did solidColour change?');
  }
  await page.unrouteAll();
  await page.route('http://test.local/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: site.replace(hook, () => inside + hook) }),
  );
  await page.goto('http://test.local/?theme=' + theme);
};

//prints what went wrong and makes npm test fail if anything did
exports.finish = (name, problems) => {
  problems.forEach((problem) => console.log('PROBLEM', problem));
  console.log(problems.length ? `${name} found ${problems.length} problems` : `${name} is all good`);
  process.exitCode = problems.length ? 1 : 0;
};
