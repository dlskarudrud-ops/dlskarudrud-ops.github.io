"use strict";

if (new URLSearchParams(location.search).has("embedded")) {
  document.documentElement.dataset.embedded = "true";
}

const byId = id => document.getElementById(id);
const gridSize = 8;
const layoutVersion = 5;
const storageKey = "portfolio.workshopRoom.v";
const floor = { x: 724, y: 424, halfWidth: 577, halfHeight: 313 };
const directions = {
  ArrowLeft: { dr: 1, dc: 0, dx: -2, dy: 0 },
  ArrowUp: { dr: 0, dc: -1, dx: 0, dy: -2 },
  ArrowDown: { dr: 0, dc: 1, dx: 0, dy: 2 },
  ArrowRight: { dr: -1, dc: 0, dx: 2, dy: 0 }
};
const catalog = [
  { file: "lamp", name: "등불", rows: 1, cols: 1, scale: .70, legacyHeight: 9 * 512 / 292 },
  { file: "wardrobe", name: "옷장", rows: 3, cols: 2, scale: .94, legacyHeight: 13 * 512 / 326 },
  { file: "chair", name: "의자", rows: 1, cols: 1, scale: .91, legacyHeight: 10 * 512 / 374 },
  { file: "table", name: "탁자", rows: 1, cols: 1, scale: .96, legacyHeight: 14 * 512 / 500 },
  { file: "bed", name: "침대", rows: 2, cols: 2, scale: .95, legacyHeight: 22 * 486 / 512 },
  { file: "moonchair", name: "달 의자", rows: 1, cols: 1, scale: .92, legacyHeight: 13 * 512 / 379 },
  { file: "rug", name: "러그", rows: 2, cols: 2, scale: 1, placement: "rug" },
  { file: "window", name: "창문", placement: "wall" },
  { file: "wall", name: "벽지", width: 100, placement: "fixed" }
];
const friends = [
  ["companion", "고양이", "53.4%"],
  ["companion-otter", "수달", "46.5%"],
  ["companion-bird", "참새", "49.1%"]
];
const tones = ["#728558", "#ca8266", "#7495ac"];
const grid = byId("floor-grid");
const context = grid.getContext("2d");
const host = byId("layers");
const room = byId("room");
const placementActions = byId("placement-actions");
const placementRotate = byId("placement-rotate");
const walkSheets = new Map();
const { windowPosition: wallPosition, windowSprite, shiftWindow, windowFits, freeWindow } = roomEnvironment;
const layers = new WeakMap();

function fresh() {
  return {
    v: layoutVersion,
    friend: 0,
    tone: 0,
    environment: { ...roomEnvironment.defaults, wall: 1 },
    companion: { row: 3, col: 4 },
    items: [
      { kind: 7, x: 25, y: 39, rotation: 0 },
      { kind: 6, row: 4, col: 4, rotation: 0 },
      { kind: 1, row: 2, col: 1, rotation: 0 },
      { kind: 2, row: 3, col: 6, rotation: 0 }
    ]
  };
}

const between = (n, low, high) => Number.isFinite(n) && n >= low && n <= high;
const isIndex = (n, size) => Number.isInteger(n) && between(n, 0, size - 1);
const isCell = cell => cell && isIndex(cell.row, gridSize) && isIndex(cell.col, gridSize);
const onFloor = item => item && (item.kind === undefined || !["wall", "fixed"].includes(catalog[item.kind].placement));
const isRug = item => catalog[item.kind]?.placement === "rug";

function angle(item) {
  return item.rotation ?? (item.flip ? 1 : 0);
}

function footprint(item) {
  const size = catalog[item.kind] ?? {};
  const rows = size.rows ?? 1;
  const cols = size.cols ?? 1;
  const lowerRow = -Math.floor((rows - 1) / 2);
  const lowerCol = -Math.floor((cols - 1) / 2);
  const upperRow = lowerRow + rows - 1;
  const upperCol = lowerCol + cols - 1;
  return [
    { rows, cols, lowerRow, lowerCol },
    { rows: cols, cols: rows, lowerRow: lowerCol, lowerCol: -upperRow },
    { rows, cols, lowerRow: -upperRow, lowerCol: -upperCol },
    { rows: cols, cols: rows, lowerRow: -upperCol, lowerCol: lowerRow }
  ][angle(item)];
}

function rotateItem(item, cell = item) {
  const rotated = { ...item, ...cell, rotation: (angle(item) + 1) % 4 };
  if (!onFloor(item)) return rotated;
  const before = footprint(item);
  const after = footprint(rotated);
  if (before.rows === after.rows && before.cols === after.cols) return rotated;
  return {
    ...rotated,
    row: cell.row - before.lowerRow + after.lowerRow,
    col: cell.col - before.lowerCol + after.lowerCol
  };
}

function footprintFits(item, cell) {
  if (!isCell(cell)) return false;
  const { rows, cols } = footprint(item);
  return cell.row + rows <= gridSize && cell.col + cols <= gridSize;
}

