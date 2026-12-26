//runs the animation and starts everything
let rootProgress = -1;
let vineProgress = -1;

function frame(now) {
  if (vineProgress < 1) {
    vineProgress = reducedMotion ? 1 : clamp((now - vineStart) / 3400);
    drawVine(vineProgress);
  }
  for (const plant of plants) {
    if (plant.visible || reducedMotion) {
      if (!reducedMotion) {
        plant.grown = plant.startedAt ? clamp((now - plant.startedAt) / 2400) : 0;
        //a spring that pulls the plant back up, the 0.955 slowly calms it down
        plant.speed += -plant.sway * 0.011;
        plant.speed *= 0.955;
        plant.sway = clamp(plant.sway + plant.speed, -0.32, 0.32);
        plant.leafSpeed += (plant.sway - plant.leafSway) * 0.03;
        plant.leafSpeed *= 0.9;
        plant.leafSway += plant.leafSpeed;
      }
      drawPlant(plant, now);
    }
  }
  const box = rootCanvas.getBoundingClientRect();
  const progress = reducedMotion ? 1 : clamp((innerHeight - box.top) / (box.height * 0.8));
  if (progress !== rootProgress) {
    rootProgress = progress;
    drawRoots(progress);
  }
  if (!reducedMotion) {
    requestAnimationFrame(frame);
  }
}

//the big plant you see after opening a project
$$('.panel').forEach((panel) => {
  const canvas = document.createElement('canvas');
  canvas.className = 'big';
  canvas.setAttribute('aria-hidden', 'true');
  $('.cols', panel).append(canvas);
  const id = panel.id.slice(2);
  const plant = {
    canvas,
    id,
    index: projectIds.indexOf(id),
    grown: 1,
    visible: false,
    startedAt: 1,
    sway: 0,
    speed: 0,
    leafSway: 0,
    leafSpeed: 0,
    big: true,
  };
  plants.push(plant);
  onVisible(
    [canvas],
    (_, isVisible) => {
      plant.visible = isVisible;
      if (isVisible) {
        plant.fit = null;
        plant.startedAt = performance.now();
      }
    },
    { threshold: 0.05 },
  );
  canvas.addEventListener(
    'pointermove',
    (e) => (plant.speed += clamp(e.movementX, -30, 30) * 0.0003),
  );
});

requestAnimationFrame(frame);
let lastWidth = innerWidth;

//start over when the width changes, the vine shows up already grown
addEventListener('resize', () => {
  if (innerWidth === lastWidth) {
    return;
  }
  lastWidth = innerWidth;
  plants.forEach((p) => (p.fit = null));
  drawTurf();
  buildVine();
  vineProgress = 0.999;
  vineStart = -1e5;
  buildRoots();
  buildPatch();
  runPatch();
  rootProgress = -1;
  if (reducedMotion) {
    requestAnimationFrame(frame);
  }
});

//leaves grow from where you clicked until they cover the screen
function wipe(ctx, width, height, [centreX, centreY]) {
  const random = seededRandom(8);
  const gap = Math.max(92, Math.min(width, height) / 7);
  const leaves = [];
  const reach = Math.hypot(Math.max(centreX, width - centreX), Math.max(centreY, height - centreY));
  const sprites = [
    ...leafSprites.ivy,
    ...leafSprites.sunflower,
    ...leafSprites.beech,
    ...leafSprites.round,
    ...leafSprites.ivy,
  ];
  for (let a = -gap; a < width + gap * 1.5; a += gap) {
    for (let b = -gap; b < height + gap * 1.5; b += gap) {
      const px = a + (random() - 0.5) * gap * 0.7;
      const py = b + (random() - 0.5) * gap * 0.7;
      leaves.push([
        px,
        py,
        Math.atan2(py - centreY, px - centreX) + (random() - 0.5) * 1.4,
        Math.hypot(px - centreX, py - centreY) / reach,
        Math.floor(random() * sprites.length),
        0.9 + random() * 0.55,
      ]);
    }
  }
  leaves.sort((a, b) => b[3] - a[3]);
  return (progress) => {
    for (const [a, b, q, d, c, s] of leaves) {
      const k = easeOut(clamp(progress * 1.55 - d * 0.55));
      if (k <= 0) {
        continue;
      }
      const m = sprites[c];
      const z = gap * 3.1 * s * k;
      placeSprite(ctx, m, a, b, q + (1 - k) * 0.9, z, m.width * 0.45, m.height * 0.5);
    }
  };
}

const solidColour = '#5a3524';
