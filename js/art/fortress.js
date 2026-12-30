// 신규 오브제: 낮은 채도, 좌상단 광원, Canvas 2D 픽셀
const OBJ = (() => {
  const O = "#3b2a1c",
    S = ["#9d9e90", "#80837a", "#4b5050"],
    W = ["#9a7a56", "#7b5e43", "#453327"];
  const r = (c, x, y, w, h, k) => {
    c.fillStyle = k;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const block = (c, x, y, w, h, p) => {
    r(c, x - 1, y - 1, w + 2, h + 2, O);
    r(c, x, y, w, h, p[1]);
    r(c, x, y, w, 2, p[0]);
    r(c, x + w * 0.7, y, w * 0.3, h, p[2]);
  };
  const art = {
    flag(c, x, y, col, t) {
      block(c, x, y - 42, 2, 42, W);
      for (let i = 0; i < 18; i++) {
        const d = Math.round(Math.sin(t / 220 + i / 3));
        r(c, x + 2 + i, y - 41 + d, 1, 12, col);
        r(c, x + 2 + i, y - 36 + d, 1, 2, "#d6a94a");
      }
      r(c, x - 1, y - 46, 4, 4, "#d6a94a");
    },
    border(c, x, y, col) {
      block(c, x - 3, y - 9, 6, 9, S);
      r(c, x - 2, y - 7, 4, 3, col);
    },
    wall(c, x, y) {
      block(c, x, y, 22, 30, S);
      for (let i = 0; i < 3; i++) block(c, x + i * 8, y - 6, 5, 6, S);
      for (let j = 8; j < 30; j += 8) r(c, x, y + j, 22, 1, S[2]);
    },
    gate(c, x, y) {
      block(c, x, y, 22, 60, W);
      for (let j = 6; j < 60; j += 14) r(c, x, y + j, 22, 3, "#565b60");
    },
    rubble(c, x, y) {
      for (let i = 0; i < 9; i++)
        block(c, x + ((i * 7) % 20), y + ((i * 13) % 50), 6, 4, S);
    },
    keep(c, x, y, col) {
      block(c, x, y, 44, 56, S);
      for (let i = 0; i < 4; i++) block(c, x + i * 12, y - 8, 8, 8, S);
      r(c, x + 16, y + 34, 12, 22, W[2]);
      art.flag(c, x + 20, y - 6, col, 0);
    },
    catapult(c, x, y, col, t) {
      block(c, x - 14, y - 4, 28, 6, W);
      for (const i of [-10, 10]) {
        block(c, x + i - 4, y, 8, 8, W);
        r(c, x + i - 1, y + 3, 2, 2, O);
      }
      block(c, x - 2, y - 18, 4, 14, W);
      for (let i = 0; i < 20; i++)
        r(c, x - 12 + i, y - 10 - i * 0.6, 3, 3, W[1]);
      r(c, x + 6, y - 23, 6, 5, S[1]);
      r(c, x - 14, y - 9, 5, 4, col);
    },
    tent(c, x, y, col) {
      for (let i = 0; i < 16; i++) {
        r(c, x - i, y - 16 + i, i + 1, 1, "#c6a474");
        r(c, x + 1, y - 16 + i, i, 1, "#8a6a43");
      }
      r(c, x - 3, y - 7, 6, 7, O);
      r(c, x, y - 22, 6, 4, col);
      r(c, x, y - 22, 1, 6, O);
    },
  };
  return {
    draw: (c, n, x, y, col = "#8e3438", t = 0) => art[n](c, x, y, col, t),
    names: Object.keys(art),
  };
})();
function titleScene() {
  const c = $("bannerArt").getContext("2d"),
    sky = c.createLinearGradient(0, 0, 0, 144);
  sky.addColorStop(0, "#122e49");
  sky.addColorStop(0.52, "#af7258");
  sky.addColorStop(0.77, "#ffc775");
  sky.addColorStop(1, "#25463a");
  rect(c, 0, 0, 420, 155, sky);
  for (let i = 0; i < 65; i++)
    rect(c, (i * 139) % 420, (i * i * 3) % 56, 1, 1, "#fff1bd99");
  c.fillStyle = "#ffe391";
  c.beginPath();
  c.arc(294, 61, 24, 0, 7);
  c.fill();
  for (let j = 0; j < 3; j++)
    for (let x = 0; x < 420; x++) {
      let y =
        78 +
        j * 18 +
        Math.sin(x * 0.046 + j * 7) * 10 +
        Math.sin(x * 0.115 + j) * 4 +
        Math.cos(x * 0.024 + 2 * j) * 11;
      rect(c, x, y, 1, 160, ["#805962", "#484559", "#1c3841"][j]);
    }
  for (let i = 0; i < 17; i++) {
    let x = i * 27 - 5;
    if (x > 130 && x < 290) continue;
    N.draw(c, groups.pine[i % groups.pine.length].id, x, 152, {
      scale: 0.46 + (i % 4) * 0.11,
      season: 1,
    });
  }
  A.draw(c, "building_palace", 207, 128, {
    scale: 0.76,
    night: true,
    color: "#b74634",
  });
  for (let i of [82, 115, 305, 341])
    N.draw(c, groups.oak[i % groups.oak.length].id, i, 170, {
      scale: 0.54,
      season: 1,
    });
  let shade = c.createLinearGradient(0, 113, 0, 152);
  shade.addColorStop(0, "#0d202800");
  shade.addColorStop(1, "#10232b");
  rect(c, 0, 113, 420, 42, shade);
}
function realmLayer(c) {
  const s = ST(),
    R = 10 + s.land * 4;
  if (survey)
    for (let i = -R; i <= R; i += 4)
      for (const [x, y] of [
        [64 + i, 64 - R],
        [64 + i, 64 + R],
        [64 - R, 64 + i],
        [64 + R, 64 + i],
      ]) {
        let l = get(x, y);
        if (l?.walk) OBJ.draw(c, "border", l.X, l.Y, s.flag);
      }
  if (soldiers()) OBJ.draw(c, "tent", gate.X - 40, gate.Y + 6, s.flag);
  for (let i = 0; i < staffGuards(); i++)
    C.draw(c, C.preset("guard", i + 3), gate.X - 13 + i * 11, gate.Y + 9, {
      scale: 0.3,
    });
}
function siegeMap(q) {
  let cv = document.createElement("canvas");
  cv.width = 640;
  cv.height = 360;
  let c = cv.getContext("2d");
  c.imageSmoothingEnabled = false;
  for (let x = 0; x < 640; x += 3)
    for (let y = 0; y < 360; y += 3) {
      let n = noise(x, y, 40) * 0.7 + noise(x, y, 7) * 0.3;
      rect(
        c,
        x,
        y,
        3,
        3,
        ["#526c3d", "#627d43", "#6c8b49", "#7c9951", "#93a658"][
          Math.floor(n * 5)
        ],
      );
    }
  for (let x = 0; x < 640; x += 2)
    rect(
      c,
      x,
      167 + Math.sin(x * 0.07) * 1.7,
      2,
      28 + Math.cos(x * 0.12) * 2,
      "#c3a16a",
    );
  for (let i = 0; i < 3200; i++)
    rect(
      c,
      (i * 157) % 641,
      (i * 191) % 359,
      1 + (i % 4),
      1,
      i % 3 ? "#ffed982e" : "#1025163d",
    );
  for (let i = 0; i < 27; i++)
    for (let y of [16, 390])
      N.draw(
        c,
        groups.pine[i % groups.pine.length].id,
        i * 26 - 7,
        y + Math.sin(i) * 7,
        { scale: 0.35, season },
      );
  A.draw(c, "building_palace", 554, 186, { scale: 0.72, color: q.col });
  OBJ.draw(c, "flag", 557, 105, q.col, 0);
  for (let y = 0; y < 360; y += 8) {
    if (y >= 152 && y < 208) continue;
    rect(c, 426, y, 31, 8, "#483e3aaa");
    for (let j = 0; j < 3; j++) {
      let x = 429 + j * 8;
      rect(c, x, y, 8, 8, "#4b4948");
      rect(c, x, y, 7, 7, ["#939285", "#b7b4a0", "#797a72"][(j + y / 8) % 3]);
      rect(c, x, y, 7, 1, "#ded3ad");
    }
    if (y % 16 === 0) rect(c, 425, y, 6, 7, "#dfd1ae");
  }
  for (let y of [136, 221]) {
    rect(c, 420, y - 11, 40, 24, "#51463d");
    rect(c, 421, y - 12, 38, 20, "#968e7f");
    for (let k = 0; k < 4; k++) rect(c, 420 + k * 10, y - 15, 7, 7, "#e0d3b3");
    OBJ.draw(c, "flag", 439, y, q.col, 0);
  }
  return cv;
}
