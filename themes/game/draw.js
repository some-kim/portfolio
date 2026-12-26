//draws one frame, the saved background first and then everything that moves
function draw() {
  const viewTop = Math.max(0, Math.floor(scrollY / pixelSize) - 4);
  const viewHeight = Math.min(worldHeight - viewTop, Math.ceil(innerHeight / pixelSize) + 8);
  const ctx = screen;
  const me = player;
  if (viewHeight <= 0) {
    return;
  }
  ctx.drawImage(background, 0, viewTop, worldWidth, viewHeight, 0, viewTop, worldWidth, viewHeight);
  //skip rooms nobody can see, this keeps it smooth on phones
  const onScreen = (r) => r.y < viewTop + viewHeight && r.y + r.h > viewTop;
  if (viewTop < roofY) {
    //the city windows turn into the game of life after you find all six items
    for (let i = 0; i < cityWindows.length; i++) {
      const [windowX, windowY] = cityWindows[i];
      const on = cityLife.c
        ? cityLife.c[(Math.floor(windowY / 6) % 40) * 60 + (Math.floor(windowX / 5) % 60)]
        : (i * 7919) % 11 === 0;
      rect(ctx, on ? '#ffe58a' : '#5f9aa1', windowX, windowY, 3, 4);
    }
    rect(ctx, '#efe0b9', buildingX - 4, roofY, buildingWidth + 8, 4);
    ctx.drawImage(
      background,
      buildingX - 4,
      roofY - 7,
      buildingWidth + 8,
      9,
      buildingX - 4,
      roofY - 7,
      buildingWidth + 8,
      9,
    );
    //name blocks turn gold after you step on them
    for (const block of letters) {
      const drop = Math.round(block.d);
      rect(ctx, block.lit ? '#ffd447' : '#d8412f', block.x, block.y + drop, block.s, block.s);
      rect(ctx, block.lit ? '#fff' : '#f07a5e', block.x, block.y + drop, block.s - 1, 1);
      rect(
        ctx,
        block.lit ? '#d69a1e' : '#8e2419',
        block.x,
        block.y + drop + block.s - 1,
        block.s,
        1,
      );
      rect(
        ctx,
        block.lit ? '#d69a1e' : '#8e2419',
        block.x + block.s - 1,
        block.y + drop,
        1,
        block.s,
      );
    }
  }
  const questRoom = rooms[0];
  if (onScreen(questRoom)) {
    const cheering = questRoom.cheer > clock;
    const hop = (index) =>
      cheering
        ? Math.abs(Math.round(Math.sin(clock / 6 + index) * 5))
        : Math.floor(clock / 40 + index) % 2;
    ctx.drawImage(RIVALS[0], questRoom.a + questRoom.u / 2 - 4, questRoom.floorY - 26 - hop(0));
    ctx.drawImage(RIVALS[1], questRoom.a + questRoom.u * 2.5 - 4, questRoom.floorY - 21 - hop(1.6));
  }
  const promptRoom = rooms[1];
  if (onScreen(promptRoom)) {
    const random = seededRandom(4);
    for (let j = 0; j < 16; j++) {
      for (let index = 0; index < 16; index++) {
        const chance = random();
        const z = random();
        rect(
          ctx,
          chance < promptRoom.progress * 1.02
            ? PALETTE[TARGET_PICTURE[j][index]]
            : ['#ea6f93', '#ffd447', '#33507f', '#f3e6c8', '#4c9b4a'][Math.floor(z * 5)],
          promptRoom.attemptX + index,
          promptRoom.floorY - 41 + j,
          1,
          1,
        );
      }
    }
    ctx.drawImage(
      ROBOT,
      promptRoom.attemptX + (isMobile ? 21 : 23),
      promptRoom.floorY - 16 - (promptRoom.press && clock % 10 < 5 ? 1 : 0),
    );
    rect(
      ctx,
      '#ffd447',
      promptRoom.buttonX + 2,
      promptRoom.floorY - (promptRoom.press ? 4 : 7),
      12,
      promptRoom.press ? 1 : 4,
    );
    rect(ctx, '#1d2433', promptRoom.attemptX, promptRoom.floorY - 49, 16, 3);
    rect(ctx, '#4c9b4a', promptRoom.attemptX, promptRoom.floorY - 49, 16 * promptRoom.progress, 3);
  }
  const ticketRoom = rooms[2];
  if (onScreen(ticketRoom) && ticketRoom.ticket) {
    ctx.drawImage(
      TICKET_SPRITES[Math.floor(clock / 9) % 2],
      Math.round(ticketRoom.ticket.x),
      ticketRoom.floorY - 13,
    );
  }
  const serverRoom = rooms[3];
  if (onScreen(serverRoom) && serverRoom.racks) {
    for (const ball of serverRoom.balls) {
      rect(ctx, ball.ok ? '#8ff0a4' : '#ff7a66', ball.x - 1, ball.y - 3, 3, 3);
    }
    serverRoom.racks.forEach((rack, index) => {
      for (let v = 4; v < rack.h - 2; v += 5) {
        rect(
          ctx,
          serverRoom.on
            ? Math.floor(clock / 9 + v + index) % 3
              ? '#8ff0a4'
              : '#2c7d66'
            : index
              ? '#2c7d66'
              : clock % 20 < 10
                ? '#d8412f'
                : '#8e2419',
          rack.x + 3,
          serverRoom.floorY - rack.h + v + 1,
          2,
          1,
        );
      }
    });
    const count = String(serverRoom.rejected).padStart(3, '0');
    const signX = serverRoom.racks[1].x - 2;
    const signY = serverRoom.floorY - (isMobile ? 60 : 56);
    rect(ctx, '#12171f', signX, signY, 19, 11);
    [...count].forEach((c, index) =>
      DIGITS[c].forEach((g, j) =>
        [...g].forEach(
          (z, i) =>
            z === '1' &&
            rect(
              ctx,
              serverRoom.rejected ? '#ff7a66' : '#8ff0a4',
              signX + 3 + index * 5 + i,
              signY + 3 + j,
              1,
              1,
            ),
        ),
      ),
    );
  }
  const deskRoom = rooms[8];
  if (onScreen(deskRoom)) {
    deskRoom.screens.forEach(([a, b], index) => {
      rect(ctx, '#a9dcd3', a, b, 16, 10);
      if (index === 0) {
        for (let i = 0; i < 5; i++) {
          const viewHeight = 2 + Math.round(3 + 3 * Math.sin(clock / 30 + i));
          rect(ctx, '#33507f', a + 1 + i * 3, b + 9 - viewHeight, 2, viewHeight);
        }
      }
      if (index === 1) {
        for (let i = 0; i < 3; i++) {
          const n = Math.min(12, Math.max(0, ((clock / 5) % 48) - i * 12));
          rect(ctx, i % 2 ? '#d8412f' : '#1d2433', a + 2, b + 2 + i * 3, n, 1);
        }
      }
      if (index === 2) {
        const o = clock % 120 < 60;
        rect(ctx, o ? '#1f6652' : '#8a93a3', a + 4, b + 3, 8, 4);
        rect(ctx, '#fff', o ? a + 9 : a + 4, b + 3, 3, 4);
      }
    });
  }
  const clubRoom = rooms[9];
  if (onScreen(clubRoom)) {
    const here = Math.abs(me.y - clubRoom.floorY) < 40 && me.y > clubRoom.y;
    clubRoom.crew.forEach((memberX, i) => {
      const near = here && Math.abs(me.x - memberX - 4) < 34;
      const hop = reducedMotion
        ? 0
        : near
          ? Math.abs(Math.round(Math.sin(clock / 7 + i) * 6))
          : Math.floor(clock / 36 + i) % 2;
      ctx.drawImage(CLUB_MEMBERS[i], memberX, clubRoom.floorY - 12 - hop);
    });
  }
  const flowerRoom = rooms[4];
  if (onScreen(flowerRoom)) {
    flowerRoom.flowers.forEach((flower) => {
      const top = flowerRoom.floorY - 9 - flower.h;
      const s = Math.round(flower.s);
      for (let v = 0; v < flower.h; v++) {
        rect(
          ctx,
          '#2c6b3c',
          flower.x - 1 + flower.s * (v / flower.h) ** 2,
          flowerRoom.floorY - 9 - v,
          2,
          1,
        );
      }
      rect(ctx, '#4c9b4a', flower.x - 5, flowerRoom.floorY - 14, 4, 2);
      rect(ctx, '#4c9b4a', flower.x + 1, flowerRoom.floorY - 16, 4, 2);
      const a = flower.x + s;
      rect(ctx, flower.c, a - 5, top - 3, 10, 4);
      rect(ctx, flower.c, a - 2, top - 6, 4, 10);
      rect(ctx, flower.c, a - 4, top - 5, 8, 8);
      rect(ctx, flower.c === '#ffd447' ? '#8f5a2d' : '#ffd447', a - 1, top - 2, 3, 3);
    });
  }
  const seedRoom = rooms[5];
  if (onScreen(seedRoom)) {
    seedRoom.stumps.forEach((stump) => {
      rect(ctx, '#8f5a2d', stump.x + 3, seedRoom.floorY - 7, 10, 7);
      rect(ctx, '#e3b071', stump.x + 2, seedRoom.floorY - 7, 12, 2);
      rect(ctx, '#b57f42', stump.x + 6, seedRoom.floorY - 7, 4, 1);
      if (stump.grown > 0) {
        const w = 16;
        const hh = Math.round(17 * stump.grown * 1.9);
        const ww = Math.round(16 * stump.grown * 1.7);
        ctx.drawImage(
          TREE,
          0,
          0,
          w,
          17,
          stump.x + 8 - Math.round(ww / 2),
          seedRoom.floorY - hh,
          ww,
          hh,
        );
      }
    });
  }
  const lastRoom = rooms[6];
  if (onScreen(lastRoom)) {
    rect(ctx, '#12171f', lastRoom.cabinetX + 3, lastRoom.floorY - 35, 26, 18);
    for (let j = 0; j < 18; j++) {
      for (let index = 0; index < 26; index++) {
        if (arcadeLife.c[j * 26 + index]) {
          rect(ctx, '#8ff0a4', lastRoom.cabinetX + 3 + index, lastRoom.floorY - 35 + j, 1, 1);
        }
      }
    }
  }
  for (const door of doors) {
    if (playing && Math.abs(me.x - door.x - 7) < 10 && Math.abs(me.y - door.y - 24) < 3) {
      const b = door.y - 10 - (Math.floor(clock / 20) % 2);
      rect(ctx, '#ffd447', door.x + 6, b, 2, 1);
      rect(ctx, '#ffd447', door.x + 5, b + 1, 4, 1);
      rect(ctx, '#ffd447', door.x + 4, b + 2, 6, 1);
      rect(ctx, '#ffd447', door.x + 6, b + 3, 2, 3);
    }
  }
  for (const i of items) {
    if (!foundItems.has(i.i)) {
      ctx.drawImage(
        ITEM_SPRITES[i.i],
        Math.round(i.x),
        Math.round(i.y + (reducedMotion ? 0 : Math.sin(clock / 16 + i.i) * 1.6)),
      );
    }
  }
  //pick which drawing of the player to use
  const standing = Math.abs(me.vx) < 0.12;
  const pose = me.ladder
    ? 'climb'
    : !me.ground
      ? 'j'
      : standing
        ? isCrocheting()
          ? 'sit'
          : clock % 190 < 7
          ? 'blink'
          : 'i'
        : ['a', 'b', 'c', 'b'][Math.floor(me.walk) % 4];
  const sprite = PLAYER_SPRITES[pose][me.ladder ? Math.floor(me.walk) % 2 : me.face];
  const squash = Math.round(me.squash);
  const bob = pose === 'b' ? 1 : 0;
  //blink for a second after getting hit
  if (!(me.safe > clock && clock % 6 < 3)) {
    ctx.drawImage(
      sprite,
      Math.round(me.x) - 7 - Math.max(-2, Math.ceil(squash / 2)),
      Math.round(me.y) - 18 + squash - bob,
      14 + 2 * Math.max(-2, Math.ceil(squash / 2)),
      18 - squash,
    );
    if (hasScarf()) {
      drawNeckScarf(
        ctx,
        Math.round(me.x) - 7,
        Math.round(me.y) - 18 + squash - bob + (pose === 'sit' ? 1 : 0),
        me.face,
        Math.abs(me.vx) * 1.6,
        //no tail while sitting, this fixes the scarf and the blanket turning into one blob
        pose === 'sit' ? 0 : 6,
      );
    }
  }
  //goes last so the blanket sits on top of their lap
  if (pose === 'sit') {
    drawCrochetBreak(ctx);
  }
  //n means its a music note, the rest are just squares
  for (const p of particles) {
    if (p.n) {
      rect(ctx, p.c, p.x, p.y, 1, 6);
      rect(ctx, p.c, p.x, p.y, 4, 2);
      rect(ctx, p.c, p.x - 2, p.y + 5, 3, 2);
    } else {
      rect(ctx, p.c, p.x, p.y, p.s, p.s);
    }
  }
}
