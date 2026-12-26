//all the pixel art, each letter is one pixel and PALETTE says what colour it is
//a dot means see through
const canvas = $('#cv');
const screen = canvas.getContext('2d');
const world = $('#world');

//the big letters of the name you can jump on, 1 is a block and 0 is empty
const LETTERS = {
  N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  I: ['111', '010', '010', '010', '010', '010', '111'],
};

const PALETTE = {
  k: '#1d2433',
  o: '#e8622c',
  O: '#b8431c',
  s: '#2a1a22',
  w: '#fff',
  b: '#33507f',
  B: '#223a62',
  y: '#ffd447',
  Y: '#d69a1e',
  r: '#d8412f',
  R: '#8e2419',
  g: '#4c9b4a',
  G: '#2c6b3c',
  t: '#c98a4b',
  T: '#8f5a2d',
  c: '#f3e6c8',
  p: '#ea6f93',
  P: '#b0436a',
  l: '#a9dcd3',
  v: '#6b4a8c',
  e: '#8a93a3',
  E: '#5b6476',
  n: '#e3b071',
  N: '#b57f42',
};

//turns the rows of letters into a tiny picture
const makeSprite = (rows, palette = PALETTE) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(...rows.map((row) => row.length));
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d');
  rows.forEach((row, rowIndex) =>
    [...row].forEach((letter, column) => {
      if (letter !== '.' && letter !== ' ') {
        ctx.fillStyle = palette[letter];
        ctx.fillRect(column, rowIndex, 1, 1);
      }
    }),
  );
  return canvas;
};

