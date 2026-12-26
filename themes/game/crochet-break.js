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

//the scarf theyre making gets longer the longer you wait
function drawCrochetBreak(ctx) {
  const me = player;
  const direction = me.face ? -1 : 1;
  const x = Math.round(me.x);
  const y = Math.round(me.y);
  const time = me.idle - SIT_AFTER;
  //this fixes the yarn floating in the air when you sit near an edge
  const edge = me.on || { x: 0, w: worldWidth };
  const dot = (colour, away, up, wide = 1, tall = 1) => {
    const left = direction > 0 ? x + away : x - away - wide;
    if (left >= edge.x - 3 && left + wide <= edge.x + edge.w + 3) {
      rect(ctx, colour, left, y - up, wide, tall);
    }
  };
  //the ball behind them with yarn going to their hands
  dot('#d69a1e', -13, 5, 5, 5);
  dot('#ffd447', -12, 5, 3, 5);
  dot('#ffd447', -13, 4, 5, 3);
  dot('#d69a1e', -12, 3, 3, 1);
  dot('#d69a1e', -8, 1, 3, 1);
  const rows = Math.min(16, 2 + Math.floor(time / 45));
  for (let i = 0; i < rows; i++) {
    const colour = yarnColours[Math.floor(i / 2) % 2];
    //hangs down from the hands first and then lies on the floor
    if (i < 6) {
      dot(colour, 5, 7 - i, 3);
    } else {
      dot(colour, 8 + i - 6, 2, 1, 2);
    }
  }
  const poke = clock % 24 < 12 ? 0 : 1;
  dot('#b8431c', 4, 7, 2);
  dot('#e9edf0', 4 + poke, 8 + poke, 5);
  dot('#8a93a3', 8 + poke, 9 + poke);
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
