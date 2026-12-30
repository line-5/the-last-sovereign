const capitals = [
  [263, 247],
  [117, 119],
  [601, 113],
  [564, 344],
];
const routes = [
  [
    [263, 247],
    [186, 220],
    [202, 178],
    [157, 144],
    [117, 119],
  ],
  [
    [263, 247],
    [359, 214],
    [423, 201],
    [498, 154],
    [601, 113],
  ],
  [
    [263, 247],
    [359, 275],
    [411, 311],
    [450, 332],
    [564, 344],
  ],
];
function reliefMap() {
  const cv = document.createElement("canvas");
  cv.width = 760;
  cv.height = 440;
  let c = cv.getContext("2d"),
    rseed = seed || 1;
  function rnd() {
    rseed = (Math.imul(rseed, 1664525) + 1013904223) >>> 0;
    return rseed / 4294967296;
  }
  c.imageSmoothingEnabled = false;
  const grd = c.createLinearGradient(0, 0, 80, 440);
  grd.addColorStop(0, "#152f46");
  grd.addColorStop(0.55, "#205875");
  grd.addColorStop(1, "#10344c");
  c.fillStyle = grd;
  c.fillRect(0, 0, 760, 440);
  for (let k = 0; k < 4900; k++)
    rect(
      c,
      rnd() * 760,
      rnd() * 440,
      Math.ceil(rnd() * 9),
      1,
      k % 2 ? "#91dfe324" : "#051d352c",
    );
  const places = [
    [263, 243, 115, 85],
    [119, 119, 101, 70],
    [601, 113, 112, 71],
    [564, 341, 117, 74],
    [173, 184, 68, 68],
    [385, 68, 37, 18],
    [82, 341, 58, 28],
    [711, 236, 30, 20],
    [327, 383, 22, 14],
  ];
  const pts = [],
    trees = [];
  for (let y = 0; y < 440; y += 4)
    for (let x = y % 8; x < 760; x += 8) {
      let best = 2,
        k = -1;
      places.forEach(([u, v, a, b], i) => {
        let h = Math.hypot((x - u) / a, (y - v) / b);
        if (h < best) {
          best = h;
          k = i;
        }
      });
      const d =
        best +
        0.065 * Math.sin(x * 0.087 + y * 0.12) +
        0.044 * Math.sin(y * 0.19 - x * 0.029) +
        rnd() * 0.065;
      if (d > 1.2) continue;
      pts.push({ x, y, d, k });
    }
  function tile(x, y, col) {
    poly(c, col, x - 8, y, x, y - 4, x + 8, y, x, y + 4);
  }
  for (const { x, y, d } of pts) tile(x, y, d > 1.09 ? "#276582" : "#3c94a0");
  for (const { x, y, d, k } of pts) {
    if (d > 1.01) continue;
    const h = d > 0.9 ? 3 : d > 0.8 ? 6 : 10;
    tile(x, y + 4, "#c7e5c3");
    tile(x, y + 2, "#866849");
    tile(x, y, "#bc9160");
    tile(x, y - 2, "#dabe81");
    let color =
      d > 0.83
        ? "#e3c788"
        : k === 2
          ? "#8caa81"
          : k === 3
            ? "#b49f58"
            : k === 1
              ? "#739967"
              : "#84aa56";
    tile(x, y - h, color);
    rect(c, x - 3, y - h, 4, 1, rnd() < 0.5 ? "#25463146" : "#fff99a55");
    if (d > 0.49 && d < 0.79 && rnd() < 0.15) trees.push([x, y - h]);
  }
  for (const [x, y] of trees)
    N.draw(c, groups.pine[(x + y) % groups.pine.length].id, x, y, {
      scale: 0.16 + rnd() * 0.15,
      season,
    });
  for (const [i, route] of routes.entries()) {
    c.lineJoin = "round";
    c.strokeStyle = "#d8bc82";
    c.lineWidth = 5;
    for (let k = 0; k < 4; k++) {
      if (i && k > 0 && k < 3) continue;
      c.beginPath();
      c.moveTo(...route[k]);
      c.lineTo(...route[k + 1]);
      c.stroke();
    }
    if (i)
      for (let k of [1, 3]) {
        const [x, y] = route[k];
        for (let j = -3; j <= 3; j++) {
          rect(c, x + j * 3, y, 3, 9, "#67412b");
          rect(c, x + j * 3, y, 2, 7, "#bd8754");
        }
      }
  }
  for (const [i, [x, y]] of capitals.entries()) {
    const q = ST().rivals[i - 1],
      col = i && !q.owned ? q.col : ST().flag;
    for (let [j, dx] of [-55, -33, 44, 61].entries())
      A.draw(
        c,
        "building_" + ["thatch_01", "wood_04", "stone_02", "wood_01"][j],
        x + dx,
        y + Math.sin(j) * 12,
        { scale: 0.3 },
      );
    A.draw(c, "building_palace", x, y - 4, { scale: 0.56, color: col });
    const count = i ? q.wall : Math.min(4, Math.floor(eco.walls.length / 4));
    for (let j = 0; j < count; j++) {
      const u = x + (j - count * 0.5) * 13;
      rect(c, u, y + 4, 13, 11, "#555b5e");
      rect(c, u, y + 4, 12, 7, "#a5a399");
      for (let m = 0; m < 3; m++) rect(c, u + m * 4, y + 1, 3, 4, "#d6cdb9");
    }
  }
  return cv;
}
function galley(c, x, y, time, col) {
  c.save();
  c.translate(x, y + 1.4 * Math.sin(time / 360));
  c.rotate(0.035 * Math.sin(time / 410));
  for (let i = 0; i < 4; i++)
    rect(
      c,
      -32 - i * 5,
      3 + i * 2,
      20 + Math.sin(time / 160 + i) * 6,
      1,
      "#beeee9bb",
    );
  poly(c, "#382821", -26, -8, 28, -10, 16, 5, -16, 7);
  poly(c, "#a46235", -22, -6, 25, -8, 15, 3, -16, 5);
  poly(c, "#e5ae69", -26, -8, -11, -13, 28, -10, 18, -5);
  rect(c, -20, -3, 39, 2, "#663d2a");
  for (let n = -3; n < 4; n++) {
    const x = n * 5;
    let d = 4 * Math.sin(time / 180);
    poly(c, "#d4a166", x, 0, x + 1, 0, x + d - 4, 10, x + d - 6, 10);
  }
  rect(c, -3, -45, 2, 38, "#4a3226");
  const a = 4 * Math.sin(time / 320);
  poly(c, "#f7e1ae", -3, -40, 12 + a, -31, 19, -15, -3, -12);
  poly(c, "#bca782", -3, -40, -17 + a, -19, -4, -13);
  poly(c, col, -2, -38, 5 + a, -29, 10, -14, 4, -13);
  waveBannerSmall(c, -2, -41, col, time);
  c.restore();
}
function animateAtlas(cv, i, trip) {
  const base = reliefMap(),
    c = cv.getContext("2d"),
    route = routes[i],
    origin = performance.now(),
    s = ST();
  function paint(now) {
    if (!cv.isConnected || !$("realm").open) return;
    c.drawImage(base, 0, 0);
    for (let k = 0; k < 19; k++) {
      let x = (k * 87 + now / 70) % 760,
        y = 32 + ((k * 187) % 384);
      rect(c, x, y, 6, 1, "#e7fff57a");
    }
    c.save();
    c.beginPath();
    route.forEach((p) => c.lineTo(...p));
    c.setLineDash([6, 6]);
    c.lineDashOffset = -now / 95;
    c.lineWidth = 2.3;
    c.strokeStyle = "#ffe092";
    c.stroke();
    c.restore();
    capitals.forEach(([x, y], j) => {
      const q = s.rivals[j - 1],
        col = j && !q.owned ? q.col : s.flag;
      waveBannerSmall(c, x - 3, y - 63, col, now);
      const text = j ? q.name + " · " + attitude(q) : s.nation;
      c.font = "bold 16px Sovereign, sans-serif";
      c.textAlign = "center";
      const b = c.measureText(text).width / 2 + 11;
      c.fillStyle = "#0d202af2";
      c.fillRect(x - b, y + 21, 2 * b, 27);
      c.fillStyle = j === i + 1 ? "#ffdc8a" : "#ebf1d8";
      c.fillText(text, x, y + 40);
      if (j === i + 1) {
        c.strokeStyle = "#ffdb8c";
        c.strokeRect(x - b, y + 21, 2 * b, 27);
      }
    });
    if (trip) {
      const progress = clamp((now - origin) / 1150, 0, 3.999),
        k = Math.floor(progress),
        f = progress - k;
      const [x, y] = route[k].map((v, j) => v + (route[k + 1][j] - v) * f);
      const sea = i > 0 && (k === 1 || k === 2);
      trip.info.textContent =
        trip.unit.name +
        "　·　" +
        (sea ? "해협 횡단" : i && k === 3 ? "상륙 후 진군" : "육로 진군") +
        "　" +
        Math.round(progress * 25) +
        "%";
      if (sea) galley(c, x, y, now, s.flag);
      else
        trip.team.forEach((p, j) =>
          C.draw(
            c,
            uniform(p),
            x + (j % 4) * 9 - 12,
            y + Math.floor(j / 4) * 8,
            {
              dir: C.dirOf(
                route[k + 1][0] - route[k][0],
                route[k + 1][1] - route[k][1],
              ),
              scale: 0.47,
              anim: "walk",
              frame: Math.floor(now / 115),
            },
          ),
        );
      if (progress >= 3.999) {
        trip.arrive();
        return;
      }
    }
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}