function overlaps(a, cell, b) {
  const aSize = footprint(a);
  const bSize = footprint(b);
  return cell.row < b.row + bSize.rows && cell.row + aSize.rows > b.row &&
    cell.col < b.col + bSize.cols && cell.col + aSize.cols > b.col;
}

function project(row, col) {
  return {
    x: floor.x + floor.halfWidth * (col - row) / gridSize,
    y: floor.y + floor.halfHeight * (col + row) / gridSize
  };
}
function unproject(x, y) {
  const horizontal = (x - floor.x) / floor.halfWidth;
  const vertical = (y - floor.y) / floor.halfHeight;
  return { row: (vertical - horizontal) * gridSize / 2, col: (vertical + horizontal) * gridSize / 2 };
}
function cellAt(x, y, clamp = false) {
  const { row, col } = unproject(x, y);
  if (!clamp && (!between(row, 0, gridSize) || !between(col, 0, gridSize))) return null;
  const toCell = value => Math.max(0, Math.min(gridSize - 1, Math.floor(value)));
  return { row: toCell(row), col: toCell(col) };
}

function validSave(value, version) {
  const validItems = value?.v === version && isIndex(value.friend, friends.length) && isIndex(value.tone, tones.length) &&
    (version < 4 || roomEnvironment.isValid(value.environment)) &&
    Array.isArray(value.items) && value.items.length <= 20 &&
    (version === 1 || isCell(value.companion)) && value.items.every(item => {
      return item && isIndex(item.kind, version < 4 ? catalog.length : catalog.length - 1) &&
        (version >= 5 ? isIndex(item.rotation, 4) : typeof item.flip === "boolean") &&
        (version >= 2 && onFloor(item) ? isCell(item) : between(item.x, 0, 100) && between(item.y, 0, 100));
    });
  if (!validItems || version < layoutVersion) return validItems;
  return value.items.every(item => !onFloor(item) || isOpen(value, item, item));
}

function isOpen(layout, item, cell, ignore = item) {
  if (!footprintFits(item, cell)) return false;
  return [layout.companion, ...layout.items].every(other => {
    return other === ignore || !onFloor(other) || isRug(item) !== isRug(other) || !overlaps(item, cell, other);
  });
}
function nearestOpen(layout, item, cell) {
  let closest = null;
  let bestDistance = Infinity;
  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const distance = (cell.row - row) ** 2 + (cell.col - col) ** 2;
      if (distance < bestDistance && isOpen(layout, item, { row, col })) {
        bestDistance = distance;
        closest = { row, col };
      }
    }
  }
  return closest;
}

function migrate(value) {
  const layout = {
    v: layoutVersion, friend: value.friend, tone: value.tone,
    environment: value.environment ?? { ...roomEnvironment.defaults, wall: value.items.some(item => item.kind === 8) ? 1 : 0 },
    companion: value.companion ?? fresh().companion, items: []
  };
  for (const { kind, x, y, flip, row, col } of value.items) {
    if (kind === 8) continue;
    const item = { kind, rotation: flip ? 1 : 0 };
    if (onFloor(item)) {
      const entry = catalog[kind];
      const cell = value.v >= 2 ? { row, col } : cellAt(x / 100 * grid.width,
        y / 100 * grid.height + (entry.legacyHeight ?? 0) * grid.width / 200, true);
      const slot = nearestOpen(layout, item, cell);
      if (!slot) continue;
      Object.assign(item, slot);
    } else {
      Object.assign(item, { x, y });
    }
    layout.items.push(item);
  }
  return layout;
}

function read() {
  for (const version of [layoutVersion, 4, 3, 2, 1]) {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey + version));
      if (validSave(value, version)) return version === layoutVersion ? value : migrate(value);
    } catch {
      // Keep trying older saves if a stored entry cannot be read.
    }
  }
  return fresh();
}

let saved = read();
let state = structuredClone(saved);
let selected = null;
let editOrigin = null;
let drag = null;
let pending = null;
let pendingTouchPoint;
let storing = false;
let walkTimer;
let walk;
let previousCell;
let roomVisible = typeof IntersectionObserver !== "function";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const selectedItem = () => selected === "companion" ? state.companion : state.items[selected ?? -1];
const otherWindows = except => state.items.filter(item => item !== except && catalog[item.kind].placement === "wall");
const canPlace = (item, cell) => onFloor(item) ? isOpen(state, item, cell) : windowFits(cell, otherWindows(item));

// 이전 버전의 겹친 창문만 정리한다. 저장 전에는 취소로 원래 배치를 복원할 수 있다.
function windowRepairPlan() {
  const windows = otherWindows();
  const collisions = windows.filter(item => !windowFits(item, windows.filter(other => other !== item)));
  const fixed = windows.filter(item => !collisions.includes(item));
  function arrange(keepFirst) {
    const placed = [...fixed], moves = new Map(), stored = new Set();
    for (const item of collisions) {
      if (keepFirst && windowFits(item, placed)) {
        placed.push(item);
        continue;
      }
      const slot = freeWindow(placed);
      if (slot) {
        placed.push(slot);
        if (item.x !== slot.x || item.y !== slot.y) moves.set(item, slot);
      } else stored.add(item);
    }
    return { moves, stored };
  }
  const original = arrange(true);
  if (!original.stored.size) return original;
  const repacked = arrange(false);
  return repacked.stored.size < original.stored.size ? repacked : original;
}

