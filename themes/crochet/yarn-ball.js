//the ball of yarn at the bottom of the page, bat it around like a cat would
const FLOOR_COLOUR = '#3b1730';
const BALL_COLOUR = '#e9a92f';
const MOST_YARN = 700;
const floorCanvas = $('#ballfloor');
const ball = { x: -60, y: 0, speedX: 0, speedY: 0, turn: 0 };
let floorFit = null;
let trail = [];
let winding = false;
let ballVisible = false;
let ballRunning = false;
let ballStarted = false;

//loops of yarn going three ways so it looks wound up
function drawBall(ctx, x, y, radius, colour, turn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 7);
  ctx.fillStyle = shadeColour(colour, 0.6);
  ctx.fill();
  ctx.clip();
  const thick = radius * 0.17;
  for (const [angle, from, to] of [
    [0.3, -1, 1.1],
    [1.5, -0.1, 1.1],
    [2.7, 0.15, 1.1],
  ]) {
    ctx.save();
    ctx.rotate(angle);
    for (let at = from; at < to; at += 0.17) {
      const bend = radius * 0.32;
      for (const [width, shade, up] of [
        [thick * 1.15, 0.62, 0],
        [thick * 0.85, 1, 0],
        [thick * 0.2, 1.25, -thick * 0.18],
      ]) {
        ctx.strokeStyle = shadeColour(colour, shade);
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(-radius, at * radius + bend + up);
        ctx.quadraticCurveTo(0, at * radius - bend + up, radius, at * radius + bend + up);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

//it gets smaller the more yarn is on the floor
const ballSize = () =>
  clamp(floorFit[1] * 0.05, 30, 46) * (1 - (0.4 * trail.length) / MOST_YARN);

function drawFloor() {
  const [ctx, width, height] = floorFit;
  ctx.clearRect(0, 0, width, height);
  strokeYarn(ctx, [...trail, [ball.x, ball.y]], 5, BALL_COLOUR);
  drawBall(ctx, ball.x, ball.y, ballSize(), BALL_COLOUR, ball.turn);
}

function moveBall() {
  const [, width, height] = floorFit;
  const size = ballSize();
  if (winding) {
    //rolls back over its own yarn and picks it up
    const steps = Math.max(1, Math.ceil(trail.length / 40));
    for (let i = 0; i < steps && trail.length; i++) {
      const [x, y] = trail.pop();
      ball.turn -= Math.hypot(x - ball.x, y - ball.y) / size;
      [ball.x, ball.y] = [x, y];
    }
    winding = trail.length > 0;
    return;
  }
  ball.x += ball.speedX;
  ball.y += ball.speedY;
  //bounces off the edges but only when its heading into them, it starts off screen
  if ((ball.x < size && ball.speedX < 0) || (ball.x > width - size && ball.speedX > 0)) {
    ball.speedX *= -0.8;
  }
  if ((ball.y < size && ball.speedY < 0) || (ball.y > height - size && ball.speedY > 0)) {
    ball.speedY *= -0.8;
  }
  ball.y = clamp(ball.y, size, height - size);
  ball.x = Math.min(ball.x, width - size);
  ball.turn += (Math.hypot(ball.speedX, ball.speedY) / size) * (ball.speedX < 0 ? -1 : 1);
  ball.speedX *= 0.984;
  ball.speedY *= 0.984;
  const [lastX, lastY] = trail.at(-1) || [-1e4, 0];
  if (Math.hypot(ball.x - lastX, ball.y - lastY) > 7) {
    trail.push([ball.x, ball.y]);
    if (trail.length > MOST_YARN) {
      trail.shift();
    }
  }
}

function ballFrame() {
  moveBall();
  drawFloor();
  const moving = winding || Math.hypot(ball.speedX, ball.speedY) > 0.06;
  if (ballVisible && moving) {
    requestAnimationFrame(ballFrame);
  } else {
    ballRunning = false;
  }
}

function runBall() {
  if (!ballRunning) {
    ballRunning = true;
    requestAnimationFrame(ballFrame);
  }
}

function hitBall(pushX, pushY) {
  winding = false;
  ball.speedX = clamp(ball.speedX + pushX, -22, 22);
  ball.speedY = clamp(ball.speedY + pushY, -22, 22);
  runBall();
}

const pawAt = (e) => {
  const box = floorCanvas.getBoundingClientRect();
  const awayX = ball.x - (e.clientX - box.left);
  const awayY = ball.y - (e.clientY - box.top);
  return [awayX, awayY, Math.hypot(awayX, awayY) || 1];
};

//moving into it pushes it, faster means harder
floorCanvas.addEventListener('pointermove', (e) => {
  const [awayX, awayY, distance] = pawAt(e);
  if (distance < ballSize() + 14) {
    const power = 1.5 + Math.min(12, Math.hypot(e.movementX, e.movementY) * 0.35);
    hitBall((awayX / distance) * power, (awayY / distance) * power);
  }
});

//a tap anywhere sends it running, this fixes it being too hard to hit with a thumb
floorCanvas.addEventListener('pointerdown', (e) => {
  const [awayX, awayY, distance] = pawAt(e);
  const power = clamp(16 - distance * 0.02, 7, 16);
  hitBall((awayX / distance) * power, (awayY / distance) * power);
});

$('#windup').addEventListener('click', () => {
  ball.speedX = ball.speedY = 0;
  winding = true;
  runBall();
});

function fitFloor() {
  floorFit = fitCanvas(floorCanvas);
  const [, width, height] = floorFit;
  //this fixes the ball ending up off screen when you turn your phone
  trail = trail.filter(([x, y]) => x < width && y < height);
  ball.x = Math.min(ball.x, width - 50);
  ball.y = clamp(ball.y, 50, height - 50);
  drawFloor();
}

onVisible(
  [floorCanvas],
  (_, isVisible) => {
    ballVisible = isVisible;
    if (!isVisible) {
      return;
    }
    if (!ballStarted) {
      //rolls in by itself the first time so you notice it
      ballStarted = true;
      fitFloor();
      const [, width, height] = floorFit;
      ball.y = height * 0.6;
      if (reducedMotion) {
        ball.x = width * 0.4;
      } else {
        ball.speedX = width * 0.0075;
        ball.speedY = -1.6;
      }
    }
    runBall();
  },
  { threshold: 0.3 },
);
