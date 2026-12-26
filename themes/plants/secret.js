//a chip from the circuits theme buried in the dirt with its light still on
const [chipCanvas, chipInk] = makeCanvas(140, 120);

function drawBuriedChip() {
  const ctx = chipInk;
  ctx.scale(2, 2);
  ctx.fillStyle = '#b9bfc4';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(4, 14 + i * 10, 62, 4);
  }
  ctx.fillStyle = '#17191d';
  ctx.strokeStyle = '#7d858c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(12, 6, 46, 48, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2bd1d';
  [26, 33, 40].forEach((y, i) => ctx.fillRect(20, y, [26, 18, 22][i], 3));
}

drawBuriedChip();
const chipButton = addSecret('plants', $('.soil'), chipCanvas);

//looks for a spot in the dirt with no roots or words, this fixes the chip sitting on top of them on phones
function placeChip() {
  const { w: width, h: height, all } = roots;
  const points = all.flatMap((root) => root.p);
  const corner = rootCanvas.getBoundingClientRect();
  const words = $$('.soil h2, .soil h3, .soil p').map((e) => e.getBoundingClientRect());
  const onWords = (x, y) =>
    words.some(
      (box) =>
        x + 40 > box.left - corner.left &&
        x - 40 < box.right - corner.left &&
        y + 40 > box.top - corner.top &&
        y - 40 < box.bottom - corner.top,
    );
  let best = null;
  for (let y = 34; y <= height - 34; y += 12) {
    for (let x = width - 40; x >= 40; x -= 12) {
      if (onWords(x, y)) {
        continue;
      }
      const room = Math.min(60, ...points.map((p) => Math.hypot(p[0] - x, p[1] - y)));
      if (!best || room > best.room) {
        best = { x, y, room };
      }
    }
  }
  chipButton.hidden = !best;
  if (!best) {
    return;
  }
  chipButton.style.left = rootCanvas.offsetLeft + best.x - 28 + 'px';
  chipButton.style.top = rootCanvas.offsetTop + best.y - 24 + 'px';
}

if (chipButton) {
  chipButton.classList.add('buried');
  placeChip();
  //the words move once the real font shows up
  document.fonts.ready.then(placeChip);
  addEventListener('resize', placeChip);
}