function showWindowRepair() {
  const control = byId("separate-windows");
  const { moves, stored } = windowRepairPlan();
  control.hidden = !(moves.size || stored.size);
  if (control.hidden) return;
  const plan = [];
  if (moves.size) plan.push(moves.size + "개 이동");
  if (stored.size) plan.push(stored.size + "개 수납");
  control.textContent = "겹친 창문 정리 (" + plan.join(", ") + ")";
  control.disabled = Boolean(pending || storing);
}

byId("separate-windows").addEventListener("click", () => {
  if (pending || finishEditFirst()) return;
  const { moves, stored } = windowRepairPlan();
  if (!(moves.size || stored.size)) return;
  selectRoomItem(null);
  for (const [item, slot] of moves) Object.assign(item, slot);
  state.items = state.items.filter(item => !stored.has(item));
  change("겹친 창문을 정리했습니다. 배치를 확인한 뒤 저장하거나 취소하세요.");
  byId("save").focus({ preventScroll: true });
});

function finishEditFirst() {
  if (!editOrigin) return false;
  const item = selectedItem();
  if (!storing && Object.keys(editOrigin).every(key => item[key] === editOrigin[key])) return false;
  message(storing ? "수납을 확인하거나 취소해 주세요." : "가구 편집을 확인하거나 취소해 주세요.");
  return true;
}

function selectRoomItem(id) {
  if (selected === id) return;
  selected = id;
  storing = false;
  editOrigin = id === null || id === "companion" ? null : { ...state.items[id] };
}

function cancelEdit() {
  const index = selected;
  Object.assign(selectedItem(), editOrigin);
  selectRoomItem(null);
  change("가구 조작을 취소했습니다.");
  byId("piece-" + index)?.focus({ preventScroll: true });
}
const itemName = item => item.kind === undefined ? friends[state.friend][1] : catalog[item.kind].name;
const cellLabel = cell => (cell.row + 1) + "행 " + (cell.col + 1) + "열";
const sizeLabel = item => {
  const { rows, cols } = footprint(item);
  return cols + "×" + rows;
};
function message(text) {
  const status = byId("status");
  if (status.textContent !== text) status.textContent = text;
}

function button(parent, id, label, onClick, pressed) {
  const element = document.createElement("button");
  element.type = "button";
  element.id = id;
  element.textContent = label;
  element.addEventListener("click", onClick);
  if (pressed !== undefined) element.setAttribute("aria-pressed", String(pressed));
  parent.append(element);
  return element;
}
function image(path) {
  const element = document.createElement("img");
  element.src = path;
  element.alt = "";
  element.draggable = false;
  return element;
}

const decorImage = file => image(file === "window" ? windowSprite().src : "decor/" + file + ".png?v=2");

function updateFurnitureImage(element, item) {
  const entry = catalog[item.kind];
  if (!entry) return;
  const rotation = angle(item);
  if (entry.placement === "wall") {
    const { src } = windowSprite(rotation);
    if (element.src !== src) element.src = src;
  } else if (furnitureRenderer.has(entry.file)) {
    const render = furnitureRenderer.draw(entry.file, rotation);
    if (element.src !== render.src) element.src = render.src;
    element.style.transform = "";
  } else {
    const src = "decor/" + entry.file + ".png?v=2";
    if (!element.src.endsWith(src)) element.src = src;
    element.style.transform = rotation % 2 ? "scaleX(-1)" : "";
  }
}

function drawGrid(item = selectedItem(), cell = item, available = true) {
  if (!context) return;
  context.clearRect(0, 0, grid.width, grid.height);
  if (item && footprintFits(item, cell)) {
    const { rows, cols } = footprint(item);
    const corners = [
      project(cell.row, cell.col), project(cell.row, cell.col + cols),
      project(cell.row + rows, cell.col + cols), project(cell.row + rows, cell.col)
    ];
    context.beginPath();
    for (const [index, point] of corners.entries()) {
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    }
    context.closePath();
    context.fillStyle = available ? "rgba(185, 139, 56, 0.34)" : "rgba(177, 65, 48, 0.34)";
    context.fill();
    context.strokeStyle = available ? "rgba(91, 65, 32, 0.85)" : "rgba(132, 33, 29, 0.88)";
    context.lineWidth = 3;
    context.stroke();
  }
  context.beginPath();
  const line = (start, end) => {
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
  };
  for (let n = 0; n <= gridSize; n++) {
    line(project(n, 0), project(n, gridSize));
    line(project(0, n), project(gridSize, n));
  }
  context.strokeStyle = "rgba(95, 72, 49, 0.37)";
  context.lineWidth = 2;
  context.stroke();
}

