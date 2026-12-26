//runs the animation and starts everything
let startTime;
let lastWidth = innerWidth;
let lastHeight = innerHeight;

function frame(now) {
  startTime ??= now;
  if (nameCloth.done < nameCloth.cols * nameCloth.rows) {
    knitName(reducedMotion ? 1 : clamp((now - startTime) / 3400));
  }
  const box = scarfBox.getBoundingClientRect();
  const top = box.top;
  rowsWanted = clamp((innerHeight * 0.86 - top) / scarf.stitchH, 0, scarf.rows);
  //this fixes the scarf never finishing on tall screens, at the bottom of the page we just finish it
  if (scrollY + innerHeight > document.documentElement.scrollHeight - 30) {
    rowsWanted = scarf.rows;
  }
  //the button only shows once the scarf is finished
  pullButton.classList.toggle('ready', rowsDone >= scarf.rows - 0.01 || rowsGone > 0);
  rowsWanted = Math.max(rowsWanted, rowsDone);
  rowsDone = reducedMotion
    ? scarf.rows
    : Math.min(rowsWanted, rowsDone + Math.max(0.09, (rowsWanted - rowsDone) * 0.085));
  if (rowsGone > 0) {
    rowsDone = scarf.rows - rowsGone;
  }
  if (!reducedMotion) {
    findMouse(box);
    rippleAmount += ((hovering ? 1 : 0) - rippleAmount) * 0.07;
    mouseSpeed *= 0.9;
  }
  updateHoodie();
  if (top < innerHeight) {
    drawScarf(now);
  }
  requestAnimationFrame(frame);
}

//wait for the font or the name gets knitted in the wrong one
document.fonts.load('700 40px "Zilla Slab"').then(() => {
  buildName();
  buildScarf();
  requestAnimationFrame(frame);
});

addEventListener('resize', () => {
  if (innerWidth !== lastWidth) {
    lastWidth = innerWidth;
    buildName();
    knitName(1);
    buildScarf();
    fitMaker();
    if (ballStarted) {
      fitFloor();
    }
  } else if (innerHeight > lastHeight) {
    lastHeight = innerHeight;
    sizeCanvas();
  }
});

const solidColour = '#a3325f';

//no wipe here, switching themes just fades
const wipe = null;
