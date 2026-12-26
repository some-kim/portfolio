//a piece of yarn from the crochet theme that got tangled in the wires
const yarnCanvas = document.createElement('canvas');
yarnCanvas.width = 240;
yarnCanvas.height = 104;

function drawTangle() {
  const ctx = yarnCanvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.lineCap = ctx.lineJoin = 'round';
  const strand = new Path2D(
    'M4 40C18 8 34 6 42 22S30 50 24 34 46 4 62 14 74 46 58 44 52 18 72 12s30 12 18 26-26 2-12-10 28-8 38 8',
  );
  for (const [colour, width, dash] of [
    ['#5e1a38', 6.5, []],
    ['#a3325f', 5, []],
    ['#d1668f', 2, [2, 4]],
  ]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = dash.length ? 'butt' : 'round';
    ctx.setLineDash(dash);
    ctx.stroke(strand);
  }
}

drawTangle();
const yarnButton = addSecret('circuits', $('#highlights'), yarnCanvas);
if (yarnButton) {
  yarnButton.classList.add('tangle');
}
