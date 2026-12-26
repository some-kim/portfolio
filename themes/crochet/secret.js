//the game character peeks out from behind the scarf once its long enough to hide behind
const hoodie = document.createElement('i');
hoodie.className = 'look look-game';
const hoodieButton = addSecret('crochet', scarfBox, hoodie);
const HIDING_ROW = 3 * (BAND_ROWS + 2);

if (hoodieButton) {
  //goes before the scarf so the scarf covers half of it
  scarfBox.prepend(hoodieButton);
  hoodieButton.classList.add('peek');
}

function updateHoodie() {
  if (hoodieButton) {
    hoodieButton.style.top = (HIDING_ROW - 6) * scarf.stitchH + 'px';
    hoodieButton.classList.toggle('out', rowsDone > HIDING_ROW + 4);
  }
}
