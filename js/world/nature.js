// 식생·광맥 배치
function terrainAt(x, y) {
  return tiles.findLast((l) => Math.abs(l.X - x) + 2 * Math.abs(l.Y - y) <= 17);
}
const N = NatureLib(),
  groups = {},
  sprites = new Map(),
  ores = { 철광석: '#d4714c', 구리: '#58e6ce', 금: '#ffda44', 석탄: '#383442', 은: '#ddeaff' };
for (let d of N.list) (groups[d.category] ??= []).push(d);
let season = 1,
  objects = [],
  survey = false,
  wind = 0,
  veins = [];
function changeSeason(i) {
  season = i;
  sprites.clear();
  $('season').textContent = ['봄', '여름', '가을', '겨울'][i];
}
function populate() {
  objects = [];
  veins = [];
  sprites.clear();
  for (let l of tiles) {
    let { x, y, obj, h } = l,
      u = x - y,
      d = x + y - 128,
      r = Math.hypot(u, d);
    let channel = 14 + 3 * Math.sin((d + (seed % 12)) * 0.26);
    if (!l.reserved && d >= -36 && d <= 5 && Math.abs(u - channel) <= 2.05 && r > 10) {
      Object.assign(l, {
        river: true,
        walk: false,
        obj: '',
        h: 2,
        Y: 96 + (x + y) * 8,
        color: '#39aebc',
      });
      continue;
    }
    if (l.walk && h >= 4 && r > 8 && neighbors(l).some((k) => k.river)) {
      l.color = '#bdcb7c';
    }
    if (l.reserved) continue;
    if (h < 3 || obj === 'house' || obj === 'road') continue;
    let cat = '',
      v = rand();
    if (obj === 'tree') {
      cat =
        v < 0.04
          ? 'ancient'
          : v < 0.08
            ? 'dead'
            : v < 0.15
              ? 'sapling'
              : h > 6 || v < 0.49
                ? 'pine'
                : v < 0.78
                  ? 'oak'
                  : 'birch';
      if (r < 9 && d > 0) {
        cat = 'bush';
        l.walk = true;
        l.obj = '';
      }
    } else if (obj === 'rock') cat = 'boulder';
    else if (h >= 4 && h < 9 && v < 0.34)
      cat =
        v < 0.12
          ? 'grass'
          : v < 0.21
            ? 'flower'
            : v < 0.26
              ? 'bush'
              : v < 0.31
                ? 'stone'
                : v < 0.325
                  ? 'stump'
                  : 'log';
    else if (h === 3 && v < 0.07) cat = 'stone';
    if (cat) {
      l.art = groups[cat][Math.floor(rand() * groups[cat].length)];
      l.scale = obj === 'tree' ? 0.36 + rand() * 0.115 : 0.5;
      objects.push(l);
    }
  }
  let pool = tiles
    .filter(
      (l) =>
        l.walk &&
        !l.reserved &&
        !l.obj &&
        l.h > 3 &&
        Math.hypot(l.x - 64, l.y - 64) > 6 &&
        neighbors(l).some((n) => n.walk),
    )
    .sort((a, b) => Math.hypot(a.x - 64, a.y - 64) - Math.hypot(b.x - 64, b.y - 64));
  for (let l of pool) {
    if (veins.length >= 5 && rand() > (l.h >= 7 ? 0.055 : 0.013)) continue;
    if (veins.some((k) => Math.hypot(k.x - l.x, k.y - l.y) < 4)) continue;
    if (!l.art) objects.push(l);
    l.ore = Object.keys(ores)[veins.length % 5];
    l.maxStock = l.stock = 50 + Math.floor(rand() * 351);
    l.art = groups.boulder[veins.length % groups.boulder.length];
    l.scale = 0.62;
    l.walk = false;
    l.obj = 'rock';
    veins.push(l);
  }
  objects.sort((a, b) => a.Y - b.Y);
}
function pxLine(c, x, y, X, Y, col, w = 1) {
  let n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y))));
  for (let i = 0; i <= n; i++) rect(c, x + ((X - x) * i) / n, y + ((Y - y) * i) / n, w, w, col);
}
