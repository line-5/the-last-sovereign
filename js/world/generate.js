function scan() {
  closeBrush();
  survey = !survey;
  $("scan").classList.toggle("on", survey);
  $("legend").hidden = !survey;
  notify(
    survey ? "광물 이름을 누르면 가까운 광맥으로 이동합니다" : "자원 지도 꺼짐",
  );
}
function locate(o) {
  let l = veins
    .filter((k) => k.ore === o)
    .sort(
      (a, b) =>
        Math.hypot(a.X - king.X, a.Y - king.Y) -
        Math.hypot(b.X - king.X, b.Y - king.Y),
    )[0];
  if (!l) return;
  select(l, false);
  cam.x = l.X;
  cam.y = l.Y;
  z = 3;
}
const colors = [
  "#246487",
  "#2888a1",
  "#41b2b1",
  "#ebd08a",
  "#a5c757",
  "#97bc51",
  "#87b34f",
  "#76a550",
  "#80985c",
  "#828e78",
  "#959b8e",
  "#c0c5b8",
  "#edf0dd",
];
function world() {
  tiles = [];
  rng = seed;
  a.clearRect(0, 0, 4096, 2240);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      let u = x - y,
        d = x + y - 128,
        r = Math.hypot(u, d),
        coast = Math.hypot(u - 23, d - 3),
        h =
          3 +
          (noise(x, y, 19) - 0.45) * 16 +
          (noise(x + 21, y, 7) - 0.5) * 5 +
          noise(x, y, 3) * 2 -
          11 * Math.pow(r / 82, 3);
      if (coast < 17) h = Math.min(h, coast - 9 + noise(x, y, 4) * 2);
      if (r < 16) h = 5 + (h - 5) * clamp((r - 7) / 9, 0, 1);
      h = clamp(Math.floor(h), 0, 12);
      let road = r < 10 && (x == 64 || y == 64 || r < 2),
        hut = [
          [60, 63],
          [63, 60],
          [66, 62],
          [62, 66],
          [67, 66],
        ].some(([i, j]) => x == i && y == j),
        obj = hut
          ? "house"
          : road
            ? "road"
            : h >= 4 && h <= 8 && r > 6 && rand() < noise(y + 22, x, 6) * 0.53
              ? "tree"
              : h > 3 && r > 5 && rand() < 0.09
                ? "rock"
                : "";
      let reserved =
        (x >= 57 && x <= 61 && y >= 57 && y <= 61) ||
        (x >= 56 && x <= 59 && y >= 64 && y <= 68) ||
        (y === 61 && x >= 60 && x <= 64 && x !== 63);
      if (reserved) {
        h = 5;
        obj = "";
        road = y === 64 || (y === 61 && x >= 60) || (x === 61 && y === 60);
        if (road) obj = "road";
      }
      let elev = Math.max(0, h - 3) * 2 + Math.max(0, h - 7) * 6;
      tiles.push({
        x,
        y,
        reserved,
        id: y * 128 + x,
        X: 2048 + u * 16,
        Y: 96 + (x + y) * 8 - elev,
        h,
        obj,
        walk: h >= 3 && h <= 8 && !["house", "tree", "rock"].includes(obj),
        color: road ? "#d4ab67" : colors[h],
      });
    }
  populate();
  roadSet = tiles.filter(isRoad);
  let m = mm.getContext("2d");
  m.clearRect(0, 0, 380, 244);
  for (let l of tiles) {
    let { X: x, Y: y, h, obj, color } = l;
    poly(
      a,
      "#526145",
      x - 16,
      y,
      x + 16,
      y,
      x + 16,
      y + 21,
      x,
      y + 29,
      x - 16,
      y + 21,
    );
    poly(a, color, x - 17, y, x, y - 8, x + 17, y, x, y + 9, x - 17, y + 1);
    for (let k = 0; k < 7; k++) {
      let i = rand() * 13 - 6,
        j = rand() * 13 - 6;
      rect(
        a,
        x + i + j,
        y + (i - j) / 2,
        h < 3 ? 5 : 2,
        1,
        rand() < 0.5 ? "#fff9bb42" : "#153c411c",
      );
    }
    surface(a, l);
    if (h === 3)
      for (let [i, j] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ])
        if (get(l.x + i, l.y + j)?.h < 3)
          for (let n = -8; n < 8; n++)
            rect(
              a,
              x + (i - j) * 8 + n,
              y + (i + j) * 4 + ((j ? 1 : -1) * n) / 2,
              2,
              2,
              "#fffbd1",
            );
    rect(
      m,
      190 + (l.x - l.y) * 1.44,
      6 + (l.x + l.y) * 0.9,
      3,
      2,
      obj === "tree" ? "#32694a" : color,
    );
  }
}
function townFlag(a) {
  let { X: x, Y: y } = get(63, 63);
  rect(a, x - 13, y - 47, 2, 46, "#68472d");
  rect(a, x - 14, y - 50, 4, 4, "#ffdc73");
  poly(
    a,
    ST().flag,
    x - 11,
    y - 46,
    x + 10,
    y - 46,
    x + 5,
    y - 40,
    x + 10,
    y - 34,
    x - 11,
    y - 34,
  );
  rect(a, x - 5, y - 44, 3, 8, "#ffda72");
  rect(a, x - 8, y - 41, 9, 2, "#ffda72");
}
