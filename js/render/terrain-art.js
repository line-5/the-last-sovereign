// 밭, 광맥, 작업 표시
function wheat(c, x, y, v, r, veg = false, stub = true) {
  let k = r % 3,
    H = HarvestAssets,
    id =
      v < 0.1
        ? `wheat:${stub ? 'stubble' : 'soil'}:${k}`
        : v < 0.38
          ? `wheat:sprout:${k}`
          : veg
            ? `veg:${k}`
            : `wheat:${v < 0.67 ? 'green' : 'ripe'}:${k}:${H.swayAt(wind / 1000, r % 6)}`;
  H.draw(c, id, x, y, 1);
}
function plotArt(c, b) {
  let veg = b.arch.endsWith('02'),
    stalks = [],
    rows = veg ? 4 : 6,
    cols = veg ? 5 : 7;
  c.save();
  c.translate(b.X, b.Y);
  c.scale(0.5, 0.5);
  for (let row = 0; row < rows; row++) {
    let lane = +(row >= rows / 2),
      v = (row + 0.5) / rows,
      p = people.find((p) => p.target === b.id && p.lane === lane && !p.path.length),
      f = p ? phaseOf(p) : 0;
    let a = plotPos(b, 0.035, v),
      d = plotPos(b, 0.96, v);
    for (let i of [-1, 0, 1])
      pxLine(
        c,
        2 * (a.X - b.X),
        2 * (a.Y - b.Y) + i,
        2 * (d.X - b.X),
        2 * (d.Y - b.Y) + i,
        ['#d09350', '#985930', '#542f22'][i + 1],
      );
    for (let j = 0; j < cols; j++) {
      let r = (row * 13 + j * 37 + b.id) % 91,
        u = (j + 0.34 + (r % 4) * 0.09) / cols,
        { X, Y } = plotPos(b, u, v);
      let g = p
        ? clamp((f - 0.34 - (1 - u) * 0.22) * 9, 0, 1)
        : eco.tilled[b.id + '-' + lane]
          ? 0.08
          : 1;
      if (p && f < 0.34 && u > (f - 0.12) / 0.22) g = 0.08;
      if (p && f > 0.65 && u < (f - 0.65) / 0.23) g = 0.08;
      if (p?.ripe) g = u < (f - 0.2) / 0.58 ? 0.08 : 1;
      if (g > 0) stalks.push([2 * (X - b.X), 2 * (Y - b.Y), g, r, !p || p.ripe]);
    }
  }
  stalks.sort((a, b) => a[1] - b[1]);
  for (let a of stalks) wheat(c, a[0], a[1], a[2], a[3], veg, a[4]);
  c.restore();
}
const seams = {
  철광석: ['#62392d', '#b95c39', '#ed9966', '#ffcf90'],
  구리: ['#225452', '#298d79', '#60d6af', '#beffdf'],
  금: ['#884819', '#d88e20', '#ffcf49', '#fff2ac'],
  은: ['#4d6272', '#8db6ce', '#cee8f2', '#ffffff'],
  석탄: ['#151720', '#222630', '#414857', '#8a95a6'],
};
const oreKey = { 철광석: 'iron', 구리: 'copper', 금: 'gold', 은: 'silver', 석탄: 'coal' };
function veinArt(c, l) {
  let H = HarvestAssets,
    k = oreKey[l.ore];
  H.draw(c, H.veinId(k, wind / 1000, (l.id % 7) * 0.4), l.X, l.Y, 0.75);
  let left = resourceLeft(l);
  if (left > 0.65) H.draw(c, 'ore:' + k, l.X - 9, l.Y + 2, 0.43);
  if (left > 0.32) H.draw(c, 'ore:' + k, l.X + 2, l.Y + 5, 0.36);
  if (left > 0.16) H.draw(c, 'ore:' + k, l.X + (l.id % 2 ? 11 : -11), l.Y + 4, 0.4);
}
function stack(c, x, y, q, cart = false) {
  let n = q.n > 3 ? 3 : q.n > 1 ? 2 : 1,
    k = oreKey[q.ore],
    H = HarvestAssets,
    s = cart ? 0.36 : 0.5;
  if (!k) {
    H.draw(c, (q.i === 1 ? 'log' : !q.i ? 'sheaf' : 'stone') + ':' + n, x, y, s);
    return;
  }
  [
    [-5, 0],
    [5, 1],
    [0, -4],
  ]
    .slice(0, n)
    .forEach(([a, b]) => H.draw(c, 'ore:' + k, x + a * s * 2, y + b * s * 2, s * 0.8));
}
function surface(c, l) {
  let { X: x, Y: y, h } = l,
    road = isRoad(l),
    water = h < 3,
    moss = h >= 4 && h < 9 && !road;
  let state = l.id * 1973 + seed,
    r = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  let patches = noise(l.x + 35, l.y, 4);
  if (moss) {
    let forest = neighbors(l).filter((v) => v.obj === 'tree').length;
    let tint =
      forest >= 2
        ? '#19483940'
        : patches > 0.65
          ? '#f5df6340'
          : patches < 0.42
            ? '#1b684244'
            : '#9dd55a22';
    poly(c, tint, x - 16, y, x, y - 8, x + 16, y, x, y + 8);
  }
  if (water) {
    let shore = neighbors(l).some((k) => k.h >= 3),
      wave = noise(l.x, l.y, 4);
    for (let j = 0; j < 4; j++) {
      let i = r() * 9 - 5,
        k = r() * 8 - 4;
      rect(
        c,
        x + i - k - 2,
        y + (i + k) * 0.5,
        5 + Math.round(r() * 4),
        1,
        shore ? '#f8ffd35d' : wave > 0.5 ? '#7afbe93a' : '#14517037',
      );
    }
  }
  if (road) return;
  for (let k = 0; k < (water ? 5 : moss ? 14 : 9); k++) {
    let u = r() * 13 - 6.5,
      v = r() * 13 - 6.5,
      i = Math.round(x + u - v),
      j = Math.round(y + (u + v) / 2);
    if (water) {
      rect(c, i, j, 2 + Math.floor(5 * r()), 1, k % 2 ? '#afffff35' : '#0049602e');
      continue;
    }
    if (moss) {
      let sun = r() > 0.52;
      rect(c, i - 1, j, 2 + Math.floor(r() * 4), 1, sun ? '#e2eb723f' : '#285d364a');
      if (k < 4) {
        rect(c, i, j + 1, 3, 1, '#29482742');
        rect(c, i, j - 1, 1, 2, '#467232aa');
        rect(c, i + 1, j - 2, 1, 2, sun ? '#d6de68' : '#9ac557');
        rect(c, i + 2, j - 1, 1, 1, '#e1e78690');
      }
      if (k === 6 && r() < 0.15) {
        rect(c, i, j, 2, 1, '#577233');
        rect(c, i, j - 1, 1, 1, '#fff6b5');
        rect(c, i + 2, j - 2, 1, 1, '#ffcf55');
      }
    } else {
      rect(c, i, j, 2, 1, '#33201942');
      rect(c, i, j - 1, 1, 1, '#ffefb284');
      if (h > 8 && k % 4 === 0) {
        rect(c, i, j, 4, 1, '#3f464e');
        rect(c, i, j - 1, 3, 1, '#b9bfa5');
        rect(c, i, j - 2, 2, 1, '#d3d9c0');
      }
    }
  }
  if (moss) {
    for (let k of neighbors(l)) {
      if (!isRoad(k) && k.h !== 3) continue;
      let dx = k.x - l.x,
        dy = k.y - l.y;
      for (let j = -7; j <= 7; j++) {
        let a = x + (dx - dy) * 8 + j,
          b = y + (dx + dy) * 4 + (dy ? 1 : -1) * j * 0.5;
        rect(c, a, b - 1, 1, Math.round(1 + r() * 2), r() < 0.5 ? '#bfad5d' : '#b6bc5c');
        if (r() < 0.56) {
          rect(c, a, b, 2, 1, '#6c8a3f');
          rect(c, a, b - 1, 1, 1, '#decc6f');
        }
      }
    }
  }
  if (moss || h >= 9) {
    for (let [dx, dy, sign] of [
      [1, 0, 1],
      [0, 1, -1],
    ]) {
      let nh = get(l.x + dx, l.y + dy)?.h ?? h;
      if (nh >= h) continue;
      let drop = (h - Math.max(3, nh)) * 2 + (Math.max(0, h - 7) - Math.max(0, nh - 7)) * 6;
      for (let k = 0; k < 16; k++) {
        let X = x + sign * k,
          Y = y + 8 - Math.floor(k * 0.5);
        rect(c, X, Y, 1, drop, sign > 0 ? '#514638' : '#6f5942');
        rect(c, X, Y, 1, Math.floor(drop * 0.72), r() > 0.5 ? '#927551' : '#856749');
        rect(
          c,
          X,
          Y - 1,
          1,
          1 + Math.floor(r() * 2),
          h >= 9 ? '#a2a582' : r() > 0.5 ? '#80a644' : '#648736',
        );
      }
    }
  }
}
const strikes = new WeakMap();
function sparks(p) {
  if (p.target == null || p.path.length || p.crossing || z < 1.05) return;
  let i = p.duty,
    l = tiles[p.target],
    beat = Math.floor((wind + p.id * 153 + 300) / 720),
    old = strikes.get(p);
  strikes.set(p, beat);
  if (old === undefined || old === beat) return;
  let kind = i === 1 ? 'axe' : i ? 'pick' : p.ripe || phaseOf(p) > 0.65 ? 'sickle' : 'hoe';
  if (i) l.hit = wind;
  HarvestAssets.emit(
    kind,
    p.X + (i ? Math.sign(l.X - p.X) * 6 : 2),
    p.Y + (i ? (l.Y - p.Y) * 0.56 - 3 : -1),
    0.5,
  );
}
function workSigns(c) {
  for (let p of people)
    if (p.target != null && !p.path.length && z >= 1.35) {
      let f = phaseOf(p),
        x = p.X - 5,
        y = p.Y - 15;
      rect(c, x, y, 11, 2, '#17272b');
      rect(c, x + 0.5, y + 0.5, 10 * f, 1, ['#ffe28a', '#ecb06b', '#dbded6', '#76e2c5'][p.duty]);
    }
  for (let i = 0; i < 4; i++)
    for (let id of eco.orders[i]) {
      let k = tiles[id],
        x = k.X,
        y = k.Y + 3;
      if (Math.abs(x - cam.x) * z > W / 2 + 30 || Math.abs(y - cam.y) * z > H / 2 + 30) continue;
      let col = ['#ffda5b', '#e9b775', '#fbfbf0', '#51f5df'][i];
      rect(c, x - 2, y - 6, 1, 7, '#322923');
      poly(c, col, x - 1, y - 6, x + 4, y - 5, x - 1, y - 3);
    }
}
