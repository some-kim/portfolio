//a sunflower from the plants theme growing on the roof
const SUNFLOWER = makeSprite([
  '..y.y.y..',
  '.yyyyyyy.',
  'yyYTTTYyy',
  '.yTTtTTy.',
  'yyTtTtTyy',
  '.yTTtTTy.',
  'yyYTTTYyy',
  '.yyyyyyy.',
  '..y.g.y..',
  '....g....',
  '.gg.g....',
  '..ggg.gg.',
  '....ggg..',
  '....g....',
  '....g....',
  '....g....',
]);
const flowerButton = addSecret('game', world, SUNFLOWER);

//stands next to the name, if there is no room it grows out of the top of a letter
function placeSunflower() {
  if (!flowerButton) {
    return;
  }
  const nameLeft = Math.min(...letters.map((block) => block.x));
  const nameTop = Math.min(...letters.map((block) => block.y));
  const from = buildingX + 16;
  let x = Math.round((from + nameLeft - 5 - 9) / 2);
  let y = roofY - 16;
  if (nameLeft - 5 - 9 < from) {
    const middle = buildingX + buildingWidth * 0.55;
    const block = letters
      .filter((b) => b.y === nameTop)
      .reduce((a, b) => (Math.abs(a.x - middle) < Math.abs(b.x - middle) ? a : b));
    x = Math.round(block.x + block.s / 2 - 4.5);
    y = nameTop - 16;
  }
  Object.assign(flowerButton.style, {
    left: x * pixelSize + 'px',
    top: y * pixelSize + 'px',
    width: 9 * pixelSize + 'px',
    height: 16 * pixelSize + 'px',
  });
}
