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
    fill([[147, 408], [724, 95], [724, 424], [147, 737]], color);
    fill([[724, 95], [1301, 408], [1301, 737], [724, 424]], shade(color, -24));
    fill([[147, 408], [724, 95], [1301, 408], [1301, 415], [724, 102], [147, 415]], shade(color, 18));
    fill([[147, 726], [724, 413], [1301, 726], [1301, 737], [724, 424], [147, 737]], "#ad8263");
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

  return { defaults, isValid, draw };
})();
