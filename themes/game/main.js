//runs the game loop and starts everything
let leftoverTime = 0;
let lastFrame = 0;

function frame(now) {
  const elapsed = Math.min(60, now - (lastFrame || now));
  lastFrame = now;
  if (!$('.panel.open')) {
    leftoverTime += elapsed;
    //this fixes the game running twice as fast on 120hz screens
    while (leftoverTime >= 16.6) {
      leftoverTime -= 16.6;
      if (!reducedMotion || playing) {
        step();
      }
    }
    if (playing && cameraFollows) {
      const top = clamp(
        player.y * pixelSize - innerHeight * (player.y <= roofY ? 0.8 : 0.7),
        0,
        worldHeight * pixelSize - innerHeight,
      );
      const distance = top - scrollY;
      if (Math.abs(distance) > 1) {
        scrollTo({ top: scrollY + distance * (reducedMotion ? 1 : 0.12), behavior: 'instant' });
      }
    //if you scroll away the player moves to the floor youre reading
    } else if (!keys.left && !keys.right) {
      const screenY = player.y * pixelSize - scrollY;
      if ((screenY < -20 || screenY > innerHeight + 90) && !busy) {
        const viewMiddle = (scrollY + innerHeight * 0.62) / pixelSize;
        const floorIndex = floorAt(viewMiddle);
        const ladder = ladders[Math.max(0, floorIndex)];
        const floor = floors[Math.max(0, floorIndex)];
        Object.assign(
          player,
          floorIndex < 0
            ? {
                x: buildingX + (isMobile ? buildingWidth * 0.62 : 5),
                y: roofY,
                ladder: null,
                vy: 0,
              }
            : {
                x: ladder.x + 6 + (floorIndex % 2 ? 20 : -20),
                y: floor.floorY,
                ladder: null,
                vy: 0,
                vx: 0,
                face: floorIndex % 2 ? 0 : 1,
                goal: null,
              },
        );
      }
    }
    draw();
  }
  if (messageEnds && now > messageEnds) {
    $('#say').textContent = '';
    messageEnds = 0;
  }
  requestAnimationFrame(frame);
}

const WIPE = 440;

//a circle that closes and opens like an old game changing levels
function wipe(ctx, width, height, [centreX, centreY]) {
  const blockSize = pixelSize * 3;
  const reach =
    Math.hypot(Math.max(centreX, width - centreX), Math.max(centreY, height - centreY)) + blockSize;
  return (progress) => {
    const radius = reach * (1 - progress) ** 1.5;
    ctx.fillStyle = '#1d2433';
    for (let y = 0; y < height; y += blockSize) {
      const distance = y + blockSize / 2 - centreY;
      const half =
        radius > Math.abs(distance)
          ? Math.round(Math.sqrt(radius * radius - distance * distance) / blockSize) * blockSize
          : 0;
      if (!half) {
        ctx.fillRect(0, y, width, blockSize);
      } else {
        ctx.fillRect(0, y, Math.max(0, centreX - half), blockSize);
        ctx.fillRect(centreX + half, y, width, blockSize);
      }
    }
  };
}

buildWorld();
draw();
requestAnimationFrame(frame);

//this fixes text spilling out of rooms, the building gets rebuilt once the real fonts show up
Promise.all(
  ['24px "Jersey 15"', '16px B612', '700 16px B612'].map((f) => document.fonts.load(f)),
).then(() => {
  if (canvas.isConnected) {
    const k = floorAt(player.y - 1);
    buildWorld();
    if (k >= 0) {
      player.y = floors[k].floorY;
    }
  }
});

let lastWidth = innerWidth;

//only rebuild if the width changed, phones change the height every time you scroll
addEventListener('resize', () => {
  if (innerWidth !== lastWidth) {
    lastWidth = innerWidth;
    player.x = 0;
    buildWorld();
  }
});

if (matchMedia('(pointer:coarse)').matches) {
  $('#how').textContent = 'Tap a floor to walk there, or use the buttons. Or just scroll.';
}

const solidColour = '#1d2433';
