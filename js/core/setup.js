// DOM 참조, 전역 상태, 공용 그리기 도구
const $ = (id) => document.getElementById(id),
  v = $('v'),
  ctx = v.getContext('2d'),
  mini = $('mini'),
  mc = mini.getContext('2d'),
  menu = $('menu'),
  help = $('help'),
  seedInput = $('seedInput'),
  atlas = document.createElement('canvas'),
  a = atlas.getContext('2d'),
  mm = document.createElement('canvas');
atlas.width = 4096;
atlas.height = 2240;
mm.width = 380;
mm.height = 244;
let W,
  H,
  z,
  cam,
  seed,
  t,
  people,
  king,
  tiles,
  selected,
  following,
  speed,
  prev = 1,
  scoped = false,
  oldZ,
  keys = {},
  rng,
  toastTimer;
const clamp = (x, l, h) => Math.max(l, Math.min(x, h)),
  rand = () => (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296,
  get = (x, y) => (x >= 0 && y >= 0 && x < 128 && y < 128 ? tiles[y * 128 + x] : null);
function notify(s) {
  $('note').hidden = false;
  $('note').textContent = s;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('note').hidden = true), 4200);
}
function noise(x, y, n) {
  x /= n;
  y /= n;
  let i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    w = y - j;
  u *= u * (3 - 2 * u);
  w *= w * (3 - 2 * w);
  function r(i, j) {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + seed) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  return (
    (1 - w) * ((1 - u) * r(i, j) + u * r(i + 1, j)) +
    w * ((1 - u) * r(i, j + 1) + u * r(i + 1, j + 1))
  );
}
function rect(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function poly(c, col, ...p) {
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(Math.round(p[i]), Math.round(p[i + 1]));
  c.closePath();
  c.fill();
}
function shadow(c, x, y, r) {
  c.fillStyle = '#18302c50';
  c.beginPath();
  c.ellipse(x, y, r, r * 0.38, 0, 0, 7);
  c.fill();
}
