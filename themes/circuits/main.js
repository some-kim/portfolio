//runs the animation and starts everything
let startTime;

function frame(now) {
  startTime ??= now;
  const progress = powerOn ? (reducedMotion ? 1 : clamp((now - startTime) / 2000)) : 0;
  const count = nameTraces.length;
  nameTraces.forEach((trace, i) => {
    const amount = clamp((progress * (count + 2)) / 3 - i / 3 + (progress === 1 ? 9 : 0));
    trace.setAttribute('stroke-dasharray', `${amount * 100} 200`);
    trace.style.opacity = amount ? 1 : 0;
  });
  //wires fill up as you scroll and the led stays on once the wire reaches the chip
  if (powerOn || projectTraces.some((trace) => trace.drawn)) {
    const top = board.getBoundingClientRect().top;
    const y = innerHeight * 0.8 - top;
    for (const trace of projectTraces) {
      const reach =
        powerOn && progress === 1 ? clamp((y - trace.top) / (trace.bottom - trace.top)) : 0;
      const want = reach < 1 ? reach * (trace.bottom - trace.top) : trace.length;
      trace.drawn = reducedMotion
        ? want
        : trace.drawn + (want - trace.drawn) * (powerOn ? 0.09 : 0.25);
      if (Math.abs(want - trace.drawn) < 1) {
        trace.drawn = want;
      }
      trace.line.style.strokeDasharray = `${Math.max(0, trace.drawn)} ${trace.length}`;
      trace.line.style.opacity = trace.drawn > 1 ? 1 : 0;
      const lit = trace.drawn > trace.length - 2;
      trace.part.classList.toggle('lit', lit);
      if (trace.pulse) {
        const amount = (now - trace.pulse) / 750;
        if (amount >= 1) {
          trace.pulse = trace.hover && lit ? now : 0;
        }
        const spot = trace.line.getPointAtLength(clamp(amount) * trace.length);
        trace.dot.setAttribute('cx', spot.x);
        trace.dot.setAttribute('cy', spot.y);
        trace.dot.setAttribute('opacity', amount < 1 && powerOn ? 1 : 0);
      }
    }
  }
  if (powerOn || projectTraces.some((trace) => trace.drawn)) {
    updateParts(now);
  }
  updateLife(now);
  requestAnimationFrame(frame);
}

let lastWidth = 0;

//this fixes wires going through the words, we wait for both font weights so we measure the real text size
Promise.all(['700 11px B612', '400 11px B612'].map((f) => document.fonts.load(f))).then(() => {
  drawWires();
  lastWidth = board.offsetWidth;
  $$('.chip').forEach((c, i) => {
    c.onpointerenter = () => {
      projectTraces[i].hover = true;
      if (!reducedMotion) {
        projectTraces[i].pulse = performance.now();
      }
    };
    c.onpointerleave = () => (projectTraces[i].hover = false);
  });
  requestAnimationFrame(frame);
});

//text moves when the width changes so the lines have to be drawn again
addEventListener('resize', () => {
  if (lastWidth && board.offsetWidth !== lastWidth) {
    lastWidth = board.offsetWidth;
    drawName();
    drawWires();
    screens.forEach((screen) => (screen.fit = null));
    backDrawn = false;
  }
});

//red wires that grow until they fill the whole screen
function wipe(ctx, width, height, [centreX, centreY]) {
  const s = Math.max(20, height / 34);
  const flip = centreX > width / 2 ? -1 : 1;
  const turn = flip > 0 ? width * 0.4 : width * 0.6;
  const drop = height * 0.34;
  const N = Math.ceil((height + drop) / s) + 1;
  const T = [];
  for (let i = 0; i < N; i++) {
    const y = -drop + i * s + s / 2;
    const a = flip > 0 ? -30 : width + 30;
    const b = flip > 0 ? width + 30 : -30;
    const P = [
      [a, y],
      [turn - (flip * drop) / 2, y],
      [turn + (flip * drop) / 2, y + drop],
      [b, y + drop],
    ];
    let l = 0;
    const S = P.slice(1).map((q, k) => {
      const d = Math.hypot(q[0] - P[k][0], q[1] - P[k][1]);
      l += d;
      return d;
    });
    T.push({ P, S, l, d: Math.abs(y + drop / 2 - centreY) / (height + drop) });
  }
  return (progress, isCovering) => {
    ctx.lineJoin = 'round';
    T.forEach((t, i) => {
      const k = clamp(progress * 1.6 - t.d * 0.6);
      if (k <= 0) {
        return;
      }
      const e = k * k * (3 - 2 * k) * t.l;
      const grow = clamp((k - 0.45) / 0.5);
      const lw = s * (0.34 + 0.86 * grow);
      ctx.strokeStyle = i % 6 ? LIVE : '#ee5a3c';
      ctx.lineWidth = lw;
      ctx.beginPath();
      let r = e;
      const P = isCovering ? t.P : [...t.P].reverse();
      const S = isCovering ? t.S : [...t.S].reverse();
      ctx.moveTo(...P[0]);
      let pt = P[0];
      for (let m = 0; m < 3 && r > 0; m++) {
        const f = Math.min(1, r / S[m]);
        pt = [P[m][0] + (P[m + 1][0] - P[m][0]) * f, P[m][1] + (P[m + 1][1] - P[m][1]) * f];
        ctx.lineTo(...pt);
        r -= S[m];
      }
      ctx.stroke();
      if (k < 1) {
        ctx.fillStyle = HOT;
        ctx.beginPath();
        ctx.arc(...pt, s * 0.42, 0, 7);
        ctx.fill();
      }
    });
    if (progress >= 1) {
      ctx.fillStyle = LIVE;
      ctx.fillRect(0, 0, width, height);
    }
  };
}

const solidColour = '#d8361f';
