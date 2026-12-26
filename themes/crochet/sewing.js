//sews your finished swatch onto the end of the scarf
const THREAD = '#e9a92f';

const sewnColour = (row, col) => {
  const square = sewn[Math.floor((row - 2) / 2)];
  return square ? square[Math.floor(col / 2)] : '#7a2243';
};

const swatchSlide = () =>
  sewing ? (1 - easeOut(clamp(sewProgress / 0.35))) * scarf.stitchH * 12 : 0;

//big slanted stitches over the gap with a needle in front while its still sewing
function drawSeam(ctx, y) {
  const { stitchW, stitchH } = scarf;
  const count = COLS / 2;
  const reached = clamp((sewProgress - 0.35) / 0.6) * count;
  for (let i = 0; i < reached; i++) {
    const x = (i * 2 + 0.7) * stitchW;
    drawYarn(ctx, x, y + stitchH * 1.5, x + stitchW, y - stitchH * 0.3, stitchW * 0.36, THREAD);
  }
  if (sewing && reached > 0 && reached < count) {
    const x = (reached * 2 + 1.4) * stitchW;
    const bob = Math.sin(reached * 6.28) * stitchH;
    ctx.save();
    ctx.translate(x, y + stitchH * 0.5 + bob);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#c9ced6';
    ctx.strokeStyle = '#6d7683';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(stitchW * 5, 0);
    ctx.quadraticCurveTo(0, -stitchW * 0.6, -stitchW, 0);
    ctx.quadraticCurveTo(0, stitchW * 0.6, stitchW * 5, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

async function sewSwatch() {
  sewing = true;
  sewProgress = 0;
  sewn = pattern.map((cells) => [...cells]);
  try {
    localStorage.setItem('swatch', JSON.stringify(sewn));
  } catch {}
  rowsGone = 0;
  scarf.rows = totalRows();
  rowsDone = rowsWanted = scarf.rows;
  maker.hidden = true;
  pullButton.hidden = false;
  nameButton();
  setScarfHeight();
  scarfBox.scrollIntoView({ block: 'end', behavior: reducedMotion ? 'instant' : 'smooth' });
  await tween(reducedMotion ? 1 : 4600, (progress) => (sewProgress = progress));
  sewing = false;
  pullButton.focus({ preventScroll: true });
}

function forgetSwatch() {
  sewn = null;
  nameButton();
  try {
    localStorage.removeItem('swatch');
  } catch {}
}

function nameButton() {
  pullButton.textContent = sewn ? 'Pull it to make another' : 'Pull the loose yarn';
}

//puts back the one you made last time, anything that isnt a real pattern gets ignored
try {
  const saved = JSON.parse(localStorage.getItem('swatch'));
  const colours = YARNS.map(([, colour]) => colour);
  const isPattern =
    saved?.length === CHART_ROWS &&
    saved.every((cells) => cells.length === CHART_COLS && cells.every((c) => colours.includes(c)));
  if (isPattern) {
    sewn = saved;
    saved.forEach((cells, row) => (pattern[row] = [...cells]));
    nameButton();
  }
} catch {}