function layoutObject(node, item) {
  const floorItem = onFloor(item);
  let point;
  let position = item;
  const entry = catalog[item.kind];
  const sprite = entry?.placement === "wall" ? windowSprite(angle(item)) :
    entry && furnitureRenderer.has(entry.file) ? furnitureRenderer.draw(entry.file, angle(item)) : null;
  if (sprite) node.style.aspectRatio = sprite.width / sprite.height;
  if (floorItem) {
    const { rows, cols } = footprint(item);
    point = project(item.row + rows / 2, item.col + cols / 2);
    if (sprite) {
      point.x -= sprite.anchorX;
      point.y -= sprite.anchorY;
      node.style.width = sprite.width / grid.width * 100 + "%";
      node.style.transform = "none";
    } else {
      const scale = entry?.scale ?? 1.1;
      node.style.width = (floor.halfWidth * (rows + cols) / gridSize * scale / grid.width * 100) + "%";
    }
  } else if (entry.placement === "wall") {
    node.style.width = sprite.width / grid.width * 100 + "%";
    position = wallPosition(item.x, item.y);
  } else {
    node.style.width = entry.width + "%";
  }
  node.style.left = (point ? point.x / grid.width * 100 : position.x) + "%";
  node.style.top = (point ? point.y / grid.height * 100 : position.y) + "%";
  const { rows, cols } = footprint(item);
  node.style.zIndex = String(item.kind === 8 ? 0 : item.kind === 7 ? 1 : isRug(item) ? 3 : 2 + item.row + item.col + rows + cols);
  layers.set(node, sprite);
}

// 편집 중 앞으로 꺼낸 가구도 원래 배치 순서로 판정한다.
function layerInfo(node) {
  const sprite = layers.get(node);
  const rect = node.getBoundingClientRect();
  return {
    node, rect, depth: Number(node.style.zIndex),
    contains(x, y) {
      if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) return false;
      return !sprite || sprite.covers((x - rect.left) / rect.width, (y - rect.top) / rect.height);
    }
  };
}

function furnitureLayers() {
  return Array.from(host.querySelectorAll("button.object:not(.wall)"), layerInfo)
    .reverse().sort((a, b) => b.depth - a.depth);
}

const pieceId = node => node.id === "companion-piece" ? "companion" : Number(node.id.slice(6));
const piecesAt = event => furnitureLayers().filter(layer => layer.contains(event.clientX, event.clientY));

// 투명 여백을 빼고 실제 윤곽이 가려지는 비율을 확인한다.
function coveringPiece(back, objects) {
  const { left, top, width, height } = back.rect;
  const front = objects.filter(obj => obj.node !== back.node && !obj.node.classList.contains("companion") &&
    (obj.depth > back.depth || (obj.depth === back.depth && back.node.compareDocumentPosition(obj.node) & Node.DOCUMENT_POSITION_FOLLOWING)) &&
    obj.rect.left < left + width && obj.rect.right > left && obj.rect.top < top + height && obj.rect.bottom > top);
  if (!front.length) return null;
  let samples = 0, covered = 0, cover = null;
  for (let i = .5; i < 9; i++) for (let j = .5; j < 9; j++) {
    const x = left + i * width / 9, y = top + j * height / 9;
    if (!back.contains(x, y)) continue;
    samples++;
    const hit = front.find(obj => obj.contains(x, y));
    if (hit) {
      covered++;
      cover ??= hit.node;
    }
  }
  return covered > samples / 2 ? cover : null;
}

function pickObject(event, fallback) {
  if (!event.detail) return fallback;
  const hits = piecesAt(event);
  if (!hits.length) return fallback;
  // 이미 윤곽을 드러낸 가구는 그 앞을 지나는 동료보다 먼저 선택한다.
  const revealed = hits.find(layer => layer.node.classList.contains("is-behind"));
  if (revealed) return pieceId(revealed.node);
  const ids = hits.map(({ node }) => pieceId(node));
  const current = ids.indexOf(selected);
  return ids[(current + 1) % ids.length];
}

function canWalk() {
  return roomVisible && !document.hidden && !reducedMotion.matches && !pending && !drag &&
    (selected === null || selected === "companion") && !byId("room-catalog").matches(":popover-open");
}

function pauseWalk(delay = 1400) {
  clearTimeout(walkTimer);
  if (walk) {
    const { motion, node } = walk;
    walk = undefined;
    motion.cancel();
    node.classList.remove("companion--walking");
  }
  if (canWalk()) walkTimer = setTimeout(walkOneTile, delay);
}

