/* The Last Sovereign harvest assets: 64×64 cell, anchor (32,48), no external files */
(function (G) {
  "use strict";
  const S = 64,
    AX = 32,
    AY = 48,
    cache = new Map();
  const C = {
    out: "#3b2a1c",
    brown: "#6e4a28",
    ochre: "#a8823c",
    honey: "#d6a94a",
    cream: "#f1d98e",
    g0: "#3f5a2b",
    g1: "#5c7d35",
    g2: "#86a247",
    soil0: "#4e3522",
    soil1: "#6d4a2d",
    soil2: "#8a623b",
    bark: "#3f2c1f",
    bark2: "#634532",
    wood: "#d9a85c",
    ring: "#a8713a",
    pale: "#efc97e",
    s0: "#4f5a66",
    s1: "#76808a",
    s2: "#a9aaa0",
    s3: "#cdc9b6",
    rock: "#383a42",
    rock2: "#535560",
    rock3: "#6c6b70",
    shadow: "rgba(30,22,28,.32)",
  };
  const ORE = {
    iron: ["#7a3826", "#a4502f", "#c97a4a"],
    copper: ["#2f7f70", "#c96f2e", "#eca154"],
    gold: ["#9a6a1c", "#d9a62e", "#f6d668"],
    silver: ["#687f9c", "#a9bfd3", "#e4eef5"],
    coal: ["#141418", "#22232a", "#34353d"],
  };
  const rng = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
  function px(g, x, y, c, w = 1, h = 1) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function line(g, x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++)
      px(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c, w, 1);
  }
  function poly(g, p, c) {
    const ys = p.map((q) => q[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const xs = [],
        m = y + 0.5;
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length];
        if (a[1] > m !== b[1] > m)
          xs.push(a[0] + ((m - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length; i += 2)
        px(
          g,
          xs[i],
          y,
          c,
          Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])),
          1,
        );
    }
  }
  function oval(g, cx, cy, rx, ry, c) {
    for (let y = -ry; y <= ry; y++) {
      const w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry + 0.4) ** 2));
      px(g, cx - w, cy + y, c, w * 2 + 1, 1);
    }
  }
  const shadow = (g, rx, ry = 2) => oval(g, AX + 3, AY + 1, rx, ry, C.shadow);

  function soil(g, v) {
    const r = rng(11 + v);
    poly(
      g,
      [
        [20, 48],
        [32, 43],
        [45, 49],
        [33, 54],
      ],
      C.soil1,
    );
    for (let i = 0; i < 3; i++)
      line(g, 23 + i * 4, 47 + i * 2, 32 + i * 4, 43 + i * 2, C.soil0);
    for (let i = 0; i < 9; i++) {
      const x = 24 + r() * 16,
        y = 45 + r() * 7;
      px(g, x, y, C.soil2, 2, 1);
      px(g, x, y + 1, C.soil0, 2, 1);
    }
  }
  function stalk(g, bx, h, lean, sway, ripe) {
    const tx = bx + lean + sway,
      my = AY - Math.round(h * 0.55),
      mx = bx + Math.round(lean / 2);
    const stem = ripe ? C.ochre : C.g1;
    line(g, bx, AY, mx, my, ripe ? C.brown : C.g0);
    line(g, mx, my, tx, AY - h, stem);
    line(g, mx, my + 2, mx - 3, my - 1, stem);
    px(g, mx - 4, my, ripe ? C.brown : C.g0);
    line(g, mx, my, mx + 3, my - 3, ripe ? C.honey : C.g2);
    px(g, mx + 4, my - 2, stem);
    if (!ripe) {
      px(g, tx, AY - h - 1, C.g2);
      return;
    }
    for (let k = 0; k < 5; k++) {
      const y = AY - h - k + 2,
        d = k % 2 ? 1 : -2;
      px(g, tx + d, y, k > 2 ? C.cream : C.honey, 2, 1);
      px(g, tx + d, y + 1, C.brown);
    }
    px(g, tx, AY - h - 3, C.cream);
    line(g, tx - 1, AY - h - 3, tx - 2, AY - h - 5, C.honey);
    line(g, tx + 1, AY - h - 3, tx + 2, AY - h - 5, C.cream);
  }
  function wheat(g, stage, v, sway) {
    if (stage === "soil") return soil(g, v);
    shadow(g, 5, 1);
    if (stage === "stubble") {
      [-4, -1, 2, 4].forEach((d, i) => {
        const h = 2 + ((i + v) % 3);
        line(g, 32 + d, 48, 32 + d + (i % 2), 48 - h, C.ochre);
        px(g, 32 + d + (i % 2), 47 - h, C.cream);
      });
      return;
    }
    const lean = v - 1;
    if (stage === "sprout") {
      [-3, 0, 3].forEach((d, i) => {
        const h = 3 + ((i + v) % 3);
        line(g, 32 + d, 48, 32 + d + lean, 48 - h, C.g1);
        px(g, 31 + d + lean, 48 - h, C.g2);
        px(g, 33 + d, 47 - h / 2, C.g0);
      });
      return;
    }
    const ripe = stage === "ripe",
      h = (ripe ? [13, 15, 14] : [9, 11, 10])[v];
    stalk(g, 29, h - 2, lean - 1, sway, ripe);
    stalk(g, 35, h - 1, lean + 1, sway, ripe);
    stalk(g, 32, h + (ripe ? 1 : 0), lean, sway, ripe);
  }
  function veg(g, v) {
    shadow(g, 6, 1);
    poly(
      g,
      [
        [29, 47],
        [35, 47],
        [32, 51],
      ],
      ["#c8682c", "#d9d0bd", "#8e3f62"][v],
    );
    [
      [-6, -3],
      [-3, -7],
      [0, -8],
      [4, -6],
      [6, -2],
    ].forEach(([x, y], i) => {
      line(g, 32, 47, 32 + x, 47 + y, C.g0);
      oval(g, 32 + x, 47 + y, 2, 1, i < 3 ? C.g2 : C.g1);
    });
  }
  function sheaf(g, x, y) {
    for (let i = -4; i <= 4; i++) {
      const tx = x + i * 2,
        ty = y - 15 + Math.abs(i);
      line(
        g,
        x + Math.round(i / 2),
        y,
        x + Math.round(i / 3),
        y - 6,
        i < 1 ? C.ochre : C.brown,
      );
      line(g, x + Math.round(i / 3), y - 6, tx, ty, i < 2 ? C.honey : C.ochre);
      px(g, tx - 1, ty - 1, C.honey, 2, 2);
      px(g, tx, ty - 3, C.cream, 1, 2);
    }
    px(g, x - 3, y - 7, C.out, 7, 2);
    px(g, x - 2, y - 7, C.brown, 4, 1);
    px(g, x + 2, y - 5, C.brown, 1, 3);
  }
  function sheaves(g, n) {
    shadow(g, 6 + n * 3, 2);
    if (n === 1) sheaf(g, 32, 48);
    else {
      sheaf(g, 27, 46);
      sheaf(g, 38, 49);
      if (n === 3) sheaf(g, 32, 41);
    }
  }
  function log(g, x, y) {
    /* lies along the 2:1 ground axis */
    poly(
      g,
      [
        [x - 12, y - 10],
        [x + 10, y + 1],
        [x + 10, y + 8],
        [x - 12, y - 3],
      ],
      C.bark,
    );
    line(g, x - 12, y - 10, x + 10, y + 1, C.bark2, 2);
    for (let i = 0; i < 5; i++)
      line(
        g,
        x - 10 + i * 4,
        y - 7 + i * 2,
        x - 8 + i * 4,
        y - 6 + i * 2,
        C.out,
      );
    oval(g, x + 10, y + 4, 3, 4, C.bark);
    oval(g, x + 10, y + 4, 2, 3, C.wood);
    oval(g, x + 10, y + 4, 1, 2, C.ring);
    px(g, x + 10, y + 4, C.pale);
    line(g, x + 10, y + 4, x + 12, y + 2, C.brown);
    px(g, x + 9, y + 2, C.pale);
  }
  function logs(g, n) {
    shadow(g, 14, 3);
    if (n === 1) log(g, 32, 42);
    else {
      log(g, 37, 39);
      log(g, 29, 43);
      if (n === 3) log(g, 33, 35);
    }
  }
  function chunk(g, x, y, s) {
    poly(
      g,
      [
        [x - s, y - 3],
        [x - 2, y - s - 2],
        [x + s - 1, y - s + 1],
        [x + s, y],
        [x + 1, y + 2],
        [x - s + 1, y + 1],
      ],
      C.s1,
    );
    poly(
      g,
      [
        [x - s, y - 3],
        [x - 2, y - s - 2],
        [x + s - 1, y - s + 1],
        [x, y - 3],
      ],
      C.s3,
    );
    poly(
      g,
      [
        [x, y - 3],
        [x + s - 1, y - s + 1],
        [x + s, y],
        [x + 1, y + 2],
      ],
      C.s0,
    );
    line(g, x - s + 1, y - 3, x, y - 3, C.s2);
    px(g, x + 1, y - 1, C.out, 1, 2);
  }
  function stones(g, n) {
    shadow(g, 6 + n * 3, 2);
    if (n > 1) chunk(g, 39, 45, 6);
    chunk(g, n > 1 ? 27 : 32, 47, 7);
    if (n > 2) chunk(g, 33, 39, 6);
    [
      [20, 49],
      [44, 50],
      [35, 51],
    ].forEach(([x, y]) => {
      px(g, x, y, C.s2, 2, 1);
      px(g, x, y + 1, C.s0, 2, 1);
    });
  }
  function ore(g, k) {
    const c = ORE[k];
    shadow(g, 10);
    poly(
      g,
      [
        [22, 43],
        [28, 35],
        [37, 37],
        [43, 44],
        [38, 50],
        [26, 49],
      ],
      C.rock,
    );
    poly(
      g,
      [
        [22, 43],
        [28, 35],
        [37, 37],
        [30, 42],
      ],
      C.rock3,
    );
    poly(
      g,
      [
        [31, 42],
        [37, 39],
        [41, 44],
        [35, 47],
      ],
      c[1],
    );
    line(g, 31, 42, 37, 39, c[2]);
    line(g, 35, 47, 41, 44, c[0]);
    px(g, 26, 45, c[1], 3, 2);
    px(g, 26, 45, c[2], 2, 1);
    if (k === "copper") px(g, 29, 38, c[0], 3, 2);
  }
  function vein(g, k, glint) {
    const c = ORE[k];
    shadow(g, 17, 3);
    poly(
      g,
      [
        [14, 45],
        [18, 31],
        [27, 23],
        [39, 26],
        [49, 37],
        [48, 47],
        [34, 53],
        [21, 50],
      ],
      C.rock,
    );
    poly(
      g,
      [
        [14, 45],
        [18, 31],
        [27, 23],
        [31, 34],
        [23, 43],
      ],
      C.rock2,
    );
    poly(
      g,
      [
        [18, 31],
        [27, 23],
        [39, 26],
        [31, 34],
      ],
      C.rock3,
    );
    poly(
      g,
      [
        [18, 31],
        [27, 23],
        [39, 26],
        [31, 26],
        [25, 28],
      ],
      "#989394",
    );
    poly(
      g,
      [
        [14, 45],
        [23, 43],
        [28, 49],
        [34, 53],
        [21, 50],
      ],
      "#282937",
    );
    poly(
      g,
      [
        [39, 26],
        [48, 36],
        [42, 34],
        [37, 30],
      ],
      "#64646c",
    );
    poly(
      g,
      [
        [21, 32],
        [27, 34],
        [25, 38],
        [18, 39],
      ],
      "#62636a",
    );
    poly(
      g,
      [
        [43, 37],
        [49, 37],
        [48, 47],
        [45, 44],
      ],
      "#2b2b36",
    );
    line(g, 24, 29, 31, 34, "#92918c");
    line(g, 31, 34, 28, 39, "#32323b");
    line(g, 40, 46, 37, 51, "#25242b");
    line(g, 37, 51, 34, 50, "#23212c");
    for (let i = 0; i < 21; i++)
      px(
        g,
        19 + ((i * 11) % 25),
        32 + ((i * 7) % 15),
        [C.rock2, C.rock3, "#302e35"][i % 3],
        1 + (i % 2),
        1,
      );
    [
      [
        [17, 44],
        [24, 39],
        [30, 40],
        [35, 33],
        [43, 31],
      ],
      [
        [30, 40],
        [34, 45],
        [42, 46],
      ],
    ].forEach((p) =>
      p.slice(1).forEach((b, i) => {
        const a = p[i],
          w = [3, 2, 4, 2][i];
        for (let j = 0; j < w; j++)
          line(
            g,
            a[0],
            a[1] + j,
            b[0],
            b[1] + j,
            j ? (j === w - 1 ? c[0] : c[1]) : c[2],
          );
      }),
    );
    if (k === "copper") {
      px(g, 21, 45, c[0], 3, 1);
      px(g, 39, 35, c[0], 2, 2);
    }
    if (k === "coal")
      [34, 39, 44].forEach((y) => line(g, 20, y + 3, 33, y, c[1]));
    if (glint && k !== "coal") {
      px(g, 35, 32, "#fff8dc", 1, 3);
      px(g, 34, 33, "#fff8dc", 3, 1);
    }
  }

  function paint(id) {
    let c = cache.get(id);
    if (c) return c;
    c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d"),
      [t, a, b, d] = id.split(":");
    if (t === "wheat") wheat(g, a, +b, +d || 0);
    else if (t === "veg") veg(g, +a);
    else if (t === "sheaf") sheaves(g, +a);
    else if (t === "log") logs(g, +a);
    else if (t === "stone") stones(g, +a);
    else if (t === "ore") ore(g, a);
    else if (t === "vein") vein(g, a, +b);
    else throw new Error("unknown asset " + id);
    cache.set(id, c);
    return c;
  }
  function draw(ctx, id, x, y, scale = 0.5) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      paint(id),
      Math.round(x - AX * scale),
      Math.round(y - AY * scale),
      Math.round(S * scale),
      Math.round(S * scale),
    );
  }
  const swayAt = (t, seed = 0) =>
    [0, 0, 1, 0, 0, -1][Math.floor(t * 3 + seed) % 6];
  const veinId = (k, t, seed = 0) =>
    `vein:${k}:${(t + seed) % 3.2 < 0.14 ? 1 : 0}`;

  /* particles: call update(dt) only while the game is running */
  const FX = {
    axe: [C.wood, C.pale, C.ring],
    pick: [C.s2, C.s0, C.s3],
    hoe: [C.soil0, C.soil1, C.soil2],
    sickle: [C.honey, C.cream, C.ochre],
  };
  let parts = [];
  function emit(kind, x, y, scale = 0.5) {
    const n = 3 + Math.floor(Math.random() * 4),
      add = (c, s, vx, vy, gr, life) =>
        parts.push({
          c,
          s,
          x,
          y,
          vx: vx * scale,
          vy: vy * scale,
          gr: gr * scale,
          life,
          age: 0,
          k: scale,
        });
    for (let i = 0; i < n; i++)
      add(
        FX[kind][i % 3],
        2,
        (Math.random() - 0.5) * 70,
        -35 - Math.random() * 40,
        220,
        0.2 + Math.random() * 0.25,
      );
    if (kind === "pick")
      for (let i = 0; i < 3; i++)
        add("rgba(190,180,160,.55)", 4, (i - 1) * 14, -8, 0, 0.22);
  }
  function update(dt) {
    parts = parts.filter((p) => {
      p.age += dt;
      p.vy += p.gr * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.age < p.life;
    });
  }
  function drawParticles(ctx) {
    for (const p of parts) {
      const s = Math.max(1, Math.round(p.s * p.k));
      ctx.globalAlpha = Math.min(1, (1 - p.age / p.life) * 2);
      px(ctx, p.x, p.y, p.c, s, s);
    }
    ctx.globalAlpha = 1;
  }

  function catalog() {
    const L = [],
      add = (id, key, frame = 0, ms = 0) => L.push({ id, key, frame, ms });
    for (const s of ["soil", "sprout", "green", "ripe", "stubble"])
      for (let v = 0; v < 3; v++) {
        if (s === "green" || s === "ripe")
          [0, 1, -1].forEach((w, f) =>
            add(`wheat_${s}_${v}`, `wheat:${s}:${v}:${w}`, f, 333),
          );
        else add(`wheat_${s}_${v}`, `wheat:${s}:${v}`);
      }
    for (let v = 0; v < 3; v++) add("vegetable_" + v, "veg:" + v);
    for (const t of ["sheaf", "log", "stone"])
      for (let n = 1; n <= 3; n++) add(`${t}_${n}`, `${t}:${n}`);
    for (const k in ORE) {
      add("ore_" + k, "ore:" + k);
      add("vein_" + k, `vein:${k}:0`, 0, 3060);
      if (k !== "coal") add("vein_" + k, `vein:${k}:1`, 1, 140);
    }
    return L;
  }
  function sheet() {
    const L = catalog(),
      cols = 8,
      c = document.createElement("canvas");
    c.width = cols * S;
    c.height = Math.ceil(L.length / cols) * S;
    const g = c.getContext("2d");
    const frames = L.map((e, i) => {
      const x = (i % cols) * S,
        y = Math.floor(i / cols) * S;
      g.drawImage(paint(e.key), x, y);
      return {
        id: e.id,
        frame: e.frame,
        x,
        y,
        width: S,
        height: S,
        anchor: { x: AX, y: AY },
        durationMs: e.ms,
      };
    });
    return { canvas: c, json: { frames } };
  }
  G.HarvestAssets = {
    draw,
    paint,
    swayAt,
    veinId,
    emit,
    update,
    drawParticles,
    catalog,
    sheet,
    ores: Object.keys(ORE),
    particleCount: () => parts.length,
  };
})(window);
