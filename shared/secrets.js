//every theme hides one thing from another theme, finding all four unlocks the scarf
const SECRETS = {
  game: ['plants', 'You found a sunflower from the garden.'],
  circuits: ['crochet', 'You found yarn tangled in the wires.'],
  crochet: ['game', 'You found someone hiding behind the scarf.'],
  plants: ['circuits', 'You found a chip in the dirt.'],
};
//the separate pages only have one theme so there is nothing to hunt for there
const huntIsOn = Object.keys(THEMES).length > 1;
const foundSecrets = new Set();
const hasScarf = () => huntIsOn && foundSecrets.size === 4;
const toast = document.getElementById('toast');
let toastTimer;

//this is in a try because some browsers block storage in private mode
try {
  for (const place of JSON.parse(localStorage.getItem('secrets')) || []) {
    if (SECRETS[place]) {
      foundSecrets.add(place);
    }
  }
} catch {}

//colours in the little pictures you found and counts them
function updateHunt() {
  document.documentElement.classList.toggle('has-scarf', hasScarf());
  document.querySelectorAll('.slots').forEach((slots) => {
    for (const place in SECRETS) {
      const item = SECRETS[place][0];
      slots.querySelector('.look-' + item).classList.toggle('got', foundSecrets.has(place));
    }
  });
  document.querySelectorAll('.hunt span').forEach((words) => {
    words.textContent = hasScarf()
      ? 'All four found. Go look at the game character.'
      : `Each look is hiding something from another one. ${foundSecrets.size} of 4 found.`;
  });
}

function hideToast() {
  clearTimeout(toastTimer);
  toast.classList.remove('show');
}

function findSecret(place) {
  foundSecrets.add(place);
  try {
    localStorage.setItem('secrets', JSON.stringify([...foundSecrets]));
  } catch {}
  updateHunt();
  const left = 4 - foundSecrets.size;
  toast.querySelector('p').textContent = left
    ? `${SECRETS[place][1]} ${left} more to go.`
    : `That’s all four! The game character is wearing your scarf now.`;
  //the button is only useful if youre not already in the game
  toast.querySelector('button').hidden = left > 0 || place === 'game';
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, left ? 5000 : 12000);
}

//puts something you can find inside parent, drawing is a canvas or a picture
function addSecret(place, parent, drawing) {
  if (!huntIsOn) {
    return null;
  }
  const button = document.createElement('button');
  button.className = 'secret';
  button.setAttribute('aria-label', 'Something from another look is hiding here');
  button.append(drawing);
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    findSecret(place);
    button.classList.remove('wiggle');
    //reading the size restarts the animation if you click it again
    void button.offsetWidth;
    button.classList.add('wiggle');
  });
  parent.append(button);
  return button;
}

//the two colours you used most in your swatch, or purple and green if you didnt make one
const PURPLE = '#6f3fa8';
const LIGHT_GREEN = '#7ccf5a';
//cream gets skipped, this fixes the yarn looking like skin
const CREAM = '#f3e3bf';

function swatchColours() {
  const counts = {};
  try {
    for (const colour of JSON.parse(localStorage.getItem('swatch')).flat()) {
      if (colour !== CREAM && /^#[0-9a-f]{6}$/.test(colour)) {
        counts[colour] = (counts[colour] || 0) + 1;
      }
    }
  } catch {}
  const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  if (top.length === 1) {
    //stripes need two colours, purple goes with gold and green, light green goes with the rest
    const isLight = ['#e9a92f', '#5d7a3a'].includes(top[0]);
    return [top[0], isLight ? PURPLE : LIGHT_GREEN];
  }
  return top.length ? top.slice(0, 2) : [PURPLE, LIGHT_GREEN];
}
