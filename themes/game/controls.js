//sound, messages and everything you press
let audio = null;
let soundOn = false;

//makes a little sound with no sound files, off until someone turns it on
const beep = (pitch, length = 0.12, type = 'square', volume = 0.05, slideTo) => {
  if (!soundOn || !audio) {
    return;
  }
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  tone.type = type;
  tone.frequency.setValueAtTime(pitch, now);
  if (slideTo) {
    tone.frequency.exponentialRampToValueAtTime(slideTo, now + length);
  }
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0004, now + length);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(now + length);
};

$('#snd').onclick = (e) => {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  soundOn = !soundOn;
  e.target.textContent = soundOn ? 'Sound is on' : 'Sound is off';
  e.target.setAttribute('aria-pressed', soundOn);
  beep(523, 0.1);
  setTimeout(() => beep(784, 0.16), 90);
};

let messageEnds = 0;

//the text box at the bottom, goes away by itself
const showMessage = (text, duration = 3200) => {
  $('#say').textContent = text;
  messageEnds = performance.now() + duration;
};

//little squares that fly out when you land or find something
//x y is where, vx vy is speed, l is how long they last, g is gravity, c is colour, s is size
const burst = (x, y, count, colours, speed = 1.4, gravity = 0.08) => {
  if (reducedMotion) {
    return;
  }
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 6.283;
    const force = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * force,
      vy: Math.sin(angle) * force - 0.6,
      c: colours[i % colours.length],
      l: 26 + Math.random() * 26,
      g: gravity,
      s: 1 + (i % 3 === 0),
    });
  }
};

//shows which of the six items you have
function drawBag() {
  const canvas = $('#bag');
  const slots = 6;
  canvas.width = slots * 13 + 3;
  canvas.height = 15;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < slots; i++) {
    rect(ctx, '#38425a', 2 + i * 13, 2, 12, 11);
    if (foundItems.has(i)) {
      ctx.drawImage(
        ITEM_SPRITES[i],
        3 + i * 13 + Math.floor((10 - ITEM_SPRITES[i].width) / 2),
        3 + Math.floor((9 - ITEM_SPRITES[i].height) / 2),
      );
    }
  }
}

//the game waits for you so people who just want to read arent bothered
function startPlaying() {
  if (playing) {
    return;
  }
  playing = true;
  $('#hud').hidden = false;
  $('#pad').hidden = false;
  drawBag();
  $('#play').textContent = 'Playing';
  showMessage(
    matchMedia('(pointer:coarse)').matches
      ? 'Six items are hidden in the building.'
      : 'Six items are hidden in the building. Press up at a red door to open a project.',
    5200,
  );
}

$('#play').onclick = () => {
  startPlaying();
  const y = scrollY;
  if (player.y * pixelSize < y || player.y * pixelSize > y + innerHeight) {
    Object.assign(player, {
      x: buildingX + (isMobile ? buildingWidth * 0.62 : 5),
      y: roofY,
      vx: 0,
      vy: 0,
      ladder: null,
    });
  }
  //this fixes the player hiding behind the phone buttons until you press one
  cameraFollows = true;
  player.vy = -3.4;
  player.ground = false;
  $('#play').blur();
};

//arrows or wasd both work
const KEY_NAMES = {
  ArrowLeft: 'left',
  a: 'left',
  A: 'left',
  ArrowRight: 'right',
  d: 'right',
  D: 'right',
  ArrowUp: 'up',
  w: 'up',
  W: 'up',
  ' ': 'up',
  ArrowDown: 'down',
  s: 'down',
  S: 'down',
};

addEventListener('keydown', (e) => {
  const k = KEY_NAMES[e.key];
  if (!k || e.ctrlKey || e.metaKey || e.altKey || $('.panel.open') || busy) {
    return;
  }
  const on = e.target.closest && e.target.closest('button,a');
  if (e.key === ' ' && on) {
    return;
  }
  if (!playing) {
    if (k !== 'left' && k !== 'right') {
      return;
    }
    startPlaying();
  }
  e.preventDefault();
  press(k, e.repeat);
});

addEventListener('keyup', (e) => {
  const k = KEY_NAMES[e.key];
  if (k) {
    keys[k] = false;
  }
});

//this fixes the player running forever if you switch tabs while holding a key
addEventListener('blur', () => {
  for (const k in keys) {
    keys[k] = false;
  }
});

//up means open the door if youre at one, otherwise its a jump
function press(name, isRepeat) {
  keys[name] = true;
  player.goal = null;
  cameraFollows = true;
  if (name === 'up' && !isRepeat) {
    const door = doorAt();
    if (door && player.ground) {
      const button = $$('[data-open]')[door.i];
      keys.up = false;
      beep(330, 0.2, 'square', 0.05, 660);
      openProject(projectIds[door.i], button);
      return;
    }
    player.jumpBuffer = 8;
  }
}

$$('#pad button').forEach((b) => {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    press(b.dataset.k);
  };
  b.onpointerup = b.onpointercancel = () => (keys[b.dataset.k] = false);
  b.oncontextmenu = (e) => e.preventDefault();
});

//tap a spot on your floor and the player walks there
world.addEventListener('click', (e) => {
  if (e.target.closest('button,a')) {
    return;
  }
  const tapX = e.pageX / pixelSize;
  const tapY = e.pageY / pixelSize;
  if (floorAt(tapY) === floorAt(player.y - 2)) {
    startPlaying();
    player.goal = tapX;
  }
});

const floorAt = (y) => {
  let found = -1;
  floors.forEach((floor, index) => {
    if (y > floor.y) {
      found = index;
    }
  });
  return found;
};

//the door youre standing at, if there is one
const doorAt = () =>
  doors.find(
    (door) => Math.abs(player.x - door.x - 7) < 10 && Math.abs(player.y - door.y - 24) < 3,
  );

//this fixes the page fighting you, if you scroll by hand the camera stops following the player
let cameraFollows = false;
addEventListener('wheel', () => (cameraFollows = false), { passive: true });
addEventListener('touchmove', () => (cameraFollows = false), { passive: true });
