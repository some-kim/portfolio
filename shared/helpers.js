//small tools every theme uses, build.py puts a copy at the top of each theme

//true if someone turned animations off on their computer, we skip the moving stuff for them
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

//shortcuts for finding one thing or a list of things on the page
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

//the project ids in the same order as the page
const projectIds = $$('.panel').map((panel) => panel.id.slice(2));
const easeOut = (progress) => 1 - (1 - progress) ** 3;

//random numbers that come out the same every time
//this fixes the plants and stitches changing shape every time the page redraws
const seededRandom = (seed) => () =>
  ((seed =
    Math.imul(seed ^ (seed >>> 15), seed | 1) ^
    ((seed += 0x6d2b79f5), Math.imul(seed ^ (seed >>> 7), seed | 61))) >>>
    0) /
  2 ** 32;

//makes a canvas sharp on phone and retina screens, without this everything looks blurry
function fitCanvas(canvas) {
  const box = canvas.getBoundingClientRect();
  const density = Math.min(devicePixelRatio || 1, 2);
  canvas.width = box.width * density;
  canvas.height = box.height * density;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(density, 0, 0, density, 0, 0);
  return [ctx, box.width, box.height];
}

//runs onStep every frame with a number going from 0 to 1
const tween = (duration, onStep) =>
  new Promise((finish) => {
    const startTime = performance.now();
    (function tick(now) {
      const progress = clamp((now - startTime) / duration);
      onStep(progress);
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        finish();
      }
    })(startTime);
  });
let busy = false;
let lastFocused = null;

//covers the screen, swaps what is behind it, then uncovers it
//each theme brings its own wipe so the cover looks different every time
//busy stops two clicks from fighting each other
async function coverAndSwap(origin, swap) {
  if (busy) {
    return;
  }
  if (reducedMotion) {
    return swap();
  }
  busy = true;
  const canvas = $('#wipe');
  canvas.style.display = 'block';
  const [ctx, width, height] = fitCanvas(canvas);
  const draw = wipe(ctx, width, height, origin);
  await tween(WIPE, (progress) => {
    ctx.clearRect(0, 0, width, height);
    draw(progress, true);
  });
  swap();
  await tween(WIPE, (progress) => {
    ctx.clearRect(0, 0, width, height);
    draw(1 - progress, false);
  });
  canvas.style.display = 'none';
  busy = false;
}

const centreOf = (element) => {
  const box = element.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
};

//inert makes the page behind the project unclickable so tab doesnt wander off back there
function openProject(id, opener) {
  coverAndSwap(centreOf(opener), () => {
    lastFocused = opener;
    $('#site').inert = true;
    document.body.style.overflow = 'hidden';
    const panel = $('#p-' + id);
    panel.classList.add('open');
    panel.scrollTop = 0;
    $('.close', panel).focus({ preventScroll: true });
  });
}

//puts you back on the button you clicked so keyboard users dont lose their spot
function closeProject(button) {
  const panel = $('.panel.open');
  if (!panel) {
    return;
  }
  coverAndSwap(centreOf(button || $('.close', panel)), () => {
    panel.classList.remove('open');
    $('#site').inert = false;
    document.body.style.overflow = '';
    if (lastFocused) {
      lastFocused.focus({ preventScroll: true });
    }
  });
}

addEventListener('click', (e) => {
  const opener = e.target.closest('[data-open]');
  if (opener) {
    openProject(opener.dataset.open, opener);
  }
  const closer = e.target.closest('.close');
  if (closer) {
    closeProject(closer);
  }
});

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeProject();
  }
});

//tells you when something scrolls on or off the screen so we only draw what people can see
const onVisible = (elements, callback, options = { threshold: 0.25 }) => {
  const observer = new IntersectionObserver(
    (entries) => entries.forEach((e) => callback(e.target, e.isIntersecting)),
    options,
  );
  elements.forEach((e) => observer.observe(e));
};
