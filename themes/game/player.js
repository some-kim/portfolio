//moves the player one tick, runs 60 times a second no matter how fast the screen is
function step() {
  clock++;
  const me = player;
  let goLeft = keys.left;
  let goRight = keys.right;
  if (me.goal != null) {
    if (Math.abs(me.goal - me.x) < 2) {
      me.goal = null;
    } else if (me.goal < me.x) {
      goLeft = 1;
    } else {
      goRight = 1;
    }
    if (me.goal != null && me.stuck > 30) {
      me.goal = null;
    }
  }
  if (me.hurt > 0) {
    me.hurt--;
    goLeft = goRight = 0;
  }
  const ladder = ladders.find(
    (near) => Math.abs(me.x - near.x - 6) < 8 && me.y > near.y - 1 && me.y <= near.bottom + 1,
  );
  //grab the ladder, x y is the top of it and bottom is the bottom
  if (!me.ladder && ladder && !me.hurt) {
    if (
      (keys.down && me.y < ladder.bottom - 1) ||
      (keys.up && me.y > ladder.y + 4 && me.y <= ladder.bottom && me.ground)
    ) {
      me.ladder = ladder;
      me.vx = me.vy = 0;
      me.jumpBuffer = 0;
    }
  }
  if (me.ladder) {
    const near = me.ladder;
    me.x += (near.x + 6 - me.x) * 0.35;
    const climbing = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    me.y += climbing * 1.7;
    me.walk += Math.abs(climbing) * 0.14;
    me.ground = false;
    if (me.y <= near.y) {
      me.y = near.y;
      me.ladder = null;
      me.ground = true;
      me.vy = 0;
      keys.up = false;
      me.jumpBuffer = 0;
    } else if (me.y >= near.bottom) {
      me.y = near.bottom;
      me.ladder = null;
      me.ground = true;
      me.vy = 0;
      keys.down = false;
    } else if ((goLeft || goRight) && !climbing) {
      me.ladder = null;
      me.vy = 0;
    }
  } else {
    const direction = (goRight ? 1 : 0) - (goLeft ? 1 : 0);
    me.vx += (direction * 1.75 - me.vx) * (me.ground ? 0.24 : 0.13);
    if (direction) {
      me.face = direction < 0 ? 1 : 0;
    }
    if (me.hurt) {
      me.vx *= 0.96;
    }
    const oldX = me.x;
    me.x = clamp(
      me.x + me.vx,
      buildingX + (me.y <= roofY ? -2 : 7),
      buildingX + buildingWidth - (me.y <= roofY ? -2 : 7),
    );
    me.walk += Math.abs(me.x - oldX) * 0.105;
    if (me.ground) {
      me.coyoteTime = 6;
    } else {
      me.coyoteTime--;
    }
    if (me.jumpBuffer > 0) {
      me.jumpBuffer--;
      if (me.coyoteTime > 0) {
        me.vy = -3.75;
        me.ground = false;
        me.coyoteTime = 0;
        me.jumpBuffer = 0;
        me.squash = -3;
        beep(260, 0.14, 'square', 0.04, 520);
        burst(me.x, me.y, 4, ['#fff', '#efe0b9'], 0.7);
      }
    }
    //let go early for a small jump, hold it for a big one
    if (!keys.up && me.vy < -1.4 && !me.goal && playing) {
      me.vy *= 0.86;
    }
    me.vy = Math.min(5, me.vy + 0.215);
    const oldY = me.y;
    me.y += me.vy;
    const wasOnGround = me.ground;
    me.ground = false;
    if (me.vy >= 0) {
      let landing = null;
      //only catch the player on the way down, and use where they were last tick
      //this fixes falling through thin platforms when youre going fast
      for (const platform of platforms) {
        if (
          me.x > platform.x - 3 &&
          me.x < platform.x + platform.w + 3 &&
          oldY <= platform.y + 0.5 &&
          me.y >= platform.y &&
          (!landing || platform.y < landing.y)
        ) {
          landing = platform;
        }
      }
      if (landing) {
        if (!wasOnGround && me.vy > 1.2) {
          me.squash = Math.min(4, me.vy);
          onLand(landing);
          burst(me.x, landing.y, 3, ['#fff', '#efe0b9'], 0.6);
        }
        me.y = landing.y;
        me.vy = 0;
        me.ground = true;
        me.on = landing;
        if (landing.block && !landing.block.lit) {
          landing.block.lit = 1;
          landing.block.d = 2;
          beep(392 + letters.filter((block) => block.lit).length * 18, 0.1, 'triangle', 0.09);
        }
      }
    }
  }
  countIdleTime();
  me.squash *= 0.78;
  letters.forEach((block) => (block.d *= 0.88));
  //pick up items by touching them
  for (const item of items) {
    if (
      !foundItems.has(item.i) &&
      !item.hide &&
      Math.abs(me.x - item.x - 4) < 11 &&
      me.y > item.y - 2 &&
      me.y - 18 < item.y + 9
    ) {
      foundItems.add(item.i);
      drawBag();
      burst(item.x + 4, item.y + 4, 18, ['#ffd447', '#fff', '#d8412f'], 2);
      beep(660, 0.1);
      setTimeout(() => beep(880, 0.1), 80);
      setTimeout(() => beep(1320, 0.22), 160);
      if (item.i === 0) {
        rooms[0].cheer = clock + 260;
      }
      if (item.i === 5) {
        rooms[5].growing = 1;
      }
      showMessage(
        foundItems.size === 6
          ? 'All six! Go up to the roof and look at the city.'
          : `You found ${ITEM_NAMES[item.i]}. ${6 - foundItems.size} to go.`,
        foundItems.size === 6 ? 9000 : 3200,
      );
      if (foundItems.size === 6) {
        newLife(cityLife, 60, 40, 7);
      }
    }
  }
  updateRooms();
  particles = particles.filter((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += particle.g;
    return --particle.l > 0;
  });
  //the game of life moves slower than the player, if it gets stuck we start a new one
  if (clock % 14 === 0) {
    if (stepLife(arcadeLife) < 9) {
      arcadeLife.calm = (arcadeLife.calm || 0) + 1;
    }
    if (arcadeLife.calm > 8) {
      newLife(arcadeLife, 26, 18, clock);
      arcadeLife.calm = 0;
    }
    if (cityLife.c && stepLife(cityLife) < 8) {
      if ((cityLife.calm = (cityLife.calm || 0) + 1) > 10) {
        newLife(cityLife, 60, 40, clock);
        cityLife.calm = 0;
      }
    }
  }
}

