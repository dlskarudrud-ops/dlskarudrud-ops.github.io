"use strict";

const furnitureRenderer = (() => {
  const tileX = 577 / 8;
  const tileY = 313 / 8;
  const heightScale = Math.sqrt(2 * (tileX ** 2 - tileY ** 2));
  const heightDepth = 2 * tileY / heightScale;
  const pixelScale = 2;
  const wood = "#d8a883";
  const darkWood = "#946847";
  const teal = "#7fb6ab";
  const oak = "#c3926e";

  // Bounds use [column, row, height].
  const box = (column, row, height, width, depth, thickness, color) => ({
    min: [column, row, height],
    max: [column + width, row + depth, height + thickness],
    color
  });
  function legs(left, right, back, front, height, thickness) {
    return [left, right].flatMap(column => [back, front].map(row =>
      box(column, row, 0, thickness, thickness, height, darkWood)));
  }
  const furniture = {
    lamp: [
      box(-.33, -.27, 0, .66, .54, .08, oak),
      box(-.085, -.075, .08, .17, .15, .77, darkWood),
      box(-.24, -.22, .85, .48, .44, .38, "#d99b52"),
      box(-.30, -.255, 1.23, .60, .51, .075, wood),
      box(.238, -.055, .88, .035, .11, .063, "#edc276")
    ],
    wardrobe: [
      ...legs(-.36, 1.21, -1.25, 1.10, .15, .16),
      box(-.41, -1.36, .14, 1.79, 2.72, 3.46, oak),
      box(-.40, -1.29, .23, .038, 2.58, 3.28, darkWood),
      box(-.47, -1.42, 3.53, 1.94, 2.84, .14, wood),
      ...[-1.29, .04].flatMap(row => [
        box(1.378, row, .26, .039, 1.25, 3.18, "#7e8e81"),
        box(1.415, row + .055, .38, .023, 1.14, 2.94, "#b8c0a8")
      ]),
      box(1.438, -.18, 1.64, .063, .052, .27, "#e8b66b"),
      box(1.438, .115, 1.64, .063, .052, .27, "#e8b66b")
    ],
    chair: [
      ...legs(-.39, .24, -.37, .23, .37, .13),
      box(-.45, -.42, .37, .90, .84, .10, oak),
      box(-.326, -.39, .47, .74, .78, .16, teal),
      box(-.42, -.39, .46, .105, .78, .99, oak),
      box(-.405, -.35, .69, .16, .70, .72, teal)
    ],
    table: [
      ...legs(-.37, .26, -.35, .24, .78, .12),
      box(-.44, -.41, .78, .88, .82, .115, oak),
      box(-.465, -.43, .89, .93, .86, .045, wood),
      box(-.397, -.34, .935, .79, .035, .005, "#ba8a66")
    ],
    bed: [
      ...legs(-.38, 1.27, -.32, 1.20, .16, .13),
      box(-.44, -.42, .16, 1.88, 1.84, .17, oak),
      box(-.405, -.39, .31, .13, 1.78, .66, wood),
      box(-.28, -.347, .33, 1.65, 1.69, .22, "#ebe0c7"),
      box(.34, -.32, .55, 1.033, 1.63, .106, "#d99079"),
      box(-.205, -.23, .55, .43, 1.41, .14, "#fff0d7")
    ],
    moonchair: [
      ...legs(-.36, .25, -.38, .24, .235, .12),
      box(-.44, -.445, .23, .88, .89, .115, oak),
      box(-.345, -.33, .33, .75, .66, .14, "#f3bc66"),
      box(-.44, -.40, .32, .155, .80, .76, oak),
      box(-.401, -.36, .49, .205, .72, .51, teal),
      box(-.31, -.411, .42, .72, .13, .29, teal),
      box(-.31, .281, .42, .72, .13, .29, teal)
    ],
    rug: [
      box(-.495, -.495, 0, 1.99, 1.99, .011, "#3b6967"),
      box(-.412, -.412, .011, 1.824, 1.824, .003, "#78a18e"),
      box(-.35, -.35, .014, 1.70, 1.70, .003, "#e8ce9c"),
      box(-.322, -.322, .017, 1.644, 1.644, .003, "#689487"),
      box(.14, .14, .02, .72, .72, .003, "#e8ce9c"),
      box(.30, .30, .023, .40, .40, .003, "#497973")
    ]
  };

  // The model origin is at a tile center. The footprint center is half a tile
  // farther along each even-sized axis.
  const footprintCenters = { wardrobe: [.5, 0], bed: [.5, .5], rug: [.5, .5] };
  const cache = new Map();
  function has(file) { return Object.hasOwn(furniture, file); }

  function vertex(column, row, height, turn) {
    for (let n = 0; n < turn; n++) [column, row] = [-row, column];
    return [tileX * (column - row), tileY * (column + row) - heightScale * height,
      column + row + heightDepth * height];
  }

  function colorOf(hex, light) {
    const value = Number.parseInt(hex.slice(1), 16);
    return [value >> 16, (value >> 8) & 255, value & 255].map(channel => Math.round(channel * light));
  }

  function visibleFaces(model, turn, centerColumn, centerRow) {
    return model.flatMap(({ min: [left, back, low], max: [right, front, high], color }) => {
      const corners = [
        [left, back, low], [right, back, low], [right, front, low], [left, front, low],
        [left, back, high], [right, back, high], [right, front, high], [left, front, high]
      ].map(([column, row, height]) => vertex(column - centerColumn, row - centerRow, height, turn));
      const walls = [[1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [0, 1, 5, 4]];
      const nearWall = (4 - turn) % 4;
      return [
        { vertices: [4, 5, 6, 7].map(i => corners[i]), color: colorOf(color, 1) },
        { vertices: walls[nearWall].map(i => corners[i]), color: colorOf(color, .72) },
        { vertices: walls[(nearWall + 1) % 4].map(i => corners[i]), color: colorOf(color, .84) }
      ];
    });
  }

  function rasterize(a, b, c, color, frame) {
    const [ax, ay, az] = a;
    const [bx, by, bz] = b;
    const [cx, cy, cz] = c;
    const dx = bx - ax;
    const dy = by - ay;
    const ex = cx - ax;
    const ey = cy - ay;
    const area = dx * ey - dy * ex;
    if (Math.abs(area) < 1e-7) return;
    const { width, height, rgba, depth } = frame;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    const x1 = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y1 = Math.min(height - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) {
      const ry = y + .5 - ay;
      for (let x = x0; x <= x1; x++) {
        const rx = x + .5 - ax;
        const u = (rx * ey - ry * ex) / area;
        const v = (dx * ry - dy * rx) / area;
        if (u < -1e-7 || v < -1e-7 || u + v > 1 + 1e-7) continue;
        const z = az + u * (bz - az) + v * (cz - az);
        const index = y * width + x;
        if (z < depth[index] - 1e-7) continue;
        depth[index] = z;
        rgba[index * 4] = color[0];
        rgba[index * 4 + 1] = color[1];
        rgba[index * 4 + 2] = color[2];
        rgba[index * 4 + 3] = 255;
      }
    }
  }

  function draw(file, quarterTurns = 0) {
    if (!has(file)) return null;
    const turn = ((quarterTurns % 4) + 4) % 4;
    const key = `${file}:${turn}`;
    if (cache.has(key)) return cache.get(key);
    const [centerColumn, centerRow] = footprintCenters[file] ?? [0, 0];
    const faces = visibleFaces(furniture[file], turn, centerColumn, centerRow);
    const points = faces.flatMap(face => face.vertices);
    const xs = points.map(point => point[0]);
    const ys = points.map(point => point[1]);
    const left = Math.floor(Math.min(...xs)) - 2;
    const top = Math.floor(Math.min(...ys)) - 2;
    const width = Math.ceil(Math.max(...xs)) - left + 2;
    const height = Math.ceil(Math.max(...ys)) - top + 2;
    const canvas = document.createElement("canvas");
    canvas.width = width * pixelScale;
    canvas.height = height * pixelScale;
    const context = canvas.getContext("2d");
    const image = context.createImageData(canvas.width, canvas.height);
    const depth = new Float32Array(canvas.width * canvas.height);
    depth.fill(-Infinity);
    const frame = { width: canvas.width, height: canvas.height, rgba: image.data, depth };
    for (const { vertices, color } of faces) {
      const [a, b, c, d] = vertices.map(([x, y, z]) => [(x - left) * pixelScale, (y - top) * pixelScale, z]);
      rasterize(a, b, c, color, frame);
      rasterize(a, c, d, color, frame);
    }
    context.putImageData(image, 0, 0);
    // Keep a compact silhouette for picking through clear corners of the sprite.
    const mask = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pixel = (y * pixelScale * canvas.width + x * pixelScale) * 4;
        mask[y * width + x] = image.data[pixel + 3];
      }
    }
    const result = {
      src: canvas.toDataURL(), width, height, anchorX: -left, anchorY: -top,
      covers(u, v) {
        return u >= 0 && u < 1 && v >= 0 && v < 1 && mask[Math.floor(v * height) * width + Math.floor(u * width)] > 0;
      }
    };
    cache.set(key, result);
    return result;
  }

  return { has, draw };
})();
