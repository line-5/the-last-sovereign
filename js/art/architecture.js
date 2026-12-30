function ArchLib() {
  const W = 256,
    H = 240,
    AX = 128,
    AY = 176,
    cache = new Map();
  const P = (s) => s.split(" ").map((c) => "#" + c);
  const M = {
    plaster: P("6e6252 8a7c66 a59579 bfae8d d3c3a0 e6d8b6"),
    wood: P("2e211a 453024 5e4230 78573b 93704a ad8a5d"),
    stone: P("3b3f40 53585a 6d716f 888a83 a3a397 bdbba9"),
    brick: P("45291f 63382a 804a35 9b5d41 b37552 c78f68"),
    thatch: P("4f3f22 6e5a2c 8d7436 a98d44 c3a757 d9c171"),
    shingle: P("32271f 4a3729 634a33 7d5f40 97764f b09065"),
    tile: P("4a231f 6a3028 8a3f30 a5523a bc6a47 d08a60"),
    slate: P("252c36 343e4b 455263 58677a 6f7f90 8b9aa6"),
    moss: P("2c4028 3d5530 526b39 698243 839850 9fae62"),
    dark: P("17120f 201914 2a211a 362a20 433427 524030"),
    soil: P("35271c 4b3726 624a31 795e3d 8f744b a58a5c"),
    crop: P("5c5423 7d722c 9d8f36 bca944 d6c058 ead77a"),
    white: P("7d7a70 9c998c b8b4a4 d0ccb9 e2decb f0ecda"),
  };
  const noise = (a, b) => {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  /* 재질: (u,v)=면 위의 월드 좌표 → [팔레트, 명도] */
  const stoneTex = (u, v, bh, bw, pal) => {
    const row = Math.floor(v / bh),
      x = u + noise(row, 3) * bw,
      col = Math.floor(x / bw),
      fx = x - col * bw,
      fy = v - row * bh,
      n = noise(col, row);
    if (v < 7 && noise(u / 3, v / 2) < 0.35 - v * 0.04)
      return [M.moss, 2 + noise(u, v) * 2];
    if (fx < 1 || fy < 1) return [pal, 1];
    return [
      pal,
      2.2 + n * 1.8 + (fy > bh - 2 ? 0.8 : 0) + (noise(u, v) < 0.08 ? -1 : 0),
    ];
  };
  const TEX = {
    stone: (u, v) => stoneTex(u, v, 6, 11, M.stone),
    brick: (u, v) => stoneTex(u, v, 4, 7, M.brick),
    plank: (u, v) => [
      M.wood,
      u % 6 < 1
        ? 1
        : 2.3 + noise(u / 6, 1) * 1.3 + (noise(u, v / 4) < 0.15 ? -1 : 0),
    ],
    log: (u, v) => [
      M.wood,
      [1, 2.2, 3.4, 4, 3, 2][Math.floor(v) % 6] +
        (noise(u / 5, v / 6) < 0.12 ? -1 : 0),
    ],
    timber: (u, v, lu, lv) => {
      const s = lu / Math.max(1, Math.round(lu / 15)),
        x = u % s,
        mid = lv > 30 ? lv / 2 : -9;
      if (v < 5) return stoneTex(u, v, 3, 7, M.stone);
      if (
        u < 2 ||
        u > lu - 2 ||
        x < 2 ||
        v > lv - 3 ||
        v < 7 ||
        Math.abs(v - mid) < 1.5 ||
        (((u / s) | 0) % 2 === 0 &&
          lv > 18 &&
          Math.abs(x - ((v - 5) / (lv - 5)) * s) < 1.3)
      )
        return [M.wood, 1.8 + noise(u, v)];
      return [
        M.plaster,
        3.3 + (noise(u / 4, v / 4) - 0.5) * 1.4 + (noise(u, v) < 0.05 ? -1 : 0),
      ];
    },
    thatch: (u, v, lu, lv) => [
      M.thatch,
      2.7 +
        (noise(u, v / 5) - 0.5) * 2.6 +
        (v % 9 < 1.5 ? -1.4 : 0) +
        (v < 2 ? -1 : 0),
    ],
    shingle: (u, v) => {
      const r = Math.floor(v / 4),
        x = u + r * 3;
      return [
        M.shingle,
        v % 4 < 1 || x % 6 < 1 ? 1 : 2 + noise(x / 6, r) * 2.2,
      ];
    },
    tile: (u, v) => {
      const r = Math.floor(v / 5),
        x = (u + (r % 2) * 3) % 6,
        y = v % 5;
      return [
        M.tile,
        y < 1.6 - Math.sin((x / 6) * 3.14)
          ? 1
          : 2 + x / 3 + noise(u / 6, r) * 1.2,
      ];
    },
    slate: (u, v) => {
      const r = Math.floor(v / 4),
        x = u + (r % 2) * 4;
      return [
        M.slate,
        v % 4 < 1 || x % 8 < 1 ? 1 : 2.2 + noise(x / 8, r) * 1.8,
      ];
    },
    soil: (u, v) => [M.soil, v % 7 < 3 ? 1.5 : 3 + noise(u, v)],
    flat: (u, v) => [M.stone, 3 + noise(u / 5, v / 5)],
  };
  for (const k of ["thatch", "shingle", "tile", "slate"]) {
    const f = TEX[k];
    TEX[k] = (u, v, a, b) =>
      noise(u / 7 + 9, v / 6) < 0.07 && v < 14
        ? [M.moss, 2 + noise(u, v) * 2]
        : f(u, v, a, b);
  }

  function builder(turn = 0) {
    const depth = turn ? new Float32Array(W * H).fill(-1e4) : null,
      px = new Array(W * H),
      lit = new Uint8Array(W * H),
      b = { px, lit, smoke: [], flags: [], boxes: [], top: 0 };
    const proj = (b.proj = (x, y, z) => [AX + x - y, AY + (x + y) / 2 - z]);
    const face = (b.face = (o, u, v, tex, k = 0, tri, open = []) => {
      const p = proj(...o),
        q = proj(o[0] + u[0], o[1] + u[1], o[2] + u[2]),
        r = proj(o[0] + v[0], o[1] + v[1], o[2] + v[2]),
        a = [q[0] - p[0], q[1] - p[1]],
        c = [r[0] - p[0], r[1] - p[1]],
        det = a[0] * c[1] - a[1] * c[0],
        lu = Math.hypot(...u),
        lv = Math.hypot(...v);
      if (Math.abs(det) < 1) return;
      const xs = [p[0], q[0], r[0], q[0] + c[0]],
        ys = [p[1], q[1], r[1], q[1] + c[1]];
      for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
        for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
          const dx = x + 0.5 - p[0],
            dy = y + 0.5 - p[1],
            s = (dx * c[1] - dy * c[0]) / det,
            t = (a[0] * dy - a[1] * dx) / det;
          if (
            x < 0 ||
            y < 0 ||
            x >= W ||
            y >= H ||
            s < 0 ||
            s > 1 ||
            t < 0 ||
            t > 1 ||
            (tri && t > 1 - Math.abs(2 * s - 1))
          )
            continue;
          const U = s * lu,
            V = t * lv;
          let [pal, val] = tex(U, V, lu, lv),
            glow = 0,
            kk = k;
          for (const [ou, ov, ow, oh, type] of open) {
            const i = U - ou,
              j = V - ov,
              arch =
                type !== "win" && j > oh - ow / 2
                  ? Math.hypot(i - ow / 2, j - (oh - ow / 2)) > ow / 2
                  : 0;
            if (i < -2 || i > ow + 2 || j < -2 || j > oh + 2 || arch) continue;
            if (i < 0 || i > ow || j < 0 || j > oh) {
              pal = M.wood;
              val = j < 0 ? 4 : 1.5;
            } else if (type === "door") {
              pal = M.wood;
              val = i % 4 < 1 ? 0.5 : 2 + noise(i / 4, 0);
              if (Math.abs(j - 4) < 1 || Math.abs(j - oh + 6) < 1) {
                pal = M.dark;
                val = 4;
              }
              if (i > ow - 3 && Math.abs(j - oh / 2) < 1) {
                pal = M.crop;
                val = 4;
              }
            } else if (type === "hole") {
              pal = M.dark;
              val = Math.min(3, i / 3);
            } else {
              const bar =
                Math.abs(i - ow / 2) < 0.8 || Math.abs(j - oh / 2) < 0.8;
              pal = bar ? M.wood : M.slate;
              val = bar ? 2 : 1.5 + ((i + j) / (ow + oh)) * 3;
              glow = bar ? 0 : 1;
            }
          }
          const n = y * W + x;
          if (depth) {
            const value =
              o[0] +
              o[1] +
              o[2] +
              s * (u[0] + u[1] + u[2]) +
              t * (v[0] + v[1] + v[2]);
            if (depth[n] > value + 0.3) continue;
            depth[n] = value;
          }
          px[n] = pal[Math.max(0, Math.min(5, Math.floor(val + kk)))];
          lit[n] = glow;
        }
    });
    /* 보이는 두 면: 왼쪽(밝음), 오른쪽(어두움) */
    b.box = (x, y, w, d, z, h, mat, L = [], R = [], top) => {
      const t = TEX[mat];
      face([x, y + d, z], [w, 0, 0], [0, 0, h], t, 0.4, 0, L);
      face([x + w, y + d, z], [0, -d, 0], [0, 0, h], t, -1.1, 0, R);
      if (top !== 0)
        face([x, y, z + h], [w, 0, 0], [0, d, 0], TEX[top || mat], 0.8);
    };
    b.gable = (x, y, w, d, z, rh, roof, wall, axis = "x", o = 4) => {
      const R = TEX[roof],
        G = TEX[wall];
      if (axis === "x") {
        face([x - o, y - o, z], [w + 2 * o, 0, 0], [0, d / 2 + o, rh], R, -0.3);
        face(
          [x + w, y + d, z],
          [0, -d, 0],
          [0, 0, rh],
          G,
          -1.1,
          1,
          d > 28 ? [[d / 2 - 3, 4, 6, 7, "win"]] : [],
        );
        face(
          [x - o, y + d + o, z - 2],
          [w + 2 * o, 0, 0],
          [0, -d / 2 - o, rh + 2],
          R,
          0.4,
        );
        b.box(
          x - o,
          y + d / 2 - 1,
          w + 2 * o,
          2,
          z + rh - 1,
          2,
          "plank",
          [],
          [],
          0,
        );
      } else {
        face(
          [x - o, y + d + o, z],
          [0, -d - 2 * o, 0],
          [w / 2 + o, 0, rh],
          R,
          0.3,
        );
        face(
          [x, y + d, z],
          [w, 0, 0],
          [0, 0, rh],
          G,
          0.4,
          1,
          w > 28 ? [[w / 2 - 3, 4, 6, 7, "win"]] : [],
        );
        face(
          [x + w + o, y + d + o, z - 2],
          [0, -d - 2 * o, 0],
          [-w / 2 - o, 0, rh + 2],
          R,
          -0.8,
        );
        b.box(
          x + w / 2 - 1,
          y - o,
          2,
          d + 2 * o,
          z + rh - 1,
          2,
          "plank",
          [],
          [],
          0,
        );
      }
    };
    b.pyramid = (x, y, w, d, z, rh, roof) => {
      const a = [x + w / 2, y + d / 2, z + rh];
      for (const [o, u, k] of [
        [[x, y, z], [w, 0, 0], -0.3],
        [[x, y + d, z], [0, -d, 0], 0.2],
        [[x, y + d, z], [w, 0, 0], 0.5],
        [[x + w, y + d, z], [0, -d, 0], -0.9],
      ])
        face(
          o,
          u,
          [a[0] - o[0] - u[0] / 2, a[1] - o[1] - u[1] / 2, rh],
          TEX[roof],
          k,
          1,
        );
    };
    b.chimney = (x, y, z, h = 14) => {
      b.box(x, y, 7, 7, z, h, "brick");
      b.box(x - 1, y - 1, 9, 9, z + h, 3, "stone");
      face([x + 1, y + 1, z + h + 3.2], [5, 0, 0], [0, 5, 0], () => [
        M.dark,
        1,
      ]);
      b.smoke.push(proj(x + 3, y + 3, z + h + 5));
    };
    b.merlons = (x, y, w, d, z) => {
      for (let i = 0; i < w - 3; i += 10)
        b.box(x + i, y + d - 4, 5, 4, z, 6, "stone");
      for (let i = 0; i < d - 3; i += 10)
        b.box(x + w - 4, y + d - 5 - i, 4, 5, z, 6, "stone");
    };
    b.flag = (x, y, z, h = 20, size = 14) => {
      b.box(x, y, 2, 2, z, h, "plank");
      b.flags.push([...proj(x, y, z + h), size]);
    };
    b.barrel = (x, y) => {
      b.box(x, y, 7, 7, 0, 10, "plank");
      for (const z of [2, 8])
        b.box(x - 0.3, y - 0.3, 7.6, 7.6, z, 1, "slate", [], [], 0);
    };
    b.crate = (x, y, s = 9, z = 0) => {
      b.box(x, y, s, s, z, s, "plank");
      b.box(x, y, s, s, z + s - 2, 2, "shingle");
    };
    b.pile = (x, y, n, mat = "log") => {
      for (let z = 0; z < 3; z++)
        b.box(x, y + z * 3, n, (3 - z) * 6, z * 5, 5, mat, [], [], mat);
    };
    b.fence = (x, y, len, ax) => {
      for (let i = 0; i <= len; i += 9)
        b.box(ax ? x + i : x, ax ? y : y + i, 2, 2, 0, 10, "plank");
      for (const z of [4, 8])
        b.box(x, y, ax ? len : 1, ax ? 1 : len, z, 1.5, "plank");
    };
    return b;
  }

  /* 표준 주택: 벽 + 문 + 창 + 지붕 + 굴뚝 */
  function house(
    b,
    {
      w = 44,
      d = 36,
      h = 22,
      rh = 20,
      wall = "timber",
      roof = "thatch",
      axis = "x",
      chim = 1,
      floors = 1,
      x = -w / 2,
      y = -d / 2,
      flag,
    },
  ) {
    const rows = (len, door) => {
      const o = [];
      for (let f = 0; f < floors; f++)
        for (let u = 5; u < len - 10; u += 15) {
          if (door && !f && Math.abs(u - len / 2 + 5) < 11) continue;
          o.push([u, 8 + f * 20, 7, 9, "win"]);
        }
      if (door) o.push([len / 2 - 5, 0, 10, 17, "door"]);
      return o;
    };
    b.box(x - 1, y - 1, w + 2, d + 2, 0, 4, "stone");
    b.box(
      x,
      y,
      w,
      d,
      0,
      h,
      wall,
      rows(w, axis === "x"),
      rows(d, axis === "y"),
      0,
    );
    b.boxes.push([x, y, w, d]);
    b.gable(x, y, w, d, h, rh, roof, wall, axis);
    if (chim)
      b.chimney(
        axis === "x" ? x + 6 : x + w / 2 - 3,
        axis === "x" ? y + d / 2 - 3 : y + 8,
        h + rh * 0.65,
        rh * 0.45 + 5,
      );
    if (flag) b.flag(x + w, y + d, h - 4, 18, 10);
  }
  function tower(b, x, y, s, h, roof = "slate", rh = 26) {
    b.box(
      x,
      y,
      s,
      s,
      0,
      h,
      "stone",
      [[s / 2 - 3, h - 18, 6, 11, "arch"]],
      [[s / 2 - 3, h - 18, 6, 11, "arch"]],
    );
    b.boxes.push([x, y, s, s]);
    if (roof) {
      b.pyramid(x - 3, y - 3, s + 6, s + 6, h, rh, roof);
      b.flag(x + s / 2 - 1, y + s / 2 - 1, h + rh - 3, 14, 12);
    } else b.merlons(x, y, s, s, h);
  }
  const D = [];
  const add = (id, name, fn) => D.push({ id: "building_" + id, name, fn });
  const homes = (key, name, list) =>
    list.forEach((o, i) =>
      add(`${key}_0${i + 1}`, `${name} ${i + 1}`, (b) => {
        house(b, o);
        if (o.extra) o.extra(b);
      }),
    );
  homes("thatch", "초가집", [
    {
      w: 40,
      d: 32,
      h: 19,
      rh: 22,
      wall: "timber",
      chim: 0,
      extra: (b) => b.barrel(24, 8),
    },
    {
      w: 52,
      d: 32,
      h: 17,
      rh: 21,
      wall: "log",
      extra: (b) => b.pile(-30, 20, 18),
    },
    {
      w: 34,
      d: 44,
      h: 20,
      rh: 24,
      wall: "plank",
      axis: "y",
      extra: (b) => b.fence(-28, 28, 36, 1),
    },
  ]);
  homes("wood", "목조 주택", [
    { w: 44, d: 36, roof: "shingle", wall: "log" },
    { w: 40, d: 40, h: 40, floors: 2, roof: "shingle", axis: "y" },
    {
      w: 56,
      d: 34,
      h: 24,
      roof: "shingle",
      wall: "plank",
      extra: (b) => {
        b.crate(30, 6);
        b.crate(31, -6, 7);
      },
    },
    { w: 46, d: 42, h: 40, floors: 2, rh: 24, roof: "tile", flag: 1 },
  ]);
  homes("stone", "석조 주택", [
    { wall: "stone", roof: "slate" },
    { w: 40, d: 46, h: 38, floors: 2, wall: "stone", roof: "tile", axis: "y" },
    {
      w: 58,
      d: 38,
      h: 26,
      wall: "brick",
      roof: "slate",
      extra: (b) => b.chimney(12, -3, 40, 14),
    },
  ]);
  add("noble_01", "귀족 저택 1", (b) => {
    house(b, {
      w: 64,
      d: 42,
      h: 42,
      floors: 2,
      rh: 24,
      wall: "stone",
      roof: "slate",
      x: -40,
      y: -24,
      flag: 1,
    });
    house(b, {
      w: 28,
      d: 36,
      h: 36,
      floors: 2,
      rh: 20,
      roof: "slate",
      axis: "y",
      x: 4,
      y: -4,
      chim: 0,
    });
    b.fence(-44, 34, 34, 1);
  });
  add("noble_02", "귀족 저택 2", (b) => {
    tower(b, -44, -30, 20, 58);
    house(b, {
      w: 58,
      d: 40,
      h: 40,
      floors: 2,
      rh: 25,
      roof: "tile",
      x: -24,
      y: -20,
      flag: 1,
    });
    for (const x of [-18, 26]) {
      b.box(x, 28, 6, 6, 0, 6, "stone");
      b.box(x, 28, 6, 6, 6, 6, "soil", [], [], "soil");
    }
  });
  const field = (b, x, y, w, d, pal) => {
    if (b.barnOnly) return;
    b.face([x, y, 0], [w, 0, 0], [0, d, 0], TEX.soil);
    b.boxes.push([-42, -30, 86, 62]);
  };
  add("farm_01", "밀 농장", (b) => {
    field(b, -4, -20, 46, 52, M.crop);
    house(b, { w: 32, d: 30, h: 20, rh: 19, x: -40, y: -26, wall: "plank" });
    if (b.barnOnly) return;
    b.fence(-4, 34, 46, 1);
    b.fence(44, -20, 52);
  });
  add("farm_02", "채소·가축 농장", (b) => {
    house(b, {
      w: 46,
      d: 28,
      h: 20,
      rh: 20,
      roof: "shingle",
      wall: "plank",
      x: -42,
      y: -36,
      chim: 0,
    });
    if (b.barnOnly) return;
    field(b, -40, 2, 34, 34, M.moss);
    for (let i = 0; i < 3; i++)
      b.box(10 + i * 9, 6 + (i % 2) * 10, 8, 6, 3, 6, "flat");
    b.fence(2, 36, 40, 1);
    b.fence(44, -4, 40);
    b.box(-2, -6, 14, 10, 0, 9, "thatch");
  });
  add("windmill", "풍차", (b) => {
    b.box(-24, -24, 48, 48, 0, 16, "stone", [[18, 0, 11, 15, "door"]]);
    b.box(
      -18,
      -18,
      36,
      36,
      16,
      44,
      "plank",
      [[14, 18, 8, 9, "win"]],
      [[14, 26, 8, 9, "win"]],
      0,
    );
    b.boxes.push([-24, -24, 48, 48]);
    b.pyramid(-22, -22, 44, 44, 60, 26, "shingle");
    b.mill = [22, 0, 54];
  });
  add("lumber", "벌목장", (b) => {
    house(b, {
      w: 36,
      d: 30,
      h: 20,
      rh: 18,
      wall: "log",
      roof: "shingle",
      x: -40,
      y: -32,
    });
    b.pile(4, -26, 36);
    b.pile(-30, 14, 30);
    for (const [x, y] of [
      [16, 14],
      [30, 4],
    ])
      b.box(x, y, 9, 9, 0, 7, "log", [], [], "shingle");
    b.box(14, 28, 22, 6, 4, 6, "log");
    b.box(19, 30, 2, 2, 10, 8, "slate");
  });
  add("mine", "광산", (b) => {
    b.box(-42, -34, 58, 40, 0, 26, "stone", [[17, 0, 24, 24, "hole"]]);
    b.box(-36, -30, 42, 30, 26, 14, "stone");
    b.box(-24, -24, 24, 18, 40, 9, "stone");
    b.boxes.push([-42, -34, 58, 40]);
    for (const x of [-27, 0]) b.box(x, 6, 4, 4, 0, 27, "plank");
    b.box(-28, 6, 34, 4, 26, 4, "plank");
    for (const x of [-19, -7]) b.box(x, 6, 2, 34, 0, 1, "slate");
    b.box(-20, 22, 16, 12, 3, 9, "plank", [], [], "slate");
    b.pile(16, 8, 18, "stone");
  });
  add("quarry", "채석장", (b) => {
    b.box(-46, -38, 34, 30, 0, 36, "flat");
    b.box(-12, -38, 30, 22, 0, 22, "flat");
    b.box(-46, -8, 20, 26, 0, 18, "flat");
    b.boxes.push([-46, -38, 64, 30]);
    for (const [x, y, s, z] of [
      [-4, 4, 13, 0],
      [12, 8, 13, 0],
      [2, 6, 11, 13],
      [24, -12, 10, 0],
    ])
      b.box(x, y, s, s, z, s * 0.8, "stone");
    b.box(34, -22, 3, 3, 0, 48, "plank");
    b.box(14, -22, 24, 3, 46, 3, "plank");
    b.box(16, -21, 1, 1, 24, 22, "slate");
    b.box(11, -24, 10, 8, 17, 7, "stone");
  });
  add("warehouse_00", "저장고", (b) => {
    house(b, {
      w: 44,
      d: 34,
      h: 18,
      rh: 16,
      wall: "plank",
      roof: "thatch",
      chim: 0,
    });
    b.crate(26, 4);
    b.barrel(-26, 22);
  });
  add("warehouse_01", "목조 창고", (b) => {
    house(b, {
      w: 62,
      d: 40,
      h: 28,
      rh: 22,
      wall: "plank",
      roof: "shingle",
      chim: 0,
      axis: "y",
    });
    b.crate(36, 0, 11);
    b.crate(37, 13);
    b.crate(37, 2, 8, 11);
  });
  add("warehouse_02", "석조 창고", (b) => {
    house(b, {
      w: 70,
      d: 42,
      h: 30,
      rh: 20,
      wall: "stone",
      roof: "slate",
      chim: 0,
    });
    for (let i = 0; i < 4; i++) b.barrel(-30 + i * 9, 25);
  });
  add("smithy", "대장간", (b) => {
    house(b, {
      w: 40,
      d: 36,
      h: 28,
      rh: 19,
      wall: "stone",
      roof: "slate",
      x: -38,
      y: -28,
    });
    b.box(8, -12, 20, 20, 0, 13, "brick", [[5, 2, 10, 9, "hole"]]);
    b.chimney(14, -8, 13, 34);
    b.forge = b.proj(18, 9, 6);
    for (const [x, y] of [
      [34, -16],
      [34, 24],
      [6, 24],
    ])
      b.box(x, y, 3, 3, 0, 27, "plank");
    b.box(4, -18, 36, 48, 27, 3, "shingle");
    b.box(12, 18, 5, 5, 0, 6, "log");
    b.box(9, 18, 12, 6, 6, 4, "slate");
    b.barrel(28, 20);
  });
  add("market", "시장", (b) => {
    b.tents = [
      [-44, -30],
      [6, -30],
      [-20, 8],
    ];
    for (const [x, y] of b.tents) {
      for (const [i, j] of [
        [0, 0],
        [32, 0],
        [0, 24],
        [32, 24],
      ])
        b.box(x + i, y + j, 2, 2, 0, 24, "plank");
      b.box(x + 2, y + 14, 28, 10, 0, 10, "plank");
      for (let i = 0; i < 5; i++)
        b.box(
          x + 3 + i * 5.5,
          y + 17,
          4,
          4,
          10,
          4,
          ["tile", "thatch", "shingle", "brick", "soil"][i],
        );
      b.boxes.push([x, y, 34, 26]);
    }
    b.barrel(28, 14);
    b.crate(30, 28);
  });
  const well = (b, r) => {
    b.box(-13, -13, 26, 26, 0, 11, "stone");
    b.face([-9, -9, 11.2], [18, 0, 0], [0, 18, 0], () => [M.dark, 1]);
    b.boxes.push([-13, -13, 26, 26]);
    if (r) {
      for (const x of [-12, 9]) b.box(x, -2, 3, 3, 11, 22, "plank");
      b.box(-1, -1, 1, 1, 18, 15, "slate");
      b.box(-4, -3, 7, 6, 13, 6, "plank");
      b.gable(-14, -10, 28, 20, 31, 11, r, "plank");
    } else {
      b.box(11, 11, 4, 4, 0, 8, "plank");
      b.box(-2, -2, 4, 4, 11, 16, "stone");
      b.pyramid(-5, -5, 10, 10, 27, 7, "slate");
    }
  };
  add("well_01", "지붕 우물", (b) => well(b, "shingle"));
  add("well_02", "광장 석조 우물", (b) => well(b));
  add("tavern", "선술집", (b) => {
    house(b, { w: 58, d: 44, h: 42, floors: 2, rh: 26, roof: "tile", flag: 1 });
    b.box(14, 22, 2, 12, 30, 2, "plank");
    b.box(14, 28, 2, 8, 19, 10, "shingle");
    b.box(14.5, 30, 2, 4, 22, 4, "thatch");
    b.barrel(-34, 26);
    b.barrel(-24, 28);
    b.crate(32, 8);
  });
  add("barracks", "병영", (b) => {
    house(b, {
      w: 66,
      d: 34,
      h: 30,
      rh: 18,
      wall: "stone",
      roof: "shingle",
      x: -44,
      y: -34,
      flag: 1,
    });
    tower(b, 22, -34, 22, 52, null);
    for (let i = 0; i < 5; i++) {
      b.box(-34 + i * 7, 14, 1.5, 1.5, 0, 20, "plank");
      b.box(-34 + i * 7, 14, 2, 2, 20, 4, "flat");
    }
    b.box(-36, 14, 32, 2, 9, 2, "plank");
    b.box(18, 20, 3, 3, 0, 18, "plank");
    b.box(14, 21, 11, 4, 9, 11, "thatch");
    b.fence(-46, 36, 86, 1);
  });
  add("church", "교회", (b) => {
    house(b, {
      w: 64,
      d: 38,
      h: 36,
      rh: 28,
      wall: "stone",
      roof: "slate",
      x: -42,
      y: -19,
      chim: 0,
    });
    tower(b, 20, -15, 28, 78, "slate", 34);
    b.face([28, 13.2, 0], [12, 0, 0], [0, 0, 22], TEX.stone, 0.4, 0, [
      [1, 0, 10, 20, "door"],
    ]);
    b.box(33, -2, 2, 2, 110, 13, "thatch");
    b.box(30, -2, 8, 2, 118, 2, "thatch");
  });
  add("palace", "왕궁", (b) => {
    tower(b, -48, -48, 22, 62);
    tower(b, 24, -48, 22, 62);
    house(b, {
      w: 64,
      d: 40,
      h: 58,
      floors: 3,
      rh: 30,
      wall: "stone",
      roof: "slate",
      x: -32,
      y: -38,
      chim: 0,
    });
    tower(b, -48, 20, 22, 46, "tile", 24);
    b.box(-26, 26, 50, 10, 0, 24, "stone", [[18, 0, 15, 21, "door"]]);
    b.boxes.push([-26, 26, 50, 10]);
    b.merlons(-26, 26, 50, 10, 24);
    tower(b, 24, 20, 22, 46, "tile", 24);
    b.banners = [
      [-22, 36],
      [10, 36],
    ];
  });

  function canvas() {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  }
  function turned(r) {
    const base = builder(r),
      b = { ...base };
    const xy = (x, y, z) =>
      r === 1 ? [-y, x, z] : r === 2 ? [-x, -y, z] : [y, -x, z];
    function box(x, y, w, d) {
      let [a, c] = xy(x, y),
        [e, f] = xy(x + w, y + d);
      return [Math.min(a, e), Math.min(c, f), Math.abs(e - a), Math.abs(f - c)];
    }
    b.proj = (...args) => base.proj(...xy(...args));
    b.face = (p, u, v, ...args) =>
      base.face(xy(...p), xy(...u), xy(...v), ...args);
    b.box = (x, y, w, d, z, h, m, L = [], R = [], top) => {
      let windows = (arr) => arr.filter((q) => q[4] === "win");
      let [l, a] =
        r === 1
          ? [R, windows(L)]
          : r === 2
            ? [windows(L), windows(R)]
            : [windows(R), L];
      base.box(...box(x, y, w, d), z, h, m, l, a, top);
    };
    b.gable = (x, y, w, d, z, h, roof, wall, axis = "x", o) =>
      base.gable(
        ...box(x, y, w, d),
        z,
        h,
        roof,
        wall,
        r % 2 ? (axis === "x" ? "y" : "x") : axis,
        o,
      );
    for (let k of ["pyramid", "merlons"])
      b[k] = (x, y, w, d, ...a) => base[k](...box(x, y, w, d), ...a);
    for (let [k, w] of [
      ["chimney", 7],
      ["flag", 2],
      ["barrel", 7],
      ["crate", 9],
    ])
      b[k] = (x, y, ...a) => {
        let n = k === "crate" ? a[0] || 9 : w;
        base[k](...box(x, y, n, n).slice(0, 2), ...a);
      };
    b.fence = (x, y, n, ax) => {
      let [a, c] = box(x, y, ax ? n : 0, ax ? 0 : n);
      base.fence(a, c, n, r % 2 ? !ax : ax);
    };
    b.pile = (x, y, n, m = "log") => {
      for (let z = 0; z < 3; z++)
        b.box(x, y + z * 3, n, (3 - z) * 6, z * 5, 5, m, [], [], m);
    };
    return b;
  }
  function get(id, rot = 0, barn = false) {
    let key = id + "@" + rot + (barn ? "barn" : "");
    if (cache.has(key)) return cache.get(key);
    const d = D.find((q) => q.id === id),
      b = rot ? turned(rot) : builder();
    b.barnOnly = barn;
    d.fn(b);
    const base = canvas(),
      night = canvas(),
      lights = canvas(),
      shadow = canvas(),
      k = base.getContext("2d"),
      l = lights.getContext("2d");
    let x0 = W,
      y0 = H,
      x1 = 0,
      y1 = 0;
    b.px.forEach((c, n) => {
      if (!c) return;
      const x = n % W,
        y = (n / W) | 0;
      k.fillStyle = c;
      k.fillRect(x, y, 1, 1);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x + 1);
      y1 = Math.max(y1, y + 1);
      if (b.lit[n]) {
        l.fillStyle = noise(x / 3, y / 4) < 0.5 ? "#ffc45e" : "#ffe39a";
        l.fillRect(x, y, 1, 1);
      }
    });
    const nk = night.getContext("2d");
    nk.drawImage(base, 0, 0);
    nk.globalCompositeOperation = "source-atop";
    nk.fillStyle = "#0c163499";
    nk.fillRect(0, 0, W, H);
    const sk = shadow.getContext("2d");
    sk.fillStyle = "#14202255";
    for (const [x, y, w, h] of b.boxes) {
      sk.beginPath();
      for (const [a, c] of [
        [x, y],
        [x + w, y],
        [x + w + 16, y + 7],
        [x + w + 16, y + h + 7],
        [x + 8, y + h + 5],
        [x, y + h],
      ])
        sk.lineTo(...b.proj(a, c, 0));
      sk.fill();
    }
    const s = {
      b,
      base,
      night,
      lights,
      shadow,
      bounds: { x: x0 - AX, y: y0 - AY, w: x1 - x0, h: y1 - y0 },
    };
    cache.set(key, s);
    return s;
  }
  function meta(id) {
    const s = get(id),
      B = s.b.boxes,
      xs = B.flatMap((r) => [r[0], r[0] + r[2]]),
      ys = B.flatMap((r) => [r[1], r[1] + r[3]]),
      a = Math.min(...xs),
      c = Math.max(...xs),
      e = Math.min(...ys),
      f = Math.max(...ys);
    return {
      id,
      name: D.find((d) => d.id === id).name,
      anchor: { x: AX, y: AY },
      imageBounds: s.bounds,
      footprint: {
        tileSize: [64, 32],
        units: 32,
        tiles: [Math.ceil((c - a) / 32), Math.ceil((f - e) / 32)],
        world: { x: a, y: e, w: c - a, h: f - e },
        polygon: [
          [a, e],
          [c, e],
          [c, f],
          [a, f],
        ].map(([x, y]) => [x - y, (x + y) / 2]),
      },
      collision: B.map(([x, y, w, h]) => ({ x, y, w, h })),
      depthY: (c + f) / 2,
    };
  }
  function poly(c, col, pts) {
    c.fillStyle = col;
    c.beginPath();
    for (const p of pts) c.lineTo(Math.round(p[0]), Math.round(p[1]));
    c.fill();
  }
  /* (x,y)=점유 영역 중심의 지면 좌표. alpha로 NPC 가림 처리 */
  function draw(
    ctx,
    id,
    x,
    y,
    {
      time = 0,
      night = false,
      shadow = true,
      color = "#8e3438",
      alpha = 1,
      scale = 1,
      rot = 0,
    } = {},
  ) {
    const s = get(id, rot),
      b = s.b,
      t = time / 1000;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    ctx.translate(-AX, -AY);
    if (shadow) ctx.drawImage(s.shadow, 0, 0);
    ctx.globalAlpha = alpha;
    ctx.drawImage(night ? s.night : s.base, 0, 0);
    if (night) {
      ctx.drawImage(s.lights, 0, 0);
      ctx.globalAlpha = alpha * 0.25;
      for (const d of [-1, 1]) {
        ctx.drawImage(s.lights, d, 0);
        ctx.drawImage(s.lights, 0, d);
      }
      ctx.globalAlpha = alpha;
    }
    for (const [px, py] of b.banners || []) {
      const w = Math.round(Math.sin(t * 2 + px));
      poly(ctx, color, [
        b.proj(px, py + 0.5, 22),
        b.proj(px + 8, py + 0.5, 22),
        b.proj(px + 8 + w, py + 0.5, 4),
        b.proj(px + 4 + w, py + 0.5, 8),
        b.proj(px + w, py + 0.5, 4),
      ]);
    }
    for (const [px, py] of b.tents || []) {
      const z = 24 + Math.sin(t * 2.4 + px) * 1.2,
        P = b.proj;
      for (let i = 0; i < 6; i++) {
        const u = px - 3 + i * 6.5,
          c = i % 2 ? "#d8cda9" : color;
        poly(ctx, c, [
          P(u, py - 3, 24),
          P(u + 6.5, py - 3, 24),
          P(u + 6.5, py + 12, 36),
          P(u, py + 12, 36),
        ]);
        poly(ctx, c, [
          P(u, py + 12, 36),
          P(u + 6.5, py + 12, 36),
          P(u + 6.5, py + 27, z),
          P(u, py + 27, z),
        ]);
        poly(ctx, c, [
          P(u, py + 27, z),
          P(u + 6.5, py + 27, z),
          P(u + 3, py + 27, z - 5),
        ]);
      }
    }
    for (const [fx, fy, n] of b.flags)
      for (let i = 0; i < n; i++) {
        const w = ((Math.sin(t * 5 - i * 0.55) * i) / n) * 2.5;
        ctx.fillStyle = color;
        ctx.fillRect(
          fx + 1 + i,
          Math.round(fy + w),
          1,
          8 - (i > n - 3 ? 3 : 0),
        );
        ctx.fillStyle =
          Math.cos(t * 5 - i * 0.55) > 0 ? "#ffffff35" : "#00000030";
        ctx.fillRect(fx + 1 + i, Math.round(fy + w), 1, 7);
      }
    if (b.mill) {
      const [mx, my, mz] = b.mill,
        P = (r, n) => {
          const a = t * 0.9 + n;
          return b.proj(mx + 3, my + Math.cos(a) * r, mz + Math.sin(a) * r);
        };
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708,
          pt = (r, o) => P(Math.hypot(r, o), a + Math.atan2(o, r));
        poly(ctx, night ? "#77736c" : "#d9cda8", [
          pt(10, 1),
          pt(42, 1),
          pt(42, 11),
          pt(10, 8),
        ]);
        ctx.strokeStyle = "#3d2b20";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let r = 10; r <= 42; r += 8) {
          ctx.moveTo(...pt(r, 1));
          ctx.lineTo(...pt(r, 10));
        }
        ctx.stroke();
        poly(ctx, "#4a3426", [pt(0, -1), pt(44, -1), pt(44, 1.5), pt(0, 1.5)]);
      }
      poly(ctx, "#2c231d", [P(4, 0), P(4, 1.57), P(4, 3.14), P(4, 4.71)]);
    }
    if (b.forge) {
      const [fx, fy] = b.forge;
      for (let i = 0; i < 14; i++) {
        const p = (t * 1.6 + noise(i, 1)) % 1;
        ctx.fillStyle = ["#fff0a0", "#ffad3b", "#e0582a"][(p * 3) | 0];
        ctx.fillRect(
          Math.round(fx - 4 + noise(i, 2) * 8),
          Math.round(fy + 2 - p * 9),
          2,
          2,
        );
      }
      ctx.fillStyle = `rgba(255,130,40,${(night ? 0.22 : 0.08) + Math.sin(t * 9) * 0.03})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 14, 0, 7);
      ctx.fill();
    }
    for (const [sx, sy] of b.smoke)
      for (let i = 0; i < 5; i++) {
        const p = (t * 0.22 + i / 5) % 1,
          r = Math.round(2 + p * 4);
        ctx.fillStyle = `rgba(${night ? "120,126,145" : "215,212,200"},${0.6 * (1 - p)})`;
        const X = Math.round(sx + p * p * 16 + Math.sin(p * 7 + i) * 2),
          Y = Math.round(sy - p * 34);
        ctx.fillRect(X - r, Y - r / 2, r * 2, r);
        ctx.fillRect(X - r / 2, Y - r, r, r * 2);
      }
    ctx.restore();
  }
  /* NPC가 건물보다 뒤에 있고 이미지에 가려지면 true */
  function occludes(id, bx, by, nx, ny, rot = 0) {
    const s = get(id, rot),
      lx = Math.round(nx - bx + AX),
      ly = Math.round(ny - by + AY);
    if (ny >= by + meta(id).depthY) return false;
    return [4, 12].some((h) => {
      const x = lx,
        y = ly - h;
      return x >= 0 && y >= 0 && x < W && y < H && !!s.b.px[y * W + x];
    });
  }
  return {
    draw,
    get,
    meta,
    occludes,
    list: D.map(({ id, name }) => ({ id, name })),
    W,
    H,
    anchor: { x: AX, y: AY },
    noise,
  };
}