function walkOneTile() {
  if (!canWalk()) {
    pauseWalk();
    return;
  }

  const companion = state.companion;
  const choices = Object.values(directions)
    .map(({ dr, dc }) => ({ row: companion.row + dr, col: companion.col + dc }))
    .filter(cell => isOpen(state, companion, cell));
  if (!choices.length) {
    pauseWalk(2400);
    return;
  }
  const forward = choices.filter(cell => cell.row !== previousCell?.row || cell.col !== previousCell?.col);
  const options = forward.length ? forward : choices;
  const destination = options[Math.floor(Math.random() * options.length)];
  const node = byId("companion-piece");
  const start = project(companion.row + .5, companion.col + .5);
  const end = project(destination.row + .5, destination.col + .5);
  node.style.setProperty("--walk-facing", end.x < start.x ? "-1" : "1");
  const sheet = walkSheets.get(state.friend);
  node.classList.toggle("companion--animated", Boolean(sheet?.naturalWidth));
  node.classList.add("companion--walking");

  const motion = node.animate([
    { left: node.style.left, top: node.style.top },
    { left: end.x / grid.width * 100 + "%", top: end.y / grid.height * 100 + "%" }
  ], { duration: 470, easing: "linear" });
  walk = { motion, node };
  motion.onfinish = () => {
    if (walk?.motion !== motion) return;
    walk = undefined;
    node.classList.remove("companion--walking");
    if (isOpen(state, companion, destination)) {
      previousCell = { row: companion.row, col: companion.col };
      Object.assign(companion, destination);
      layoutObject(node, companion);
      node.setAttribute("aria-label", itemName(companion) + " 선택, 1×1, " + cellLabel(companion));
      if (selected === "companion") drawGrid();
    }
    pauseWalk(450 + Math.random() * 550);
  };
}

function shift(direction) {
  if (pending) {
    const cell = pending.cell;
    if (onFloor(pending)) {
      const to = { row: cell.row + direction.dr, col: cell.col + direction.dc };
      updatePlacement(to);
    } else {
      updatePlacement(shiftWindow(cell, direction));
    }
    return;
  }
  const item = selectedItem();
  if (!item || item.kind === 8) return;
  if (onFloor(item)) {
    const cell = { row: item.row + direction.dr, col: item.col + direction.dc };
    moveTo(item, cell);
  } else {
    moveWindow(item, shiftWindow(item, direction));
  }
}
function moveWindow(item, cell) {
  if (!canPlace(item, cell)) return change("다른 창문과 겹쳐 옮길 수 없습니다.");
  Object.assign(item, cell);
  change("창문을 옮겼습니다.");
}
function moveTo(item, cell) {
  if (!footprintFits(item, cell)) return message("8×8 격자 안에서만 옮길 수 있습니다.");
  if (!isOpen(state, item, cell)) return message("이미 소품이나 동료가 있는 칸입니다.");
  if (item === state.companion) previousCell = undefined;
  Object.assign(item, cell);
  change(itemName(item) + " 이동");
}
function pointerPoint(event) {
  const rect = room.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * grid.width,
    y: (event.clientY - rect.top) / rect.height * grid.height
  };
}
function add(kind) {
  closeCatalog();
  if (finishEditFirst()) return;
  if (state.items.length >= 20) return message("소품은 20개까지 놓을 수 있습니다.");
  const item = { kind, rotation: 0 };
  const { rows, cols } = footprint(item);
  const center = { row: Math.floor((gridSize - rows) / 2), col: Math.floor((gridSize - cols) / 2) };
  const cell = onFloor(item) ? nearestOpen(state, item, center) ?? center : freeWindow(otherWindows());
  if (!cell) return message("벽에 창문을 놓을 자리가 없습니다.");
  pending = { ...item, cell };
  selectRoomItem(null);
  draw();
  room.focus({ preventScroll: true });
}

function closeCatalog() {
  byId("room-catalog")?.hidePopover?.();
}

function positionActions(actions, piece) {
  const bounds = room.getBoundingClientRect();
  const item = piece.getBoundingClientRect();
  const halfWidth = Math.min(actions.offsetWidth / 2 + 4, bounds.width / 2);
  const left = Math.max(halfWidth, Math.min(bounds.width - halfWidth, item.left - bounds.left + item.width / 2));
  const below = item.bottom - bounds.top + 6;
  const top = Math.min(bounds.height - actions.offsetHeight - 4, below);
  actions.style.setProperty("--action-left", left + "px");
  actions.style.setProperty("--action-top", Math.max(4, top) + "px");
}

function updatePlacement(cell, origin = pending.cell) {
  pending.outside = onFloor(pending) && !footprintFits(pending, cell);
  if (pending.outside) cell = origin;
  pending.cell = cell;
  const preview = byId("placement-preview");
  const available = !pending.outside && canPlace(pending, cell);
  updateFurnitureImage(preview, pending);
  layoutObject(preview, { ...pending, ...cell });
  const cover = available && coveringPiece(layerInfo(preview), furnitureLayers());
  preview.classList.toggle("is-obscured", Boolean(cover));
  preview.style.opacity = available ? ".72" : ".43";
  byId("placement-confirm").disabled = !available;
  placementRotate.disabled = isRug(pending) || pending.outside;
  positionActions(placementActions, preview);
  drawGrid(pending, cell, available);
  if (pending.outside) return message("8×8 격자 안에서 놓을 칸을 다시 고르세요.");
  if (!available) return message(onFloor(pending) ? "이미 소품이나 동료가 있는 칸입니다." : "다른 창문과 겹칩니다.");
  message(cover ? "다른 가구에 가려집니다. 배치 후 같은 곳을 다시 누르면 선택할 수 있습니다." : "놓을 위치를 고른 뒤 ✓를 누르세요.");
}

