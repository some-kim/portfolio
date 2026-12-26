//knits the name at the top
//we write the name really small and every pixel becomes a stitch
let nameCloth;

function buildName() {
  const canvas = $('#name');
  const fullWidth = canvas.getBoundingClientRect().width;
  const small = fullWidth < 700;
  const cols = small ? 62 : Math.min(190, Math.round(fullWidth / 7.6));
  const stitchW = fullWidth / cols;
  const stitchH = stitchW * 0.82;
  const lines = small ? ['Kimone', 'Walker'] : ['Kimone Walker'];
  const mask = document.createElement('canvas');
  const ctx = mask.getContext('2d');
  let fontSize = 100;
  ctx.font = `700 ${fontSize}px "Zilla Slab"`;
  const textWidth = Math.max(...lines.map((l) => ctx.measureText(l).width));
  fontSize *= (cols - 10) / textWidth;
  const lineHeight = (fontSize * 0.86) / 0.82;
  const rows = Math.round(lineHeight * lines.length + (small ? 14 : 18));
  mask.width = cols;
  mask.height = rows;
  ctx.font = `700 ${fontSize}px "Zilla Slab"`;
  ctx.save();
  ctx.scale(1, 1 / 0.82);
  lines.forEach((l, i) =>
    ctx.fillText(l, 5, (small ? 5.5 : 7) + fontSize * 0.72 + i * fontSize * 0.86),
  );
  ctx.restore();
  const pixels = ctx.getImageData(0, 0, cols, rows).data;
  const isLetter = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      isLetter.push(pixels[(row * cols + col) * 4 + 3] > 110);
    }
  }
  canvas.style.height = (rows + 0.6) * stitchH + 'px';
  const [nameCtx] = fitCanvas(canvas);
  nameCloth = { ctx: nameCtx, cols, rows, stitchW, stitchH, isLetter, done: 0 };
}

const NAME_COLOUR = '#f8e3b0';

function nameRowColour(row, rows) {
  if (row < 2 || row >= rows - 2) {
    return '#f0b429';
  }
  if (row < 3 || row >= rows - 3) {
    return '#3b1730';
  }
  return '#a3325f';
}

//goes back and forth like real crochet and only adds the new stitches
function knitName(progress) {
  const { ctx, cols, rows, stitchW, stitchH, isLetter } = nameCloth;
  const goal = Math.floor(progress * cols * rows);
  for (let i = nameCloth.done; i < goal; i++) {
    const row = Math.floor(i / cols);
    const k = i % cols;
    const col = row % 2 ? cols - 1 - k : k;
    placeStitch(
      ctx,
      (col + (row % 2 ? 0.25 : -0.25)) * stitchW,
      row * stitchH - stitchH * 0.15,
      stitchW,
      stitchH,
      isLetter[row * cols + col] ? NAME_COLOUR : nameRowColour(row, rows),
      stitchVariant(row, col),
    );
  }
  nameCloth.done = goal;
}
