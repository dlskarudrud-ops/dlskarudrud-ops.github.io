"use strict";

const roomEnvironment = (() => {
  const defaults = Object.freeze({ wall: 0, floor: 0 });
  const palettes = {
    wall: [
      { name: "청록", color: "#47736b" },
      { name: "세이지", color: "#c4d5b5" },
      { name: "아이보리", color: "#eadfc4" },
      { name: "하늘색", color: "#b2cddd" },
      { name: "라벤더", color: "#c8bcda" },
      { name: "벽돌색", color: "#cf9e8b" }
    ],
    floor: [
      { name: "밝은 오크", color: "#eac8a6" },
      { name: "월넛", color: "#997660" },
      { name: "애쉬", color: "#cbc2ad" },
      { name: "회색 석재", color: "#adbac0" },
      { name: "테라코타", color: "#c98f72" },
      { name: "크림 타일", color: "#f1e4cd" }
    ]
  };
  const canvas = document.getElementById("room-surface");
  const ctx = canvas.getContext("2d");
  const leftWall = { outerX: 147, outerTop: 408, cornerX: 724, cornerTop: 95, height: 329 };
  const wallSlope = (leftWall.cornerTop - leftWall.outerTop) / (leftWall.cornerX - leftWall.outerX);
  const boardHeight = 11;
  const frameWidth = 176;
  const frameHeight = 138;
  const frameClearance = 12;
  const frameStep = { x: frameWidth + 6, y: frameHeight + 8 };
  const windows = new Map();
  const lists = {
    wall: document.getElementById("wall-colors"),
    floor: document.getElementById("floor-colors")
  };
  let choose;

  function isValid(value) {
    return value != null && Object.keys(palettes).every(key =>
      Number.isInteger(value[key]) && value[key] >= 0 && value[key] < palettes[key].length
    );
  }

  function fill(points, color) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach(point => ctx.lineTo(...point));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function shade(color, amount) {
    const hex = Number.parseInt(color.slice(1), 16);
    const channels = [hex >> 16, (hex >> 8) & 255, hex & 255];
    return `rgb(${channels.map(value => Math.max(0, Math.min(255, value + amount))).join(", ")})`;
  }

  function wall(color) {
    const { outerX, outerTop, cornerX, cornerTop, height } = leftWall;
    fill([[outerX, outerTop], [cornerX, cornerTop], [cornerX, cornerTop + height], [outerX, outerTop + height]], color);
    fill([[724, 95], [1301, 408], [1301, 737], [724, 424]], shade(color, -24));
    fill([[147, 408], [724, 95], [1301, 408], [1301, 415], [724, 102], [147, 415]], shade(color, 18));
    fill([[147, 726], [724, 413], [1301, 726], [1301, 737], [724, 424], [147, 737]], "#ad8263");
  }

  function windowSprite(rotation = 0) {
    const handedness = rotation % 2;
    if (windows.has(handedness)) return windows.get(handedness);

    const inset = 5;
    const slant = (frameWidth + 2 * inset) * Math.abs(wallSlope);
    const sprite = document.createElement("canvas");
    sprite.width = frameWidth + 2 * inset;
    sprite.height = Math.ceil(frameHeight + slant + 2 * inset);
    const paint = sprite.getContext("2d");
    paint.setTransform(1, wallSlope, 0, 1, inset, (sprite.height - frameHeight - wallSlope * frameWidth) / 2);

    function rect(x, y, width, height, color) {
      paint.fillStyle = color;
      paint.fillRect(x, y, width, height);
    }

    rect(-2, 3, frameWidth + 4, frameHeight + 2, "#8b946c");
    rect(0, 0, frameWidth, frameHeight, "#604b3f");
    rect(3, 3, frameWidth - 6, frameHeight - 6, "#c3926e");
    rect(5, 5, frameWidth - 10, 4, "#e4bc8e");
    rect(5, 9, 4, frameHeight - 18, "#e4bc8e");
    rect(9, frameHeight - 8, frameWidth - 14, 3, "#936849");
    rect(10, 10, frameWidth - 20, frameHeight - 20, "#798c76");

    const glass = paint.createLinearGradient(0, 13, 0, frameHeight - 13);
    glass.addColorStop(0, "#b1d4cc");
    glass.addColorStop(.48, "#8cae9f");
    glass.addColorStop(1, "#618f8b");
    rect(13, 13, frameWidth - 26, frameHeight - 26, glass);
    rect(13, 19, frameWidth - 26, 6, "#c2dfd0");
    rect(handedness ? frameWidth - 47 : 22, 28, 25, 3, "#c8ded3");

    const middle = frameWidth / 2;
    const rail = frameHeight / 2;
    rect(13, rail - 2, frameWidth - 26, 5, "#e3c299");
    rect(middle - 3, 11, 6, frameHeight - 22, "#e3c299");
    rect(middle + 2, 13, 2, frameHeight - 26, "#98795d");
    const handle = handedness ? middle + 8 : middle - 13;
    rect(handle, rail + 10, 5, 12, "#866143");
    rect(handle + 1, rail + 10, 3, 9, "#f0cb85");
    rect(-1, frameHeight - 4, frameWidth + 2, 4, "#a97353");

    const result = {
      src: sprite.toDataURL(), width: sprite.width, height: sprite.height,
      covers(u, v) {
        const x = (u - .5) * sprite.width;
        const y = (v - .5) * sprite.height - x * wallSlope;
        return Math.abs(x) <= frameWidth / 2 && Math.abs(y) <= frameHeight / 2;
      }
    };
    windows.set(handedness, result);
    return result;
  }

  function windowPosition(x, y) {
    const halfWidth = frameWidth / 2 + frameClearance;
    const halfHeight = frameHeight / 2 + frameClearance;
    const { outerX, outerTop, cornerX, height } = leftWall;
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const px = clamp(x * canvas.width / 100, outerX + halfWidth, cornerX - halfWidth);
    const top = outerTop + wallSlope * (px - outerX);
    const py = clamp(y * canvas.height / 100, top + halfHeight, top + height - boardHeight - halfHeight);
    return { x: px / canvas.width * 100, y: py / canvas.height * 100 };
  }

  function shiftWindow(item, { dx, dy }) {
    const { x, y } = windowPosition(item.x, item.y);
    const destination = windowPosition(x + dx, y);
    const projectedShift = (destination.x - x) * canvas.width / canvas.height * wallSlope;
    return windowPosition(destination.x, y + dy + projectedShift);
  }

  // Compare frames in wall space. The slant of the wall is not part of the glass height.
  function wallPoint(cell) {
    const point = windowPosition(cell.x, cell.y);
    const x = point.x * canvas.width / 100;
    return { x, y: point.y * canvas.height / 100 - wallSlope * x };
  }

  function windowFits(cell, others) {
    const p = wallPoint(cell);
    return others.every(other => {
      const q = wallPoint(other);
      return Math.abs(p.x - q.x) >= frameStep.x - .001 ||
        Math.abs(p.y - q.y) >= frameStep.y - .001;
    });
  }

  function freeWindow(others) {
    // 위쪽부터 채워 두 번째 창문을 놓을 높이를 남긴다.
    const start = windowPosition(38, 0);
    if (windowFits(start, others)) return start;
    const origin = wallPoint(start);
    const occupied = others.map(wallPoint);
    const xs = [origin.x, 0, canvas.width];
    const ys = [origin.y, 0, canvas.height];
    for (const p of occupied) {
      xs.push(p.x - frameStep.x, p.x + frameStep.x);
      ys.push(p.y - frameStep.y, p.y + frameStep.y);
    }
    let best = null, distance = Infinity;
    for (const x of xs) for (const y of ys) {
      const cell = windowPosition(x * 100 / canvas.width, (y + wallSlope * x) * 100 / canvas.height);
      const point = wallPoint(cell);
      const d = Math.hypot(point.x - origin.x, point.y - origin.y);
      if (d < distance && windowFits(cell, others)) {
        best = cell;
        distance = d;
      }
    }
    return best;
  }

  function floorPoint(row, col) {
    return [724 + 577 * (col - row) / 8, 424 + 313 * (col + row) / 8];
  }

  function floor(color) {
    fill([[147, 737], [724, 424], [1301, 737], [724, 1050]], color);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const amount = ((row * 13 + col * 17 + row * col) % 5 - 2) * 4;
        fill([
          floorPoint(row, col), floorPoint(row, col + 1),
          floorPoint(row + 1, col + 1), floorPoint(row + 1, col)
        ], shade(color, amount));
      }
    }
  }

  for (const [category, options] of Object.entries(palettes)) {
    options.forEach(({ name, color }, index) => {
      const button = document.createElement("button");
      const sample = document.createElement("span");
      button.type = "button";
      button.className = "finish-option";
      button.style.setProperty("--finish-sample", color);
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", `${category === "wall" ? "벽지" : "바닥"} ${name}`);
      sample.className = "finish-option__sample";
      sample.setAttribute("aria-hidden", "true");
      button.append(sample, name);
      button.addEventListener("click", () => choose?.(category, index));
      lists[category].append(button);
    });
  }

  function draw(environment, onChange) {
    choose = onChange;
    const values = isValid(environment) ? environment : defaults;
    for (const [category, list] of Object.entries(lists)) {
      Array.from(list.children).forEach((button, index) => {
        button.setAttribute("aria-pressed", String(index === values[category]));
      });
    }
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (values.wall) wall(palettes.wall[values.wall].color);
    if (values.floor) floor(palettes.floor[values.floor].color);
  }

  return { defaults, isValid, draw, windowPosition, windowSprite, shiftWindow, windowFits, freeWindow };
})();