function confirmPlacement(cell = pending?.cell) {
  if (!pending || pending.outside) return;
  if (!canPlace(pending, cell)) return;
  const obscured = byId("placement-preview").classList.contains("is-obscured");
  const { kind, rotation } = pending;
  const position = onFloor(pending) ? { row: cell.row, col: cell.col } : { x: cell.x, y: cell.y };
  const index = state.items.push({ kind, rotation, ...position }) - 1;
  pending = null;
  selectRoomItem(null);
  change(catalog[kind].name + (obscured ? " 배치 완료. 가려진 곳을 두 번 누르면 선택할 수 있습니다." : " 배치"));
  byId("piece-" + index)?.focus({ preventScroll: true });
}

function stopPlacement() {
  pending = null;
  change("배치를 취소했습니다.");
  byId("decorate")?.focus({ preventScroll: true });
}

function bindPreviewDrag(preview) {
  let start;
  let moved = false;
  preview.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    start = {
      pointer: event.pointerId, point: pointerPoint(event), cell: pending.cell,
      clientX: event.clientX, clientY: event.clientY
    };
    moved = false;
    preview.setPointerCapture(event.pointerId);
  });
  preview.addEventListener("pointermove", event => {
    if (!start || start.pointer !== event.pointerId) return;
    if (!moved && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) <= 4) return;
    moved = true;
    const point = pointerPoint(event);
    const dx = point.x - start.point.x;
    const dy = point.y - start.point.y;
    if (onFloor(pending)) {
      const origin = project(start.cell.row + .5, start.cell.col + .5);
      updatePlacement(cellAt(origin.x + dx, origin.y + dy), start.cell);
    } else {
      updatePlacement(wallPosition(start.cell.x + dx / grid.width * 100, start.cell.y + dy / grid.height * 100));
    }
  });
  preview.addEventListener("lostpointercapture", () => { start = undefined; });
  preview.addEventListener("click", event => {
    if (moved) event.stopPropagation();
  });
}

function bindMovement(node, item, id) {
  if (item.kind === 8) return;
  node.addEventListener("keydown", event => {
    const direction = directions[event.key];
    if (!direction || pending) return;
    event.preventDefault();
    if (selected !== id && finishEditFirst()) return;
    selectRoomItem(id);
    shift(direction);
  });
  node.addEventListener("pointerdown", event => {
    if (pending || !event.isPrimary || event.button !== 0) return;
    const hits = piecesAt(event);
    const hit = hits.find(o => o.node.matches(".is-obscured, .is-behind")) ?? hits[0];
    const target = hit?.node ?? node;
    const dragId = pieceId(target);
    if (selected !== dragId && finishEditFirst()) return;
    drag = { id: dragId, pointerId: event.pointerId, start: pointerPoint(event), clientX: event.clientX, clientY: event.clientY };
    target.setPointerCapture(event.pointerId);
  });
  function destination(event) {
    const point = pointerPoint(event);
    const dx = point.x - drag.start.x;
    const dy = point.y - drag.start.y;
    if (onFloor(item)) {
      const base = project(item.row + 0.5, item.col + 0.5);
      return cellAt(base.x + dx, base.y + dy);
    }
    const { x, y } = wallPosition(item.x, item.y);
    return wallPosition(x + dx / grid.width * 100, y + dy / grid.height * 100);
  }
  const isDragging = event => drag?.id === id && drag.pointerId === event.pointerId;
  node.addEventListener("pointermove", event => {
    if (!isDragging(event) || Math.hypot(event.clientX - drag.clientX, event.clientY - drag.clientY) <= 4) return;
    const to = destination(event);
    if (onFloor(item)) {
      const available = to && isOpen(state, item, to);
      const preview = available ? to : item;
      layoutObject(node, { ...item, ...preview });
      drawGrid(item, to ?? item, Boolean(available));
    } else {
      layoutObject(node, canPlace(item, to) ? { ...item, ...to } : item);
    }
    if (selected === id && !byId("edit").hidden) positionActions(byId("edit"), node);
  });
  node.addEventListener("pointerup", event => {
    if (!isDragging(event)) return;
    const moved = Math.hypot(event.clientX - drag.clientX, event.clientY - drag.clientY) > 4;
    const to = moved ? destination(event) : null;
    drag = null;
    if (!moved) {
      layoutObject(node, item);
      drawGrid();
      return;
    }
    selectRoomItem(id);
    if (onFloor(item)) {
      if (!to || !isOpen(state, item, to)) draw();
      moveTo(item, to);
    } else {
      moveWindow(item, to);
    }
  });
  node.addEventListener("pointercancel", () => {
    drag = null;
    layoutObject(node, item);
    drawGrid();
  });
}

