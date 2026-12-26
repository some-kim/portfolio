//if you leave the player alone they sit down and crochet until you move again
const SIT_AFTER = 8 * 60;
const yarnColours = scarfColours();

const isCrocheting = () => player.idle > SIT_AFTER;

function countIdleTime() {
  const me = player;
  const isStill =
    me.ground && !me.ladder && !me.hurt && me.goal == null && Math.abs(me.vx) < 0.1;
  const isPressing = keys.left || keys.right || keys.up || keys.down;
  me.idle = isStill && !isPressing ? (me.idle || 0) + 1 : 0;
}

//the blanket in their lap gets bigger the longer you wait
function drawCrochetBreak(ctx) {
  const me = player;
  const left = Math.round(me.x) - 7;
  const top = Math.round(me.y) - 18;
  //this fixes the yarn floating in the air when you sit near an edge
  const edge = me.on || { x: 0, w: worldWidth };
  const dot = (colour, column, row, wide = 1, tall = 1) => {
    const x = left + (me.face ? 14 - column - wide : column);
    if (x >= edge.x - 3 && x + wide <= edge.x + edge.w + 3) {
      rect(ctx, colour, x, top + row, wide, tall);
    }
  };
  //the ball of yarn on the floor next to them
  dot('#d69a1e', -6, 13, 5, 5);
  dot('#ffd447', -5, 13, 3, 5);
  dot('#ffd447', -6, 14, 5, 3);
  dot('#d69a1e', -5, 15, 3);
  dot('#d69a1e', -1, 17, 2);
  //stripes go across so it looks like a blanket, this fixes it looking like long striped feet
  const size = Math.min(7, Math.floor((me.idle - SIT_AFTER) / 70));
  const tall = Math.min(5, 2 + size);
  const wide = 6 + 2 * Math.max(0, size - 3);
  for (let row = 0; row < tall; row++) {
    //only the part on their lap gets wide, the top stays between their hands
    const width = row < 2 ? 6 : Math.min(wide, 12);
    dot(PURPLE_AND_GREEN[row % 2], 7 - width / 2, 13 + row, width);
  }
  //both hands and the hook stay low, this fixes it looking like theyre smoking
  const poke = clock % 24 < 12 ? 0 : 1;
  dot('#b8431c', 3, 13, 1, 2);
  dot('#b8431c', 10, 13 - poke, 1, 2);
  dot('#7fe0ea', 9, 14 - poke);
  dot('#7fe0ea', 8, 13 - poke);
  dot('#7fe0ea', 7, 12 - poke);
}

//the scarf you win for finding all four secrets, left and top are the corner of the player
function drawNeckScarf(ctx, left, top, face, swing, length) {
  const dot = (colour, column, row, tall = 1) => {
    ctx.fillStyle = colour;
    ctx.fillRect(left + (face ? 13 - column : column), top + row, 1, tall);
  };
  for (let column = 3; column <= 10; column++) {
    dot(yarnColours[Math.floor(column / 2) % 2], column, 9, 2);
  }
  for (let row = 0; row < length; row++) {
    const lean = Math.round((swing * row) / 5);
    const colour = yarnColours[Math.floor(row / 2) % 2];
    dot(colour, 2 - lean, 10 + row);
    dot(colour, 3 - lean, 10 + row);
  }
}
