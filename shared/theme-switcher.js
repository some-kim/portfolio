//runs the theme picker and swaps the whole site from one look to another
const root = document.getElementById('root');
const themeStyle = document.getElementById('theme-css');
const panelsHTML = [...root.querySelectorAll('.panel')].map((p) => p.outerHTML).join('');
let running = null;
let currentTheme = null;
let switching = false;

//puts a theme on the page and turns off the old one first
function mount(id) {
  if (running) {
    running.off();
  }
  const theme = THEMES[id];
  const listeners = new AbortController();
  let alive = true;
  document.body.className = '';
  document.body.removeAttribute('style');
  themeStyle.textContent = theme.css;
  root.innerHTML =
    '<div id="site">' +
    theme.html +
    '</div>' +
    panelsHTML +
    '<canvas id="wipe" aria-hidden="true"></canvas>';
  document.body.dataset.theme = id;
  hideToast();
  updateHunt();
  //the theme gets its own versions of these so we can shut them all off later
  //this fixes old themes still animating in the background after you switch
  const env = {
    requestAnimationFrame: (callback) =>
      requestAnimationFrame((now) => {
        if (alive) {
          callback(now);
        }
      }),
    setTimeout: (callback, ms) =>
      setTimeout(() => {
        if (alive) {
          callback();
        }
      }, ms),
    addEventListener: (type, callback, options) =>
      addEventListener(type, callback, {
        ...(typeof options === 'object' ? options : {}),
        signal: listeners.signal,
      }),
  };
  running = {
    off() {
      alive = false;
      listeners.abort();
    },
    ...theme.run(env),
  };
  currentTheme = id;
  document
    .querySelectorAll('#themes button,.looks button')
    .forEach((button) => button.setAttribute('aria-pressed', button.dataset.theme === id));
}

//figures out what you were reading so we can take you back there after the switch
const currentSection = () => {
  let found = null;
  document.querySelectorAll('[data-sec]').forEach((section) => {
    if (section.getBoundingClientRect().top < innerHeight * 0.45) {
      found = section.dataset.sec;
    }
  });
  return found;
};

//the old theme covers the screen, we swap, then the new theme uncovers it
async function switchTheme(id, button) {
  if (switching || id === currentTheme) {
    return;
  }
  switching = true;
  //the button at the end takes you back to the top because youre done reading by then
  const toTop = 'fromTop' in button.dataset;
  const sectionName = toTop || scrollY < 80 ? null : currentSection();
  const inIntro = Boolean(button.closest('.looks'));
  const box = button.getBoundingClientRect();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cover = document.getElementById('cover');
  const density = Math.min(devicePixelRatio || 1, 2);
  const animate = (duration, onStep) =>
    new Promise((resolve) => {
      const startTime = performance.now();
      (function tick(now) {
        const progress = Math.max(0, Math.min(1, (now - startTime) / duration));
        onStep(progress);
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          resolve();
        }
      })(startTime);
    });
  const scrollToSection = () => {
    const section = sectionName && document.querySelector('[data-sec="' + sectionName + '"]');
    scrollTo({
      top: section ? section.getBoundingClientRect().top + scrollY - 70 : 0,
      behavior: 'instant',
    });
  };
  if (reducedMotion) {
    mount(id);
    await document.fonts.ready;
    scrollToSection();
  } else {
    cover.style.display = 'block';
    cover.width = innerWidth * density;
    cover.height = innerHeight * density;
    const ctx = cover.getContext('2d');
    ctx.scale(density, density);
    const width = innerWidth;
    const height = innerHeight;
    const pickerSpot = [box.left + box.width / 2, box.top + box.height / 2];
    //crochet has no wipe so it just fades
    const coverFor = (theme) =>
      theme.wipe
        ? theme.wipe(ctx, width, height, pickerSpot)
        : (progress) => {
            ctx.globalAlpha = progress;
            ctx.fillStyle = theme.solidColour;
            ctx.fillRect(0, 0, width, height);
            ctx.globalAlpha = 1;
          };
    const coverOld = coverFor(running);
    await animate(520, (progress) => {
      ctx.clearRect(0, 0, width, height);
      coverOld(progress, true);
    });
    mount(id);
    //wait for the fonts before showing anything but give up after a second so slow wifi doesnt get stuck
    await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 900))]);
    await new Promise((resolve) => setTimeout(resolve, 120));
    scrollToSection();
    const uncoverNew = coverFor(running);
    await animate(520, (progress) => {
      ctx.clearRect(0, 0, width, height);
      uncoverNew(1 - progress, false);
    });
    cover.style.display = 'none';
  }
  //remember the pick for next time and put it in the link so it can be shared
  //this is in a try because some browsers block storage in private mode
  //this fixes keyboard users losing their spot, the button they pressed is gone after the switch
  if (inIntro || toTop) {
    document.querySelector(`.looks [data-theme="${id}"]`).focus({ preventScroll: true });
  }
  try {
    localStorage.setItem('theme', id);
  } catch {}
  try {
    const address = new URL(location.href);
    address.searchParams.set('theme', id);
    history.replaceState(null, '', address);
  } catch {}
  switching = false;
}

//one listener for the bar, the intro and the end of the page
//the last two get replaced on every switch so putting it on each button wouldnt last
document.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-theme]');
  if (button) {
    switchTheme(button.dataset.theme, button);
  }
});

//a theme in the link wins, then the last one you picked, then the first one
let startTheme = Object.keys(THEMES)[0];
try {
  const wanted = new URLSearchParams(location.search).get('theme') || localStorage.getItem('theme');
  if (THEMES[wanted]) {
    startTheme = wanted;
  }
} catch {}
mount(startTheme);
