let roadSet = [];
function bakeRoads(c) {
  for (let l of roadSet) {
    let x = l.X,
      y = l.Y;
    function at(u, v) {
      let a = get(l.x + Math.sign(u), l.y),
        b = get(l.x, l.y + Math.sign(v));
      let rise = (k, n) =>
        k && isRoad(k)
          ? ((k.Y - l.Y - 8 * Math.sign(n)) * Math.abs(n)) / 32
          : 0;
      return [x + u - v, y + (u + v) / 2 + rise(a, u) + rise(b, v)];
    }
    function slab(u, v, w, d, col) {
      poly(
        c,
        col,
        ...at(u, v),
        ...at(u + w, v),
        ...at(u + w, v + d),
        ...at(u, v + d),
      );
    }
    slab(-8, -8, 16, 16, "#b4986e");
    let seed = l.id;
    for (let row = 0; row < 4; row++) {
      let v = -8 + 4 * row;
      for (let i = -8 - (row % 2) * 4; i < 8; i += 8) {
        let u = Math.max(-8, i),
          w = Math.min(i + 8, 8) - u;
        slab(
          u,
          v,
          w,
          4,
          ["#d7b885", "#dbc08e", "#d9bc8d", "#dfc494"][
            (seed + row * 3 + (i + 12) / 4) % 4
          ],
        );
        let [x1, y1] = at(u, v);
        if ((seed + row + i) % 5 === 0) rect(c, x1, y1 + 1, 2, 1, "#f0d8a277");
      }
    }
    for (let [i, j] of [
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ]) {
      let k = get(l.x + i, l.y + j);
      if (k && isRoad(k)) continue;
      let edge = (t, d) => at(i ? i * d : t, j ? j * d : t);
      for (let t = -8; t < 8; t += 4) {
        let col = t % 8 ? "#c6a474" : "#d4b483";
        poly(
          c,
          col,
          ...edge(t, 6),
          ...edge(t + 4, 6),
          ...edge(t + 4, 8),
          ...edge(t, 8),
        );
        pxLine(
          c,
          ...edge(t, 8),
          ...edge(t + 4, 8),
          i + j > 0 ? "#876c4d" : "#ad8e61",
        );
        pxLine(c, ...edge(t, 6), ...edge(t + 3, 6), "#f4d8a5");
      }
    }
  }
}
function paintRoad(c) {
  if (roadMode)
    for (let i of roadLine.length
      ? roadLine
      : roadStart != null
        ? [roadStart]
        : []) {
      let { X: x, Y: y } = tiles[i];
      poly(c, "#f9ec91bd", x - 16, y, x, y - 8, x + 16, y, x, y + 8);
    }
}
