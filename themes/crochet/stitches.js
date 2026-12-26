//draws one stitch, the name and the scarf are made of thousands of these

//makes a colour darker or lighter, 1 means no change
const shadeColour = (colour, amount) => {
  const value = parseInt(colour.slice(1), 16);
  return (
    'rgb(' +
    [value >> 16, (value >> 8) & 255, value & 255].map((channel) =>
      Math.round(clamp(channel * amount, 0, 255)),
    ) +
    ')'
  );
};

//one short piece of yarn with a shadow and little twists
function drawYarn(ctx, ax, ay, bx, by, width, colour) {
  const angle = Math.atan2(by - ay, bx - ax);
  const length = Math.hypot(bx - ax, by - ay);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = shadeColour(colour, 0.62);
  ctx.beginPath();
  ctx.ellipse(length / 2, width * 0.1, length / 2 + width * 0.22, width * 0.56, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(length / 2, -width * 0.03, length / 2 + width * 0.14, width * 0.45, 0, 0, 7);
  ctx.fill();
  ctx.lineWidth = Math.max(0.6, width * 0.1);
  for (let i = 0; i < Math.max(2, length / (width * 0.5)); i++) {
    const p = (i + 0.5) * width * 0.5;
    if (p > length) {
      break;
    }
    const e = width * 0.36 * Math.sqrt(Math.max(0, 1 - ((p - length / 2) / (length / 2)) ** 2));
    ctx.strokeStyle = i % 2 ? shadeColour(colour, 1.25) : shadeColour(colour, 0.76);
    ctx.beginPath();
    ctx.moveTo(p - width * 0.14, e);
    ctx.quadraticCurveTo(p, 0, p + width * 0.18, -e);
    ctx.stroke();
  }
  ctx.restore();
}

//this fixes the scarf being really slow, each stitch is drawn once and then copied
const stitchCache = {};

function makeStitch(width, height, colour, variant) {
  const cacheKey = [width, height, colour, variant].join();
  if (stitchCache[cacheKey]) {
    return stitchCache[cacheKey];
  }
  const density = Math.min(devicePixelRatio || 1, 2) * 1.5;
  const canvas = document.createElement('canvas');
  canvas.width = (width + 8) * density;
  canvas.height = (height * 1.5 + 8) * density;
  const ctx = canvas.getContext('2d');
  const random = seededRandom(variant * 91 + 17);
  const jitter = (n) => (random() - 0.5) * n;
  ctx.scale(density, density);
  ctx.translate(4, 4);
  colour = shadeColour(colour, 0.94 + variant * 0.04);
  const n = colour.match(/\d+/g).map((q) => (+q).toString(16).padStart(2, '0'));
  colour = '#' + n.join('');
  const thickness = Math.min(width * 0.34, height * 0.42);
  drawYarn(
    ctx,
    width * 0.2 + jitter(width * 0.06),
    height * 0.42,
    width * 0.42,
    height * 1.2 + jitter(height * 0.1),
    thickness,
    colour,
  );
  drawYarn(
    ctx,
    width * 0.8 + jitter(width * 0.06),
    height * 0.42,
    width * 0.58,
    height * 1.2 + jitter(height * 0.1),
    thickness,
    colour,
  );
  drawYarn(
    ctx,
    width * 0.04,
    height * 0.36 + jitter(height * 0.1),
    width * 0.98,
    height * 0.2 + jitter(height * 0.1),
    thickness * 0.95,
    colour,
  );
  ctx.strokeStyle = shadeColour(colour, 1.2);
  ctx.lineWidth = Math.max(0.25, width * 0.022);
  ctx.globalAlpha = 0.6;
  for (let i = 0; i < 7; i++) {
    const a = random() * width;
    const b = random() * height * 1.2;
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.quadraticCurveTo(
      a + jitter(width * 0.5),
      b + jitter(height * 0.5),
      a + jitter(width * 0.8),
      b + jitter(height * 0.9),
    );
    ctx.stroke();
  }
  return (stitchCache[cacheKey] = canvas);
}

const placeStitch = (ctx, left, top, width, height, colour, variant = 0) =>
  ctx.drawImage(
    makeStitch(width, height, colour, variant),
    left - 4,
    top - 4,
    width + 8,
    height * 1.5 + 8,
  );

//four slightly different stitches mixed up so it looks handmade
const stitchVariant = (row, col) => (row * 7 + col * 13 + ((row * col) % 5)) % 4;
