//the name written as a vine

//each letter is a path and how wide it is
const LETTERS = {
  K: ['M10 100L11 4M62 5C48 34 30 50 11 57C34 58 50 78 66 100', 70],
  i: ['M11 100L10 46', 24],
  m: ['M10 100L9 48M9 66C14 38 42 38 41 66L42 100M41 66C46 38 74 38 73 66L75 100', 86],
  o: ['M34 46C8 46 6 100 34 100C62 100 60 46 34 46', 68],
  n: ['M10 100L9 48M9 68C14 38 47 38 46 66L48 100', 58],
  e: ['M9 72L58 69C58 36 8 36 8 73C8 106 46 106 60 88', 66],
  W: ['M4 6C8 42 16 74 26 100C34 78 40 56 46 32C52 56 60 80 70 100C80 72 86 40 92 5', 98],
  a: ['M56 46L58 100M57 66C46 38 8 42 8 73C8 106 48 106 57 80', 68],
  l: ['M11 4C9 40 10 70 13 100', 24],
  k: ['M10 100L10 4M50 44C38 58 26 66 11 71C28 74 42 86 54 100', 60],
  r: ['M10 100L9 48M9 70C14 46 28 40 46 48', 50],
};

let vine;
const vineCanvas = $('#vine');

//works out where every leaf goes before drawing so it grows the same every time
function buildVine() {
  const rows = innerWidth < 700 ? ['Kimone', 'Walker'] : ['Kimone Walker'];
  const [ctx, width, height] = fitCanvas(vineCanvas);
  const random = seededRandom(19);
  const measure = (s) => [...s].reduce((a, c) => a + (c === ' ' ? 26 : LETTERS[c][1] + 7), 0);
  const scale = Math.min(
    width / (Math.max(...rows.map(measure)) + 18),
    (height * 0.9) / (108 * rows.length),
  );
  const pts = [];
  let dot;
  let run = 0;
  rows.forEach((row, lineIndex) => {
    let offset = 0;
    const lineY = height * 0.05 + lineIndex * 108 * scale;
    for (const letter of row) {
      if (letter === ' ') {
        offset += 26;
        continue;
      }
      for (const d of LETTERS[letter][0].split(/(?=M)/)) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        const length = path.getTotalLength();
        const count = Math.ceil(length / 1.4);
        const stem = [];
        const wobbleStem = wobble(random);
        for (let i = 0; i <= count; i++) {
          const q = path.getPointAtLength((length * i) / count);
          stem.push([
            (offset + q.x + 9 + wobbleStem(i / count) * 1.6) * scale,
            lineY + (q.y + wobbleStem(i / count + 0.4) * 1.6) * scale,
          ]);
        }
        const leaves = [];
        for (
          let i = 2 + random() * 4;
          i < count;
          i += random() < 0.4 ? 1.5 + random() * 2 : 5 + random() * 7
        ) {
          const tip = 1 - i / count;
          leaves.push([
            Math.floor(i),
            random() < 0.5 ? 1 : -1,
            (7 + random() * random() * 15 + tip * 3.5) * scale,
            random(),
            Math.floor(random() * 6),
          ]);
        }
        pts.push({ st: stem, at: run, n: count, lv: leaves });
        run += count * 0.55;
      }
      if (letter === 'i') {
        dot = [(offset + 19) * scale, lineY + 22 * scale];
      }
      offset += LETTERS[letter][1] + 7;
    }
  });
  vine = { x: ctx, w: width, h: height, S: scale, pts, end: run + 90, dot };
}

//two stems twisted together with ivy on both sides
function drawVine(progress) {
  const { x: ctx, w: width, h: height, S: scale, pts, end, dot } = vine;
  ctx.clearRect(0, 0, width, height);
  const head = progress * end;
  for (const s of pts) {
    const reached = Math.floor(clamp((head - s.at) / s.n) * s.n);
    if (reached < 2) {
      continue;
    }
    const random = seededRandom(s.n);
    const two = [-1, 1].map((k) =>
      s.st.slice(0, reached + 1).map(([a, b], i) => {
        const q = Math.sin(i * 0.27 + (k > 0 ? 0 : 2.4)) * scale * 1.5;
        return [a + q, b + q * 0.7];
      }),
    );
    const leaf = ([i, d, l, r, v]) => {
      const k = easeOut(clamp((head - s.at - i) / 34));
      if (!k || i >= reached) {
        return;
      }
      const [a, b] = s.st[i];
      const [c, e] = s.st[Math.min(s.n, i + 2)];
      const q = Math.atan2(e - b, c - a) + d * (0.75 + r * 0.75);
      const z = l * 0.38 * k;
      const f = [a + Math.cos(q) * z, b + Math.sin(q) * z];
      ctx.strokeStyle = '#5c5a34';
      ctx.lineWidth = Math.max(1, scale * 0.85);
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.quadraticCurveTo(
        a + Math.cos(q - d * 0.5) * z * 0.6,
        b + Math.sin(q - d * 0.5) * z * 0.6,
        ...f,
      );
      ctx.stroke();
      placeSprite(
        ctx,
        leafSprites.ivy[v],
        ...f,
        q + d * 0.35 * (1 - k) * 3 + (r - 0.5) * 0.7,
        l * 1.18 * k,
        70,
        165,
        d,
      );
    };
    s.lv.filter((_, i) => i % 3 === 0).forEach(leaf);
    drawStalk(
      ctx,
      two[0].filter((_, i) => i % 2 === 0 || i === reached),
      scale * 4.6,
      scale * 2.6,
      '#6f6a3d',
      random,
    );
    drawStalk(
      ctx,
      two[1].filter((_, i) => i % 2 === 0 || i === reached),
      scale * 2.6,
      scale * 1.6,
      '#93a055',
      random,
    );
    s.lv.filter((_, i) => i % 3).forEach(leaf);
  }
  //the dot on the i is a poppy
  const v = easeOut(clamp((head - end + 90) / 60));
  if (v) {
    placeSprite(
      ctx,
      bloomSprites.photosynthesizer,
      ...dot,
      (1 - v) * 1.5,
      scale * 34 * v,
      210,
      210,
    );
  }
}

buildVine();
let vineStart = performance.now() + 200;