function renderObject(item, id) {
  const buddy = id === "companion";
  const entry = catalog[item.kind];
  const node = button(host, buddy ? "companion-piece" : "piece-" + id, "", event => {
    if (pending) return;
    const pick = pickObject(event, id);
    if (selected !== pick && finishEditFirst()) return;
    selectRoomItem(pick);
    draw();
    const target = byId(pick === "companion" ? "companion-piece" : "piece-" + pick);
    target.focus({ preventScroll: true });
    const hint = host.querySelector(".is-behind") ? ", 윤곽을 누르면 뒤의 가구를 선택합니다." : "";
    message(itemName(selectedItem()) + " 선택" + hint);
  }, selected === id);
  node.className = "object" + (buddy ? " companion" : item.kind === 8 ? " wall" : "");
  if (onFloor(item) && !isRug(item)) node.classList.add("floor-object");
  node.setAttribute("aria-label", itemName(item) + " 선택" +
    (isCell(item) ? ", " + sizeLabel(item) + ", " + cellLabel(item) : ""));
  const img = buddy ? image("../../assets/images/workshop-demo/" + friends[state.friend][0] + ".png") : decorImage(entry.file);
  if (!buddy) updateFurnitureImage(img, item);
  node.append(img);
  if (storing && selected === id) node.classList.add("object--stored");
  img.addEventListener("load", () => {
    const edit = byId("edit");
    if (node.isConnected && !edit.hidden && selected === id) positionActions(edit, node);
  });
  if (buddy) {
    if (!walkSheets.has(state.friend)) {
      const sheet = new Image();
      sheet.src = `../../assets/images/workshop-demo/${friends[state.friend][0]}-walk.webp`;
      walkSheets.set(state.friend, sheet);
    }
    node.style.setProperty("--walk-pivot", friends[state.friend][2]);
    const walkSprite = document.createElement("span");
    walkSprite.className = "companion__walk";
    walkSprite.style.backgroundImage = `url("${walkSheets.get(state.friend).src}")`;
    walkSprite.setAttribute("aria-hidden", "true");
    node.append(walkSprite);
    const ribbon = document.createElement("span");
    ribbon.className = "ribbon";
    ribbon.style.backgroundColor = tones[state.tone];
    node.append(ribbon);
  }
  layoutObject(node, item);
  bindMovement(node, item, id);
}

function draw() {
  pauseWalk();
  const focused = document.activeElement?.id;
  showWindowRepair();
  host.replaceChildren();
  renderObject(state.companion, "companion");
  state.items.forEach(renderObject);
  roomEnvironment.draw(state.environment, (category, index) => {
    state.environment[category] = index;
    draw();
    message(category === "wall" ? "벽지 변경" : "바닥 변경");
  });

  byId("friends").replaceChildren();
  friends.forEach(([, name], index) => button(byId("friends"), "friend-" + index, name, () => {
    if (finishEditFirst()) return;
    pending = null;
    state.friend = index;
    selectRoomItem("companion");
    change(name + " 선택");
  }, state.friend === index));
  byId("catalog").replaceChildren();
  catalog.slice(0, -1).forEach(({ file, name }, index) => {
    const control = button(byId("catalog"), "add-" + file, name, () => add(index));
    control.className = "thumb";
    control.prepend(decorImage(file));
    if (onFloor({ kind: index })) {
      const size = document.createElement("span");
      size.className = "footprint-size";
      size.textContent = sizeLabel({ kind: index });
      control.append(size);
      control.setAttribute("aria-label", name + " " + size.textContent);
    }
  });
  const item = selectedItem();
  const edit = byId("edit");
  edit.replaceChildren();
  edit.hidden = !item || item.kind === undefined || Boolean(pending);
  if (!edit.hidden) {
    const objects = furnitureLayers();
    const active = byId("piece-" + selected);
    for (const layer of objects) {
      if (layer.node === active) {
        active.classList.toggle("is-obscured", Boolean(coveringPiece(layer, objects)));
      } else if (layer.node.id !== "companion-piece" && coveringPiece(layer, objects) === active) {
        layer.node.classList.add("is-behind");
      }
    }
    button(edit, "cancel-edit", "취소", cancelEdit);
    button(edit, "flip", "회전", () => {
      const rotated = rotateItem(item);
      if (onFloor(item) && !isOpen(state, rotated, rotated, item)) {
        return message("회전할 공간이 없습니다.");
      }
      Object.assign(item, rotated);
      change("가구 회전");
    }).disabled = storing || isRug(item);
    button(edit, "remove", "수납", () => {
      storing = !storing;
      change(storing ? "확인을 누르면 가구를 수납합니다." : "수납 취소");
    }, storing);
    button(edit, "confirm-edit", "확인", () => {
      const index = selected;
      const stored = storing;
      if (stored) state.items.splice(index, 1);
      selectRoomItem(null);
      change(stored ? "가구를 수납했습니다." : "가구 조작을 마쳤습니다.");
      (stored ? byId("decorate") : byId("piece-" + index)).focus({ preventScroll: true });
    });
    positionActions(edit, byId("piece-" + selected));
  }
  placementActions.hidden = !pending;
  if (pending) {
    const preview = decorImage(catalog[pending.kind].file);
    preview.id = "placement-preview";
    preview.className = "object" + (onFloor(pending) && !isRug(pending) ? " floor-object" : "");
    preview.alt = "";
    preview.setAttribute("aria-hidden", "true");
    bindPreviewDrag(preview);
    host.append(preview);
    preview.addEventListener("load", () => {
      if (preview.isConnected && pending) positionActions(placementActions, preview);
    });
    updatePlacement(pending.outside ? null : pending.cell);
  } else {
    drawGrid();
  }
  if (focused) byId(focused)?.focus({ preventScroll: true });
}
function change(text) {
  draw();
  message(text);
}