//some platforms do something when you land on them, like the podium and the servers
function onLand(platform) {
  beep(120, 0.07, 'triangle', 0.08, 70);
  if (platform.top) {
    rooms[0].cheer = clock + 200;
    burst(player.x, player.y - 24, 22, ['#ffd447', '#d8412f', '#a9dcd3', '#fff'], 2.2);
  }
  if (platform.rack && !rooms[3].on) {
    rooms[3].on = 1;
    showMessage('Traffic is now shared between the servers.');
    beep(523, 0.08);
    setTimeout(() => beep(784, 0.16), 80);
  }
}

//the stuff in the rooms that moves even when you stand still
function updateRooms() {
  const me = player;
  const promptRoom = rooms[1];
  const standing =
    Math.abs(me.x - promptRoom.buttonX - 8) < 10 && Math.abs(me.y - promptRoom.floorY) < 2;
  promptRoom.press = standing;
  if (standing && promptRoom.progress < 1) {
    promptRoom.progress = Math.min(1, promptRoom.progress + 0.008);
    if (clock % 7 === 0) {
      beep(180 + promptRoom.progress * 500, 0.05, 'square', 0.03);
    }
    if (promptRoom.progress === 1 && !items.some((item) => item.i === 1)) {
      addItem(1, promptRoom.buttonX + 3, promptRoom.floorY - 46);
      showMessage('A 100% match. Grab the paintbrush.');
      burst(promptRoom.attemptX + 8, promptRoom.floorY - 34, 20, ['#ffd447', '#fff'], 2);
    }
  }
  //the ticket walks back and forth between l and r, touching it knocks you back
  //safe gives you a second so it cant hit you over and over
  const ticketRoom = rooms[2];
  const ticket = ticketRoom.ticket;
  if (ticket) {
    ticket.x += ticket.d * 0.42;
    if (ticket.x > ticket.r) {
      ticket.d = -1;
    }
    if (ticket.x < ticket.l) {
      ticket.d = 1;
    }
    if (
      !me.hurt &&
      !(me.safe > clock) &&
      me.y > ticketRoom.floorY - 10 &&
      me.y <= ticketRoom.floorY + 1 &&
      Math.abs(me.x - ticket.x - 5) < 9
    ) {
      me.hurt = 34;
      me.safe = clock + 90;
      me.vx = me.x < ticket.x + 5 ? -3 : 3;
      me.vy = -2.6;
      me.ground = false;
      me.goal = null;
      burst(me.x, me.y - 12, 12, ['#fff', '#cbe9d1'], 1.8, 0.02);
      showMessage('That support ticket is not happy. Jump over it.');
      beep(300, 0.25, 'sawtooth', 0.05, 90);
    }
  }
  //requests rain on the first server until you turn on the sharing, same idea as the real project
  const serverRoom = rooms[3];
  if (serverRoom.racks) {
    if (clock % 16 === 0) {
      serverRoom.requests = (serverRoom.requests || 0) + 1;
      const k = serverRoom.on ? serverRoom.requests % 3 : 0;
      const rack = serverRoom.racks[k];
      const firstRack = serverRoom.racks[0];
      serverRoom.balls.push({
        x: firstRack.x + firstRack.w / 2,
        y: serverRoom.py,
        targetX: rack.x + rack.w / 2,
        targetY: serverRoom.floorY - rack.h,
        ok: serverRoom.on || serverRoom.requests % 4 === 0,
      });
    }
    if (serverRoom.on && serverRoom.rejected > 0 && clock % 2 === 0) {
      serverRoom.rejected--;
    }
    serverRoom.balls = serverRoom.balls.filter((ball) => {
      ball.y += 1.1;
      ball.x += clamp(ball.targetX - ball.x, -1, 1);
      if (ball.y >= ball.targetY) {
        if (!ball.ok) {
          burst(ball.x, ball.y, 3, ['#d8412f'], 1.4, 0.12);
        }
        return false;
      }
      return true;
    });
  }
  //walking past a flower makes it sway and play a note
  const flowerRoom = rooms[4];
  flowerRoom.flowers.forEach((flower, k) => {
    flower.v += -flower.s * 0.09;
    flower.v *= 0.9;
    flower.s += flower.v;
    const near =
      Math.abs(me.x - flower.x) < 8 &&
      me.y > flowerRoom.floorY - 34 &&
      me.y <= flowerRoom.floorY + 1;
    if (near && !flower.near) {
      flower.v += clamp(me.vx, -2, 2) * 1.1 + 0.4;
      beep([262, 330, 392, 523, 659][k], 0.5, 'triangle', 0.12);
      particles.push({
        x: flower.x,
        y: flowerRoom.floorY - flower.h - 16,
        vx: 0.15 * (k - 2),
        vy: -0.5,
        c: '#16342f',
        l: 46,
        g: 0,
        n: 1,
      });
    }
    flower.near = near;
  });
  if (rooms[5].growing) {
    rooms[5].stumps.forEach(
      (stump, k) => (stump.grown = Math.min(1, stump.grown + (0.006 * (k + 1)) / 2)),
    );
  }
}
