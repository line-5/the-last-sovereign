const wagons = new Map();
function cartPose(p) {
  let d = p.turn ?? p.dir ?? 0,
    a = (d * Math.PI) / 4;
  return {
    d: (Math.round(d) + 8) % 8,
    x: p.X + Math.sin(a) * 11,
    y: p.Y - Math.cos(a) * 5.5,
  };
}
function roll(p, dx, dy, length) {
  if (p.pick == null && p.cargo == null) {
    delete p.turn;
    return;
  }
  let goal = C.dirOf(dx, 2 * dy),
    old = p.turn ?? goal,
    delta = ((goal - old + 12) % 8) - 4;
  p.turn = (old + clamp(delta, -length * 0.32, length * 0.32) + 8) % 8;
  p.wheel =
    ((p.wheel || 0) +
      ((Math.hypot(dx, dy * 2) / Math.max(0.001, Math.hypot(dx, dy))) *
        length) /
        3.05) %
    (Math.PI / 4);
}
function wagonSprite(d, phase, q) {
  let i = q?.items ? q.items.indexOf(Math.max(...q.items)) : (q?.i ?? -1),
    kind = q?.ore || "",
    key = [d, phase, i, kind].join("/");
  if (wagons.has(key)) return wagons.get(key);
  const cv = document.createElement("canvas");
  cv.width = cv.height = 96;
  const c = cv.getContext("2d"),
    im = c.createImageData(96, 96),
    data = new Uint32Array(im.data.buffer),
    depth = new Float32Array(data.length).fill(-999);
  let a = (d * Math.PI) / 4,
    co = Math.cos(a),
    si = Math.sin(a),
    pal = {};
  function dot(x, y, z, col) {
    let v = x * si + y * co,
      X = Math.round(48 + x * co - y * si),
      Y = Math.round(52 + v * 0.5 - z),
      D = v + 0.5 * z,
      k = Y * 96 + X;
    if (D < depth[k]) return;
    depth[k] = D;
    data[k] = pal[col] ??=
      (0xff000000 | ((col & 255) << 16) | (col & 65280) | (col >> 16)) >>> 0;
  }
  const dark = 0x47281f,
    oak = 0x96502c,
    honey = 0xc28246,
    light = 0xf0bc73,
    rim = 0x363238,
    steel = 0x98938b;
  function box(x, y, z, w, l, h, col, edge = light) {
    for (let u = 0; u < w; u++)
      for (let v = 0; v < l; v++)
        for (let j = 0; j < h; j++) {
          if (u && v && j && u < w - 1 && v < l - 1 && j < h - 1) continue;
          dot(x + u, y + v, z + j, j === h - 1 ? edge : j === 0 ? dark : col);
        }
  }
  box(-16, -1, 8, 33, 3, 3, rim, steel);
  for (let x of [-6, 5]) {
    box(x, -12, 8, 2, 43, 3, oak, honey);
    box(x, 25, 8, 2, 6, 3, dark, 0x885635);
  }
  for (let j = -12; j < 12; j += 4)
    box(-10, j, 10, 21, 4, 2, oak, j % 8 ? honey : 0xb46f3b);
  for (let s of [-1, 1]) {
    for (let z of [11, 15]) {
      box(
        s * 10,
        -13,
        z,
        2,
        27,
        4,
        z === 11 ? 0x914a2c : 0xb56d38,
        z === 11 ? dark : light,
      );
      box(
        -10,
        s * 12,
        z,
        21,
        2,
        4,
        z === 11 ? 0x884828 : 0x9e5a2d,
        z === 11 ? dark : light,
      );
    }
    for (let y of [-11, 11]) {
      box(s * 11 - 1, y - 1, 10, 3, 3, 11, 0x664135, steel);
      dot(s * 13, y, 17, 0xfde2ac);
      dot(s * 13, y, 13, 0xe6c18a);
    }
    for (let yy = -9; yy <= 9; yy++) {
      dot(s * 11 + (s > 0 ? 1 : 0), yy, 16, yy % 7 ? 0xbd733b : 0x8e4b2b);
      if (yy % 4 === 0) dot(s * 11 + (s > 0 ? 1 : 0), yy, 13, 0xe09955);
    }
  }
  if (i === 1) {
    for (let [x, z, L] of [
      [-4, 16, 16],
      [4, 16, 17],
      [0, 23, 15],
    ])
      for (let u = -4; u <= 4; u++)
        for (let v = -4; v <= 4; v++) {
          let r = Math.hypot(u, v);
          if (r > 4.3) continue;
          for (let y = -L; y <= L; y++)
            dot(
              x + u,
              y,
              z + v,
              Math.abs(y) === L
                ? r > 3.6
                  ? dark
                  : r < 1.5 || Math.floor(r) === 3
                    ? 0xc8813d
                    : 0xffd997
                : Math.abs(y) === 7
                  ? 0xf2c682
                  : v >= 3
                    ? 0xb87b48
                    : v > 0
                      ? 0x875332
                      : 0x553324,
            );
        }
  } else if (i === 0) {
    for (let j = -1; j <= 1; j++)
      for (let k = -5; k <= 5; k++) {
        let top = 30 - Math.abs(k) + ((k * k + j + 5) % 3);
        for (let h = 13; h <= top; h++)
          for (let b = 0; b < 3; b++)
            dot(
              k * (0.65 + Math.abs(h - 20) / 9) + b - 1,
              j * 6 + (k % 3),
              h,
              h === top
                ? 0xfff1a2
                : h === 20 || h === 19
                  ? dark
                  : h >= top - 3
                    ? 0xffc34e
                    : k % 2
                      ? 0xdea033
                      : 0xaa6625,
            );
      }
  } else if (i >= 2) {
    let m = seams[kind] || seams["철광석"];
    for (let [x, y, z] of [
      [-4, -5, 17],
      [4, -5, 18],
      [3, 5, 17],
      [-4, 5, 18],
      [0, 0, 22],
    ]) {
      for (let u = -5; u <= 5; u++)
        for (let v = -5; v <= 5; v++)
          for (let h = -4; h <= 4; h++) {
            if (Math.abs(u) + Math.abs(v) + Math.abs(h) > 10) continue;
            let face = h >= 3 ? 2 : u + v > 1 ? 0 : 1;
            dot(
              x + u,
              y + v,
              z + h,
              i === 3 && Math.abs(u + v * 0.4 - h * 0.55) < 1.6
                ? parseInt(m[face + 1].slice(1), 16)
                : (i === 2
                    ? [0x636263, 0x959592, 0xddd7bf]
                    : [0x3a3539, 0x585761, 0x898992])[face],
            );
          }
    }
  }
  for (let s of [-1, 1])
    for (let u = -9; u <= 9; u++)
      for (let v = -9; v <= 9; v++) {
        let r = Math.hypot(u, v),
          spoke =
            Math.abs(
              Math.sin(4 * (Math.atan2(v, u) - (phase * Math.PI) / 24)),
            ) * r;
        if (r > 9.3 || (r > 2.5 && r < 6.8 && spoke > 2.4)) continue;
        for (let k = 0; k < (r < 2.5 ? 5 : 3); k++)
          dot(
            (13 + k) * s,
            u,
            9 + v,
            r < 1.5
              ? 0xffdf99
              : r < 2.5
                ? rim
                : r >= 8.4
                  ? v > 5
                    ? steel
                    : rim
                  : r >= 6.8
                    ? v >= 0
                      ? honey
                      : oak
                    : 0xc68a4e,
          );
      }
  for (let k = 100; k < data.length - 100; k++)
    if (!data[k] && [k - 1, k + 1, k - 96, k + 96].some((j) => depth[j] > -999))
      data[k] = 0xff221b23;
  c.putImageData(im, 0, 0);
  if (wagons.size > 400) wagons.clear();
  wagons.set(key, cv);
  return cv;
}
function cargoArt(p, before) {
  let { x, y, d } = cartPose(p),
    rear = y <= p.Y + 0.01;
  if (before !== rear) return;
  let c = ctx,
    q = p.cargo == null ? null : shipment(p),
    cv = wagonSprite(d, Math.floor(((p.wheel || 0) * 24) / Math.PI), q);
  c.save();
  c.fillStyle = "#211e2280";
  c.beginPath();
  c.ellipse(x + 0.6, y, 6.6, 2.65, 0, 0, 7);
  c.fill();
  c.drawImage(cv, x - 16, y - 52 / 3, 32, 32);
  c.restore();
}
