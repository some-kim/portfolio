//turns the garden to night with fireflies that follow your mouse or finger
const flyCanvas = $('#flies');
const nightButtons = $$('[data-night]');
let flyFit = null;
let flies = [];
let light = [innerWidth / 2, innerHeight / 2];

//the glow gets drawn once and copied, making a gradient for every firefly is slow
const glow = (() => {
  const [canvas, ctx] = makeCanvas(64, 64);
  const shine = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  shine.addColorStop(0, 'rgba(255,250,190,1)');
  shine.addColorStop(0.14, 'rgba(250,232,120,0.95)');
  shine.addColorStop(0.35, 'rgba(226,214,90,0.3)');
  shine.addColorStop(1, 'rgba(226,214,90,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
})();

function makeFlies() {
  const random = seededRandom(77);
  flies = Array.from({ length: innerWidth < 700 ? 18 : 34 }, (_, i) => ({
    x: random() * innerWidth,
    y: random() * innerHeight,
    speedX: 0,
    speedY: 0,
    //some follow you and the rest just wander around
    follows: i % 3 !== 0,
    offset: random() * 100,
    size: 20 + random() * 22,
    glow: 1,
  }));
}

function moveFlies(now) {
  for (const fly of flies) {
    const t = now / 1000 + fly.offset;
    const orbit = 40 + (fly.offset % 10) * 11;
    const goX = fly.follows
      ? light[0] + Math.cos(t * 0.9) * orbit
      : (0.5 + 0.45 * Math.sin(t * 0.13 + fly.offset)) * innerWidth;
    const goY = fly.follows
      ? light[1] + Math.sin(t * 1.15) * orbit * 0.75
      : (0.5 + 0.42 * Math.cos(t * 0.17 + fly.offset * 2)) * innerHeight;
    fly.speedX = (fly.speedX + (goX - fly.x) * 0.0011 + Math.sin(t * 3.1) * 0.05) * 0.95;
    fly.speedY = (fly.speedY + (goY - fly.y) * 0.0011 + Math.cos(t * 2.7) * 0.05) * 0.95;
    fly.x += fly.speedX;
    fly.y += fly.speedY;
    fly.glow = 0.55 + 0.45 * Math.sin(t * 2.2);
  }
}

//left and top are where the canvas is on the screen, the patch at the bottom uses this too
function drawFireflies(ctx, left, top) {
  for (const { x, y, size, glow: bright } of flies) {
    ctx.globalAlpha = bright;
    ctx.drawImage(glow, x - left - size / 2, y - top - size / 2, size, size);
  }
  ctx.globalAlpha = 1;
}

function nightFrame(now) {
  if (!isNight()) {
    return;
  }
  const [ctx, width, height] = flyFit;
  ctx.clearRect(0, 0, width, height);
  if (!reducedMotion) {
    moveFlies(now);
  }
  drawFireflies(ctx, 0, 0);
  if (!reducedMotion) {
    requestAnimationFrame(nightFrame);
  }
}

function fitFlies() {
  flyFit = fitCanvas(flyCanvas);
}

function toggleNight(e) {
  const night = document.body.classList.toggle('night');
  nightButtons.forEach((button) => {
    $('span', button).textContent = night ? 'Bring back the sun' : 'Make it night';
  });
  if (night) {
    light = [e.clientX || innerWidth / 2, e.clientY || innerHeight / 2];
    fitFlies();
    makeFlies();
    requestAnimationFrame(nightFrame);
  }
  changePatchSky();
}

nightButtons.forEach((button) => button.addEventListener('click', toggleNight));
['pointermove', 'pointerdown'].forEach((type) =>
  addEventListener(type, (e) => (light = [e.clientX, e.clientY]), { passive: true }),
);
//this fixes them losing your finger, phones stop sending pointer events once you start scrolling
addEventListener(
  'touchmove',
  (e) => (light = [e.touches[0].clientX, e.touches[0].clientY]),
  { passive: true },
);
addEventListener('resize', () => {
  if (isNight()) {
    fitFlies();
    if (reducedMotion) {
      requestAnimationFrame(nightFrame);
    }
  }
});
