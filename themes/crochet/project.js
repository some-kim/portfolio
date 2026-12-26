//opening a project lifts its piece off the scarf and flies it to the project page
//this replaced the old full screen stitch transition
$$('.panel').forEach((p) => {
  const c = document.createElement('canvas');
  c.className = 'swatch';
  c.setAttribute('aria-hidden', 'true');
  $('.cols', p).prepend(c);
});

const pictures = {};

function projectPicture(index) {
  if (pictures[index]) {
    return pictures[index];
  }
  const stitchW = 15;
  const stitchH = 12;
  const canvas = document.createElement('canvas');
  canvas.width = (COLS + 1) * stitchW;
  canvas.height = BAND_ROWS * stitchH + 8;
  const ctx = canvas.getContext('2d');
  for (let row = 0; row < BAND_ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      placeStitch(
        ctx,
        (col + 0.35 + (row % 2 ? 0.25 : -0.1)) * stitchW,
        row * stitchH,
        stitchW,
        stitchH,
        charts[index].colours[charts[index].grid[row][col]],
        stitchVariant(row, col),
      );
    }
  }
  return (pictures[index] = canvas);
}

//cuts the picture into strips and wiggles them so it moves like fabric
function drawCloth(ctx, image, left, top, width, height, wave, phase) {
  const STRIPS = 40;
  const stripH = image.height / STRIPS;
  for (let strip = 0; strip < STRIPS; strip++) {
    const along = strip / STRIPS;
    const o = Math.sin(along * 7 + phase) * wave * (0.25 + along);
    const z = 1 + ((Math.cos(along * 7 + phase) * wave) / width) * 0.55;
    ctx.drawImage(
      image,
      0,
      strip * stripH,
      image.width,
      stripH + 1,
      left + o + (width * (1 - z)) / 2,
      top + along * height,
      width * z,
      height / STRIPS + 1,
    );
  }
  if (wave > 2) {
    for (let strip = 0; strip < STRIPS; strip++) {
      const along = strip / STRIPS;
      const g = Math.cos(along * 7 + phase);
      ctx.fillStyle = g > 0 ? `rgba(255,255,255,${g * 0.1})` : `rgba(30,5,25,${-g * 0.2})`;
      const o = Math.sin(along * 7 + phase) * wave * (0.25 + along);
      ctx.fillRect(left + o, top + along * height, width, height / STRIPS + 1);
    }
  }
}

//open flies it out, closing runs the same thing backwards
async function flyPicture(index, open, swap) {
  if (busy) {
    return;
  }
  const panel = $('#p-' + projectIds[index]);
  const site = $('#site');
  const swatch = $('.swatch', panel);
  const paintSwatch = () => {
    const [ctx, width, height] = fitCanvas(swatch);
    ctx.drawImage(projectPicture(index), 0, 0, width, height);
  };
  if (reducedMotion) {
    swap();
    if (open) {
      paintSwatch();
    }
    return;
  }
  busy = true;
  const box = scarfBox.getBoundingClientRect();
  const onScarf = {
    left: box.left,
    top: box.top + index * (BAND_ROWS + 2) * scarf.stitchH,
    width: scarf.width,
    height: BAND_ROWS * scarf.stitchH,
  };
  panel.style.visibility = 'hidden';
  panel.classList.add('open');
  panel.scrollTop = 0;
  const swatchBox = swatch.getBoundingClientRect();
  const onPage = {
    left: swatchBox.left,
    top: swatchBox.top,
    width: swatchBox.width,
    height: swatchBox.height,
  };
  paintSwatch();
  const image = projectPicture(index);
  const canvas = $('#wipe');
  canvas.style.display = 'block';
  const [ctx, width, height] = fitCanvas(canvas);
  const [from, to] = open ? [onScarf, onPage] : [onPage, onScarf];
  panel.style.visibility = '';
  const pageText = $$('.cols>*:not(.swatch),.close', panel);
  swatch.style.opacity = 0;
  panel.style.background = 'transparent';
  if (open) {
    pageText.forEach((element) => (element.style.opacity = 0));
  }
  await tween(720, (progress) => {
    const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
    const lift = Math.sin(progress * 3.142);
    const between = (side) => from[side] + (to[side] - from[side]) * eased;
    ctx.clearRect(0, 0, width, height);
    const grow = 1 + lift * 0.09;
    const W = between('width') * grow;
    const H = between('height') * grow;
    const X = between('left') - (W - between('width')) / 2;
    const Y = between('top') - (H - between('height')) / 2 - lift * 46;
    ctx.save();
    ctx.filter = 'blur(16px)';
    ctx.fillStyle = `rgba(40,10,35,${lift * 0.3})`;
    ctx.fillRect(X + lift * 18, Y + lift * 40, W, H);
    ctx.restore();
    drawCloth(ctx, image, X, Y, W, H, lift * W * 0.055, progress * 9);
    const s = open ? progress : 1 - progress;
    site.style.opacity = clamp(1 - s * 2.4);
    pageText.forEach((element, order) => {
      const shown = easeOut(clamp((s - 0.5 - order * 0.07) * 2.6));
      element.style.opacity = shown;
      element.style.transform = `translateY(${(1 - shown) * 22}px)`;
    });
  });
  swap();
  swatch.style.opacity = '';
  panel.style.background = '';
  pageText.forEach((element) => {
    element.style.opacity = '';
    element.style.transform = '';
  });
  site.style.opacity = '';
  canvas.style.display = 'none';
  busy = false;
}

//crochet has its own open and close so these replace the ones in shared/helpers.js
openProject = function (id, from) {
  const i = projectIds.indexOf(id);
  flyPicture(i, true, () => {
    lastFocused = from;
    $('#site').inert = true;
    document.body.style.overflow = 'hidden';
    const p = $('#p-' + id);
    p.classList.add('open');
    $('.close', p).focus({ preventScroll: true });
  });
};

closeProject = function () {
  const p = $('.panel.open');
  if (!p) {
    return;
  }
  flyPicture(projectIds.indexOf(p.id.slice(2)), false, () => {
    p.classList.remove('open');
    $('#site').inert = false;
    document.body.style.overflow = '';
    if (lastFocused) {
      lastFocused.focus({ preventScroll: true });
    }
  });
};