host.addEventListener("pointerdown", event => {
  if (pending && event.isPrimary) {
    pendingTouchPoint = event.pointerType === "touch" ? pointerPoint(event) : undefined;
  }
});
host.addEventListener("click", event => {
  if (pending && event.detail > 0) {
    const point = pendingTouchPoint ?? pointerPoint(event);
    pendingTouchPoint = undefined;
    const cell = onFloor(pending) ? cellAt(point.x, point.y) : wallPosition(point.x / grid.width * 100, point.y / grid.height * 100);
    updatePlacement(cell);
    return;
  }
  if (event.target !== host) return;
  const item = selectedItem();
  if (!item || item.kind === 8) return;
  const point = pointerPoint(event);
  if (onFloor(item)) {
    moveTo(item, cellAt(point.x, point.y));
  } else {
    moveWindow(item, wallPosition(point.x / grid.width * 100, point.y / grid.height * 100));
  }
});
byId("placement-confirm").addEventListener("click", () => confirmPlacement());
placementRotate.addEventListener("click", () => {
  if (!pending) return;
  const rotated = rotateItem(pending, pending.cell);
  if (onFloor(rotated) && !footprintFits(rotated, rotated)) return message("회전할 공간이 없습니다.");
  const cell = onFloor(rotated) ? { row: rotated.row, col: rotated.col } : { x: rotated.x, y: rotated.y };
  pending = { kind: rotated.kind, rotation: rotated.rotation, cell };
  updatePlacement(pending.cell);
});
byId("placement-cancel").addEventListener("click", stopPlacement);

const tabs = [byId("environment-tab"), byId("furniture-tab")];
function selectTab(selectedTab) {
  for (const tab of tabs) {
    const active = tab === selectedTab;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    byId(tab.getAttribute("aria-controls")).hidden = !active;
  }
}
for (const tab of tabs) {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs[1] : tabs[1 - tabs.indexOf(tab)];
    selectTab(next);
    next.focus();
  });
}

if (typeof ResizeObserver === "function") {
  new ResizeObserver(() => {
    if (pending) positionActions(placementActions, byId("placement-preview"));
    else if (!byId("edit").hidden) positionActions(byId("edit"), byId("piece-" + selected));
  }).observe(room);
}
if (typeof IntersectionObserver === "function") {
  new IntersectionObserver(([entry]) => {
    roomVisible = entry.isIntersecting;
    pauseWalk();
  }, { threshold: .15 }).observe(room);
}
document.addEventListener("visibilitychange", () => pauseWalk());
reducedMotion.addEventListener("change", () => pauseWalk());
document.querySelector("main").addEventListener("pointerdown", () => pauseWalk(2000), true);
document.addEventListener("pointerup", () => { if (!walk) pauseWalk(1800); });
document.addEventListener("pointercancel", () => { if (!walk) pauseWalk(1800); });
byId("room-catalog").addEventListener("toggle", () => pauseWalk());
document.addEventListener("keydown", event => {
  if (byId("room-catalog")?.matches(":popover-open")) return;
  if (event.key === "Escape") {
    if (pending) stopPlacement();
    else if (editOrigin) cancelEdit();
    return;
  }
  if (!pending) return;
  if (event.key === "Enter" && event.target === room) {
    event.preventDefault();
    confirmPlacement();
    return;
  }
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  shift(direction);
});
button(byId("session"), "reset", "초기화", () => {
  previousCell = undefined;
  state = fresh();
  selectRoomItem(null);
  pending = null;
  change("기본 배치로 돌아갔습니다.");
});
button(byId("session"), "cancel", "취소", () => {
  if (pending) return stopPlacement();
  state = structuredClone(saved);
  previousCell = undefined;
  selectRoomItem(null);
  change("마지막으로 저장한 배치를 불러왔습니다.");
});
button(byId("session"), "save", "저장", () => {
  if (pending) return message("소품을 놓거나 배치를 취소하세요.");
  if (finishEditFirst()) return;
  try {
    localStorage.setItem(storageKey + layoutVersion, JSON.stringify(state));
    saved = structuredClone(state);
    message("작업실 배치를 저장했습니다.");
  } catch {
    message("이 브라우저에서는 저장할 수 없습니다.");
  }
});
draw();