const flipSprite = (sprite) => {
  const flipped = document.createElement('canvas');
  flipped.width = sprite.width;
  flipped.height = sprite.height;
  const ctx = flipped.getContext('2d');
  ctx.translate(sprite.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(sprite, 0, 0);
  return flipped;
};

//the player is a head plus a body plus legs so we only draw the legs again for walking
const HEAD = [
  '....oooooo....',
  '...oooooooo...',
  '..oooooooooO..',
  '..ooossssssO..',
  '..oossssssss..',
  '..oosswsswss..',
  '..oosswsswss..',
  '..oossssssss..',
  '..Oooossssso..',
  '...Ooooooo....',
];

const BODY = [
  '..Ooooooooo...',
  '.OoooocoocoO..',
  '.OoooocooooO..',
  '.OooooooooO...',
  '..OoOOOOOoO...',
];

const AIR = [
  '.Oooooooooo.o.',
  'OOoooocoocooo.',
  'O.oooocoooo...',
  '..ooooooooo...',
  '..OoOOOOOoO...',
];

const LEGS = {
  i: ['...bbb.bbb....', '...bbb.bbb....', '...ccc.ccc....'],
  a: ['...bbbbbb.....', '..bbb..bbb....', '..cc....ccc...'],
  b: ['....bbbbb.....', '....bbbb......', '....cccc......'],
  c: ['..bbbb.bbb....', '.bbb....bbb...', '.cc......cc...'],
  j: ['..bbb..bbbb...', '..bbb....ccc..', '..ccc.........'],
};

const PLAYER_SPRITES = {};
for (const k in LEGS) {
  PLAYER_SPRITES[k] = [makeSprite([...HEAD, ...(k === 'j' ? AIR : BODY), ...LEGS[k]])];
}

PLAYER_SPRITES.blink = [makeSprite([...HEAD.map((r) => r.replace(/w/g, 's')), ...BODY, ...LEGS.i])];
PLAYER_SPRITES.climb = [
  makeSprite([
    '....oooooo....',
    '...oooooooo...',
    '..oooooooooo..',
    '..oooooooooo..',
    '..OooooooooO..',
    '..OooooooooO..',
    '...OoooooO.oo.',
    '.oo.OOOOOO.oo.',
    '.ooOooooooOoo.',
    '..OooooooooO..',
    '..OooooooooO..',
    '...oooooooo...',
    '...ooooooo....',
    '...OOOOOOO....',
    '...bbb.bbb....',
    '...bbb.ccc....',
    '...ccc........',
    '..............',
  ]),
];

//sitting cross legged with both hands in front
PLAYER_SPRITES.sit = [
  makeSprite([
    '..............',
    ...HEAD,
    '..Ooooooooo...',
    '.OoooooooooO..',
    '.OooOooooOoO..',
    '.OOooooooooO..',
    '..bbbbbbbbbb..',
    '.bbbbbbbbbbbb.',
    '.bbBBBBBBBBbb.',
  ]),
];

for (const k in PLAYER_SPRITES) {
  PLAYER_SPRITES[k].push(flipSprite(PLAYER_SPRITES[k][0]));
}

//the six things you can find, one per project, same order as the projects
const ITEM_SPRITES = [
  ['y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yryyryyry', 'YYYYYYYYY', 'YYYYYYYYY'],
  [
    '..........',
    '......kk..',
    '.....kpk..',
    '....kpk...',
    '...ntk....',
    '..nntk....',
    '.nnt......',
    '.nt.......',
  ],
  ['.wwwwwww.', 'wwwwwwwww', 'wwkwkwkww', 'wwwwwwwww', '.wwwwwww.', '..ww.....', '..w......'],
  [
    '...ggg...',
    '..gwggg..',
    '.gwgggGg.',
    '.gggggGg.',
    '.ggggGGg.',
    '..gGGGg..',
    '...eee...',
    '...EEE...',
    '...eee...',
  ],
  ['....ww...', '....www..', '....w.w..', '....w....', '..www....', '.wwww....', '.www.....'],
  [
    '...gg....',
    '.g.gGgg..',
    'gGg.Gg...',
    '.GG.G....',
    '...GG....',
    '.tTTTTt..',
    '.tttttt..',
    '..tttt...',
  ],
].map((r) => makeSprite(r));
const ITEM_NAMES = [
  'a crown',
  'a paintbrush',
  'a good answer',
  'a green light',
  'a song',
  'a seedling',
];

//one body for everyone, you just pass the hair, skin and shirt colours
const makePerson = (colours) =>
  makeSprite(
    [
      '..hhhh..',
      '.hhhhhh.',
      '.hffffh.',
      '.fkffkf.',
      '.ffffff.',
      '..ffff..',
      '.cccccc.',
      'cccccccc',
      'cccccccc',
      '.cccccc.',
      '.kk..kk.',
      '.kk..kk.',
    ],
    { ...PALETTE, h: colours[0], f: colours[1], c: colours[2] },
  );
const CLUB_MEMBERS = [
  ['#223a62', '#8d5a3b', '#d8412f'],
  ['#5b3a29', '#6b4226', '#ffd447'],
  ['#1d2433', '#d9a072', '#4c9b4a'],
  ['#8e2419', '#5a3522', '#a9dcd3'],
  ['#3a2a20', '#c58b5f', '#ea6f93'],
  ['#1d2433', '#7a4a2f', '#efe0b9'],
  ['#c98a4b', '#e8b98d', '#33507f'],
].map(makePerson);
const RIVALS = [
  makePerson(['#223a62', '#d9a072', '#a9dcd3']),
  makePerson(['#8e2419', '#8d5a3b', '#ffd447']),
];

//the angry support ticket has two frames so it looks like its walking
const TICKET_SPRITES = [0, 1].map((i) =>
  makeSprite([
    'cccccccccc',
    'crrrrrrrrc',
    'cccccccccc',
    'ckkccccckk',
    'cckccccckc',
    'cccccccccc',
    'ccckkkkccc',
    'cckcccckcc',
    'cccccccccc',
    'ceeeeeeccc',
    'c.cc.cc.cc',
    i ? '..k....k..' : '...k..k...',
    i ? '.kk...kk..' : '..kk.kk...',
  ]),
);

const ROBOT = makeSprite([
  '......r.......',
  '......e.......',
  '..eeeeeeeee...',
  '..ekkkkkkke...',
  '..eklkkklke...',
  '..ekkkkkkke...',
  '..ekklllkke...',
  '..eeeeeeeee...',
  '....EEEE......',
  '.eeeeeeeeeeeee',
  '.eEEEEEEEe..ee',
  '.eEyErEgEe....',
  '.eEEEEEEEe....',
  '.eeeeeeeee....',
  '..kkk.kkk.....',
  '..kkk.kkk.....',
]);
const TREE = makeSprite([
  '.......gg.......',
  '.....gggggg.....',
  '....gggggggG....',
  '...gggGggggGG...',
  '..ggggggggGgGG..',
  '..gGggggGggggG..',
  '.gggggggggggGGG.',
  '.ggggGggggGggGG.',
  '.GgggggggggggGG.',
  '..GGgggGgggGGG..',
  '...GGGggGGGGG...',
  '.....GTtTGG.....',
  '......TtT.......',
  '......TtT.......',
  '......TtT.......',
  '......TtT.......',
  '.....TTttT......',
]);

//the picture the robot is trying to copy in the PromptForward room
const TARGET_PICTURE = [
  'bbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbyyybb',
  'bbwwwbbbbbyyyyyb',
  'bwwwwwbbbbyyyyyb',
  'bbbbbbbbbbbyyybb',
  'bbbbbbbbbbbbbbbb',
  'bbbbbebbbbbbbbbb',
  'bbbbeeebbbbbebbb',
  'bbbewweebbbeeebb',
  'bbeeeeeeebeeeeeb',
  'beeeeeeeeeeeeeee',
  'gggggggggggggggg',
  'ggGggggggrgggggg',
  'gggggggGggggyggg',
  'ggrgggggggggggGg',
  'gggggGgggggggggg',
];

//tiny numbers for the rejected requests sign
const DIGITS = {
  0: ['111', '101', '101', '101', '111'],
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '011', '001', '111'],
  4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '001', '010', '010'],
  8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'],
};
