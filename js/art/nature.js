function NatureLib() {
  const W = 128,
    H = 160,
    AX = 64,
    AY = 146,
    cache = new Map();
  const rng = (s) => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hash = (s) =>
    [...s].reduce(
      (h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619),
      2166136261,
    );
  const P = (s) => s.split(" ").map((c) => "#" + c);
  const LEAF = [
    P("2c4a30 3f6338 577e41 759a4b 98b55c bfcf7c"),
    P("1f3b2b 2e5232 436b37 5d853f 7fa04a a8bb62"),
    P("4a2d22 71402a 99592f ba7b35 d2a044 e6c566"),
    P("3a3b33 57574b 75746a 9a9a94 c4c8c6 eef0ec"),
  ];
  const PINE = [
    P("17322b 23463a 315944 446f4c 5f8757 87a569"),
    P("122c29 1c3f35 29533e 3b6845 547f4d 769a5c"),
    P("1b2e27 293f30 3a5237 506740 6d7e49 939858"),
    P("142a2c 1f3b3a 2e4f49 456459 c3ced0 f0f3f1"),
  ];

  const BARK = P("2b201b 453327 5f4734 7b5e43 9a7a56 b89a70");
  const BIRCH = P("3b3a35 77766a a7a594 c9c6b0 dfdcc4 f0ecd6");
  const DEAD = P("2e2a27 484139 63594c 7f7362 9c8f7a b9ac94");
  const STONE = P("34383a 4b5050 646964 80837a 9d9e90 bebcaa");
  function make(seed, season) {
    const r = rng(seed),
      layers = [],
      g = { r, season, layers, R: (a, b) => a + r() * (b - a) };
    g.layer = (amp = 0) => {
      const l = { p: [], amp, phase: r() * 6.3 };
      layers.push(l);
      return l;
    };
    g.shade = (pal, v) => pal[Math.max(0, Math.min(5, Math.floor(v)))];
    g.dot = (l, x, y, c, w = 1, h = 1) =>
      l.p.push([Math.round(x), Math.round(y), c, w, h]);
    /* 굵기가 줄어드는 가지: 왼쪽 밝고 오른쪽 어두움 + 나뭇결 */
    g.limb = (l, x0, y0, x1, y1, a, b, pal = BARK) => {
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          w = Math.max(1, Math.round(a + (b - a) * t)),
          x = x0 + (x1 - x0) * t + Math.sin(t * 5 + x1) * 0.8,
          y = y0 + (y1 - y0) * t;
        for (let k = 0; k < w; k++) {
          const grain = r() < 0.18 ? -1.3 : r() < 0.08 ? 1 : 0;
          g.dot(l, x - w / 2 + k, y, g.shade(pal, 4.3 - (k / w) * 3.6 + grain));
        }
      }
    };
    /* 잎 군집: 3~4px 잎 조각을 겹쳐 좌상단 광원으로 음영 */
    g.clump = (l, cx, cy, rx, ry, pal, needle) => {
      const n = rx * ry * 0.75;
      for (let i = 0; i < n; i++) {
        const a = r() * 6.283,
          d = Math.sqrt(r()),
          dx = Math.cos(a) * d,
          dy = Math.sin(a) * d,
          x = cx + dx * rx,
          y = cy + dy * ry,
          v = 2.4 - dx * 1.1 - dy * 1.9 + (i / n) * 0.8 + r() * 1.4 - 0.7,
          c = g.shade(pal, v),
          d2 = g.shade(pal, v - 1.5);
        if (needle) {
          const s = dx < 0 ? -1 : 1;
          g.dot(l, x, y, c, 2, 1);
          g.dot(l, x + s * 2, y + 1, c);
          g.dot(l, x, y + 1, d2);
          if (dy > 0.35) g.dot(l, x, y + 2, d2, 1, 2);
        } else {
          g.dot(l, x, y, c, 2, 2);
          g.dot(l, x - 1, y + 1, c);
          g.dot(l, x + 2, y + 1, d2);
          g.dot(l, x + 1, y + 2, d2);
        }
      }
    };
    g.roots = (l, x, w, pal = BARK) => {
      for (const s of [-1, -0.4, 0.6, 1])
        g.limb(
          l,
          x + s * w * 0.2,
          AY - 5,
          x + s * (w + g.R(2, 6)),
          AY + g.R(-1, 2),
          w * 0.45,
          1,
          pal,
        );
    };
    g.bare = (l, x, y, ang, len, w, depth, pal) => {
      const x1 = x + Math.cos(ang) * len,
        y1 = y + Math.sin(ang) * len;
      g.limb(l, x, y, x1, y1, w, Math.max(1, w * 0.55), pal);
      if (depth > 0)
        for (const s of [-1, 1])
          g.bare(
            l,
            x1,
            y1,
            ang + s * g.R(0.35, 0.85),
            len * g.R(0.6, 0.8),
            w * 0.55,
            depth - 1,
            pal,
          );
    };
    return g;
  }
  /* 소나무: [높이,폭,층수,기울기,하단 빈 줄기,결손 확률] */
  function pine(g, [h, w, n, lean, bare, gap]) {
    const t = g.layer(),
      top = AY - h;
    g.roots(t, AX, 7);
    g.limb(t, AX, AY - 2, AX + lean, top + 8, 8, 1);
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1),
        y = AY - bare - (h - bare - 10) * k,
        x = AX + lean * (1 - (y - top) / h),
        span = w * (1 - k * 0.82);
      for (const s of g.r() < 0.5 ? [-1, 1, 0] : [1, -1, 0]) {
        if (s && g.r() < gap) continue;
        const len = span * g.R(0.6, 1.1),
          ex = x + s * len * 0.62,
          ey = y + g.R(-2, 6) + (s ? 3 : -3);
        if (s) g.limb(t, x, y - 4, ex + s * len * 0.25, ey + 2, 3, 1);
        g.clump(
          g.layer(k > 0.2 ? 0.9 : 0.5),
          ex,
          ey,
          Math.max(4, len * (s ? 0.55 : 0.45)),
          Math.max(4, 6 + span * 0.08),
          PINE[g.season],
          true,
        );
      }
    }
    g.clump(g.layer(1), AX + lean, top + 6, 4, 8, PINE[g.season], true);
  }
  /* 활엽수: 수관 덩어리 [x,높이,반지름] 배치마다 가지가 연결됨 */
  function broad(
    g,
    crown,
    { fork = 40, tw = 12, lean = 0, bark = BARK, birch } = {},
  ) {
    const t = g.layer(),
      fx = AX + lean,
      fy = AY - fork;
    g.roots(t, AX, tw, bark);
    g.limb(t, AX, AY - 2, fx, fy, tw, tw * 0.65, bark);
    for (const [x, y, s] of crown) {
      const ex = AX + x,
        ey = AY - y;
      g.limb(
        t,
        fx,
        fy + 3,
        (fx + ex) / 2 + g.R(-4, 4),
        (fy + ey) / 2,
        tw * 0.45,
        3,
        bark,
      );
      g.limb(t, (fx + ex) / 2, (fy + ey) / 2, ex, ey, 3, 1, bark);
      for (let i = 0; i < 3; i++)
        g.limb(t, ex, ey, ex + g.R(-s, s), ey + g.R(-s, s * 0.4), 2, 1, bark);
    }
    if (birch)
      for (let i = 0; i < fork + 12; i += g.r() * 5 + 2)
        g.dot(
          t,
          AX + (lean * i) / fork - g.R(1, tw / 2),
          AY - 6 - i,
          "#35332e",
          g.R(2, 5),
          1,
        );
    for (const [x, y, s] of [...crown].sort((a, b) => b[1] - a[1])) {
      g.clump(
        g.layer(),
        AX + x + 2,
        AY - y + 3,
        s * 0.8,
        s * 0.6,
        LEAF[g.season].slice(0, 3).concat(Array(3).fill(LEAF[g.season][2])),
      );
      for (const [dx, dy, f] of [
        [-0.45, -0.3, 0.62],
        [0.45, -0.05, 0.6],
        [-0.2, 0.35, 0.55],
        [0.1, -0.45, 0.55],
      ])
        g.clump(
          g.layer(g.r() < 0.7 ? 1 : 0),
          AX + x + dx * s + g.R(-2, 2),
          AY - y + dy * s * 0.8,
          s * f,
          s * f * 0.75,
          LEAF[g.season],
        );
    }
  }
  function dead(g, [h, w, lean, a, b]) {
    const l = g.layer();
    g.roots(l, AX, w, DEAD);
    g.limb(l, AX, AY - 2, AX + lean, AY - h, w, w * 0.5, DEAD);
    g.bare(l, AX + lean, AY - h, -1.57 + a, h * 0.3, w * 0.45, 3, DEAD);
    g.bare(
      l,
      AX + lean * 0.6,
      AY - h * 0.62,
      -1.57 + b,
      h * 0.34,
      w * 0.4,
      2,
      DEAD,
    );
  }
  function old(g, crown, o) {
    broad(g, crown, o);
    const l = g.layer();
    g.clump(
      l,
      AX - 2,
      AY - 20,
      5,
      9,
      P("17110e 1f1814 291f19 33261e 3d2e24 493629"),
    );
    for (let i = 0; i < 70; i++)
      g.dot(
        l,
        AX - o.tw / 2 + g.R(0, 5),
        AY - g.R(2, 30),
        g.shade(LEAF[g.season === 3 ? 3 : 0], g.R(1, 4)),
        2,
        1,
      );
  }
  function bush(g, parts, berry) {
    const t = g.layer();
    for (const [x, y, s] of parts)
      g.limb(t, AX + x * 0.3, AY, AX + x, AY - y, 3, 1);
    for (const [x, y, s] of [...parts].sort((a, b) => b[1] - a[1])) {
      g.clump(g.layer(0.6), AX + x, AY - y, s, s * 0.75, LEAF[g.season]);
      const l = g.layer(0.6);
      if (berry)
        for (let i = 0; i < 7; i++) {
          const bx = AX + x + g.R(-s, s) * 0.7,
            by = AY - y + g.R(-s, s) * 0.5;
          if (g.season !== 3) {
            g.dot(l, bx, by, berry, 2, 2);
            g.dot(l, bx, by, "#f4dfc0");
          }
        }
    }
  }
  function blades(g, n, spread, h, curl, seedHead) {
    const pal = LEAF[g.season];
    for (let j = 0; j < 4; j++) {
      const l = g.layer(j ? 1 : 0);
      for (let i = 0; i < n / 4; i++) {
        const x = AX + g.R(-spread, spread),
          y = AY + g.R(-3, 2),
          len = g.R(h * 0.5, h),
          b = g.R(-curl, curl),
          v = g.R(1, 4.5);
        for (let k = 0; k < len; k++) {
          const t = k / len;
          g.dot(
            l,
            x + b * t * t,
            y - k,
            g.shade(pal, v + t * 1.5),
            t < 0.4 ? 2 : 1,
            1,
          );
        }
        if (seedHead && i % 2 === 0)
          g.dot(l, x + b, y - len - 2, seedHead, 2, 4);
      }
    }
  }
  function flower(g, [col, light, n, h, shape]) {
    blades(g, 20, 11, h * 0.55, 5);
    for (let i = 0; i < n; i++) {
      const l = g.layer(1),
        x = AX + g.R(-12, 12),
        y = AY - g.R(h * 0.55, h);
      g.limb(l, AX + (x - AX) * 0.4, AY, x, y, 1, 1, LEAF[g.season]);
      if (g.season === 3) {
        g.dot(l, x - 1, y - 1, "#a99b83", 3, 2);
        continue;
      }
      const pts = [
        [
          [-2, 0],
          [2, 0],
          [0, -2],
          [0, 2],
        ],
        [
          [-1, -3],
          [-1, -1],
          [-2, 1],
          [0, 1],
        ],
        [
          [-3, 0],
          [-2, -2],
          [0, -3],
          [2, -2],
          [3, 0],
          [0, 1],
        ],
      ][shape];
      for (const [a, b] of pts) {
        g.dot(l, x + a, y + b, col, 2, 2);
        g.dot(l, x + a, y + b, light);
      }
      g.dot(l, x, y, "#e8bd4b", 2, 2);
    }
  }
  /* 바위: 보로노이 면 분할 + 면별 음영 + 모서리 광택 + 균열 + 이끼 */
  function boulder(g, l, cx, w, h, moss, base = AY) {
    const faces = [...Array(Math.round(w / 7) + 3)].map(() => [
        g.R(-1, 1),
        g.R(0, 1),
        g.R(-0.5, 0.5),
      ]),
      edge = [...Array(9)].map(() => g.R(0.78, 1.1));
    const face = (x, y) => {
      let best = 9,
        k = 0;
      faces.forEach((f, i) => {
        const d = (x - f[0]) ** 2 + ((y - f[1]) * 1.6) ** 2;
        if (d < best) {
          best = d;
          k = i;
        }
      });
      return k;
    };
    for (let py = -h - 3; py <= 4; py++)
      for (let px = -w; px <= w; px++) {
        const x = px / w,
          y = -py / h,
          a = (x + 1) * 4,
          i = Math.min(7, Math.max(0, a | 0)),
          e = edge[i] + (edge[i + 1] - edge[i]) * (a - i);
        if (
          y > e * Math.sqrt(Math.max(0, 1 - x * x * 0.85)) ||
          y < (-(1 - x * x) * 3) / h ||
          Math.abs(x) > 0.98
        )
          continue;
        const k = face(x, y),
          f = faces[k];
        let v =
          2.5 - f[0] * 1.4 + (f[1] - 0.45) * 2.6 + f[2] + (g.r() - 0.5) * 0.8;
        if (face(x - 1.5 / w, y + 1.5 / h) !== k) v += 1.3;
        else if (face(x + 1.5 / w, y - 1.5 / h) !== k) v -= 1.4;
        if (y < 0.08) v -= 1;
        let c = g.shade(STONE, v);
        const m =
          Math.sin(px * 0.31 + f[0] * 7) + Math.sin(py * 0.47 + px * 0.13);
        if (moss && y > 0.5 && m + y * 2 + g.r() > 3.1 - moss)
          c = g.shade(LEAF[g.season], v);
        g.dot(l, cx + px, base + py, c);
      }
    let x = cx + g.R(-w * 0.4, w * 0.4),
      y = base - h * 0.7;
    for (let i = 0; i < h * 0.45; i++) {
      g.dot(l, x, y, STONE[0]);
      g.dot(l, x + 1, y, STONE[4]);
      x += Math.round(g.R(-1, 1));
      y++;
    }
  }
  function stones(g, list, moss) {
    const l = g.layer();
    for (const [x, y, w, h] of list) boulder(g, l, AX + x, w, h, moss, AY + y);
  }
  function rings(g, l, cx, cy, rx, ry) {
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) {
        const d = Math.hypot(x / rx, y / ry);
        if (d <= 1)
          g.dot(
            l,
            cx + x,
            cy + y,
            d > 0.86
              ? BARK[2]
              : (d * 5 + g.r() * 0.3) % 1 < 0.3
                ? "#8d6842"
                : x + y < 0
                  ? "#d0ad75"
                  : "#b99260",
          );
      }
  }
  function log(g, [len, rad, slope, moss]) {
    const l = g.layer(),
      x0 = AX - len / 2,
      y0 = AY - rad - (len * slope) / 2;
    for (let i = 0; i <= len; i++) {
      const y = y0 + i * slope;
      for (let k = -rad; k <= rad; k++) {
        const v =
          2.6 -
          (k / rad) * 2 +
          (g.r() < 0.2 ? -1.2 : 0) +
          (Math.sin(i * 0.25 + k * 1.7) > 0.85 ? -1 : 0);
        g.dot(
          l,
          x0 + i,
          y + k,
          moss && k < -rad * 0.4 && Math.sin(i * 0.2) + g.r() > 0.9
            ? g.shade(LEAF[g.season], v)
            : g.shade(BARK, v),
        );
      }
    }
    g.limb(
      l,
      x0 + len * 0.35,
      y0 + len * slope * 0.35 - rad,
      x0 + len * 0.25,
      y0 - rad - 13,
      5,
      2,
    );
    rings(g, l, x0 + len, y0 + len * slope, Math.round(rad * 0.65), rad);
  }
  function stump(g, [w, h, jag, moss]) {
    const l = g.layer();
    g.roots(l, AX, w * 1.6);
    g.limb(l, AX, AY, AX, AY - h, w * 2, w * 1.8);
    rings(g, l, AX, AY - h, w, Math.round(w * 0.45));
    for (let i = 0; i < jag; i++) {
      const x = AX + g.R(-w, w * 0.5);
      g.limb(l, x, AY - h, x + g.R(-2, 2), AY - h - g.R(5, 14), 4, 1);
    }
    for (let i = 0; i < moss; i++)
      g.dot(
        l,
        AX - w + g.R(0, w),
        AY - g.R(1, h * 0.7),
        g.shade(LEAF[g.season], g.R(1, 5)),
        2,
        2,
      );
  }

  const D = [];
  const add = (cat, prefix, names, fns, sh) =>
    fns.forEach((fn, i) =>
      D.push({
        id: `${prefix}_${String(i + 1).padStart(2, "0")}`,
        name: `${names} ${i + 1}`,
        category: cat,
        fn,
        shadow: Array.isArray(sh) ? sh[i] : sh,
      }),
    );
  const each = (a, f) => a.map((p) => (g) => f(g, p));
  add(
    "pine",
    "nature_pine",
    "소나무",
    each(
      [
        [118, 32, 9, 0, 24, 0.05],
        [132, 24, 11, 3, 16, 0.1],
        [100, 40, 7, -4, 18, 0.08],
        [124, 34, 7, 9, 56, 0.2],
        [84, 28, 7, -2, 10, 0],
        [112, 38, 6, -9, 38, 0.35],
      ],
      pine,
    ),
    [28, 22, 34, 30, 26, 32],
  );
  add(
    "oak",
    "nature_oak",
    "참나무",
    each(
      [
        [
          [
            [-25, 66, 21],
            [24, 68, 21],
            [0, 92, 27],
            [-8, 64, 18],
            [13, 56, 16],
          ],
        ],
        [
          [
            [-34, 58, 19],
            [34, 60, 19],
            [-15, 76, 22],
            [18, 78, 22],
            [0, 58, 20],
          ],
          { fork: 30, tw: 15 },
        ],
        [
          [
            [0, 110, 20],
            [-14, 88, 21],
            [15, 86, 20],
            [-4, 66, 19],
            [12, 64, 15],
          ],
          { fork: 44, tw: 11 },
        ],
        [
          [
            [-30, 84, 23],
            [-8, 100, 22],
            [20, 66, 18],
            [34, 54, 13],
          ],
          { lean: -7 },
        ],
        [
          [
            [28, 88, 23],
            [8, 104, 20],
            [-26, 62, 17],
            [10, 70, 20],
          ],
          { lean: 8, fork: 46 },
        ],
        [
          [
            [-28, 76, 20],
            [30, 92, 20],
            [-2, 106, 17],
            [18, 52, 15],
            [-12, 54, 13],
          ],
          { tw: 14 },
        ],
      ],
      (g, [c, o]) => broad(g, c, o),
    ),
    34,
  );
  add(
    "birch",
    "nature_birch",
    "자작나무",
    each(
      [
        [
          [
            [-12, 88, 15],
            [11, 100, 16],
            [0, 120, 14],
            [12, 74, 11],
          ],
          { fork: 66, tw: 7 },
        ],
        [
          [
            [-18, 80, 14],
            [-4, 108, 17],
            [14, 90, 13],
          ],
          { fork: 56, tw: 6, lean: -6 },
        ],
        [
          [
            [10, 118, 15],
            [22, 96, 13],
            [-10, 94, 12],
            [3, 74, 11],
          ],
          { fork: 62, tw: 7, lean: 9 },
        ],
        [
          [
            [-22, 90, 15],
            [-14, 114, 12],
            [20, 80, 15],
            [16, 104, 13],
          ],
          { fork: 42, tw: 8 },
        ],
      ],
      (g, [c, o]) => broad(g, c, { ...o, bark: BIRCH, birch: 1 }),
    ),
    22,
  );
  add(
    "ancient",
    "nature_ancient",
    "고목",
    each(
      [
        [
          [
            [-36, 80, 18],
            [30, 92, 19],
            [-6, 108, 16],
          ],
          { tw: 26, fork: 44 },
        ],
        [
          [
            [-30, 60, 16],
            [38, 66, 17],
            [14, 90, 15],
          ],
          { tw: 30, fork: 30, lean: -6 },
        ],
        [
          [
            [26, 104, 18],
            [-32, 72, 13],
          ],
          { tw: 22, fork: 58, lean: 10 },
        ],
      ],
      (g, [c, o]) => old(g, c, o),
    ),
    38,
  );
  add(
    "dead",
    "nature_dead",
    "죽은 나무",
    each(
      [
        [72, 11, 3, -0.5, 0.9],
        [56, 15, -8, 0.6, -1],
        [88, 8, 9, 0.2, -0.8],
      ],
      dead,
    ),
    20,
  );
  add(
    "sapling",
    "nature_sapling",
    "어린 나무",
    each(
      [
        [
          [
            [0, 36, 10],
            [-5, 27, 7],
          ],
          { fork: 22, tw: 4 },
        ],
        [
          [
            [-8, 28, 8],
            [8, 38, 9],
            [1, 50, 7],
          ],
          { fork: 20, tw: 4, lean: 3 },
        ],
        [
          [
            [5, 48, 8],
            [-6, 38, 6],
          ],
          { fork: 32, tw: 3, lean: -4, bark: BIRCH },
        ],
      ],
      (g, [c, o]) => broad(g, c, o),
    ),
    10,
  );
  add(
    "bush",
    "nature_bush",
    "덤불",
    each(
      [
        [
          [
            [-12, 10, 13],
            [11, 11, 13],
            [0, 20, 14],
          ],
        ],
        [
          [
            [-22, 8, 11],
            [-7, 13, 13],
            [10, 11, 13],
            [23, 7, 10],
          ],
        ],
        [
          [
            [0, 32, 10],
            [-7, 21, 12],
            [8, 17, 12],
            [0, 8, 12],
          ],
        ],
        [
          [
            [-13, 11, 13],
            [12, 14, 14],
            [0, 9, 11],
          ],
          "#b64a3f",
        ],
        [
          [
            [-18, 16, 12],
            [16, 8, 11],
            [-2, 9, 10],
          ],
        ],
        [
          [
            [-9, 13, 12],
            [10, 20, 12],
            [14, 8, 10],
          ],
          "#5b5a9b",
        ],
      ],
      (g, [p, b]) => bush(g, p, b),
    ),
    [20, 28, 15, 21, 23, 18],
  );
  add(
    "grass",
    "nature_grass",
    "작은 풀",
    each(
      [
        [28, 8, 13, 5],
        [40, 14, 10, 4],
        [24, 6, 22, 8],
        [36, 18, 8, 6],
        [20, 9, 18, 3, "#c9b375"],
        [48, 12, 15, 10],
        [16, 13, 6, 3],
        [32, 10, 20, 6, "#a98d66"],
      ],
      (g, p) => blades(g, ...p),
    ),
    8,
  );
  add(
    "flower",
    "nature_flower",
    "꽃",
    each(
      [
        ["#e9e5d2", "#fff", 7, 18, 0],
        ["#c5574c", "#ec927a", 5, 22, 2],
        ["#7569aa", "#b3a7d8", 6, 30, 1],
        ["#d9a536", "#f5da7a", 8, 16, 0],
        ["#cc7f9e", "#f0b8c8", 6, 20, 2],
        ["#547fae", "#9cc0dc", 9, 24, 1],
      ],
      flower,
    ),
    10,
  );
  add(
    "stone",
    "nature_stone",
    "작은 돌",
    each(
      [
        [[0, 0, 9, 8]],
        [
          [-6, 0, 7, 7],
          [6, 2, 6, 5],
        ],
        [[0, 0, 13, 6]],
        [
          [-9, 1, 5, 4],
          [2, -3, 8, 10],
          [11, 2, 4, 4],
        ],
        [[0, 0, 7, 13]],
        [
          [-10, 0, 6, 5],
          [1, 3, 5, 3],
          [9, -1, 8, 6],
        ],
      ],
      (g, p) => stones(g, p, 0.3),
    ),
    [9, 13, 13, 16, 8, 19],
  );
  add(
    "boulder",
    "nature_boulder",
    "큰 바위",
    each(
      [
        [[[0, 0, 27, 31]], 1],
        [
          [
            [-9, -2, 21, 36],
            [16, 2, 15, 18],
          ],
          0.5,
        ],
        [[[0, 0, 37, 21]], 1.5],
        [
          [
            [5, -3, 19, 47],
            [-17, 2, 13, 15],
          ],
          0.8,
        ],
        [
          [
            [-17, -2, 21, 22],
            [14, 0, 23, 28],
            [0, 5, 11, 10],
          ],
          1,
        ],
        [[[0, 0, 32, 38]], 2],
      ],
      (g, [p, m]) => stones(g, p, m),
    ),
    [30, 34, 39, 28, 42, 35],
  );
  add(
    "log",
    "nature_log",
    "쓰러진 나무",
    each(
      [
        [72, 9, 0.5, 0],
        [86, 7, -0.5, 1],
        [58, 12, 0.25, 1],
      ],
      log,
    ),
    [34, 38, 32],
  );
  add(
    "stump",
    "nature_stump",
    "나무 그루터기",
    each(
      [
        [11, 17, 0, 8],
        [9, 28, 4, 30],
        [16, 12, 2, 90],
      ],
      stump,
    ),
    [18, 16, 23],
  );

  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  function get(id, season = 1, seed = 1) {
    const key = id + ":" + season + ":" + seed;
    if (cache.has(key)) return cache.get(key);
    const d = D.find((x) => x.id === id),
      g = make(hash(id) + seed, season);
    d.fn(g);
    const deciduous = /oak|birch|sapling|ancient|bush/.test(id),
      leafSet = new Set(LEAF[3]);
    const parts = [];
    for (const l of g.layers) {
      let p = l.p.filter((q) => q[0] >= 0 && q[1] >= 0 && q[0] < W && q[1] < H);
      if (season === 3 && deciduous)
        p = p.filter(
          (q) =>
            !leafSet.has(q[2]) ||
            ((q[0] * 7 + q[1] * 13) % 11 < 2 && LEAF[3].indexOf(q[2]) > 2),
        );
      if (!p.length) continue;
      let x = W,
        y = H,
        X = 0,
        Y = 0;
      for (const [a, b, , w, h] of p) {
        x = Math.min(x, a);
        y = Math.min(y, b);
        X = Math.max(X, a + w);
        Y = Math.max(Y, b + h);
      }
      const c = canvas(Math.ceil(X - x) + 1, Math.ceil(Y - y) + 1),
        k = c.getContext("2d");
      for (const [a, b, col, w, h] of p) {
        k.fillStyle = col;
        k.fillRect(
          a - x,
          b - y,
          Math.max(1, Math.round(w)),
          Math.max(1, Math.round(h)),
        );
      }
      parts.push({ c, x, y, amp: l.amp, phase: l.phase });
    }
    const sc = canvas(W, H),
      k = sc.getContext("2d"),
      rx = d.shadow,
      ry = Math.max(3, Math.round(rx * 0.4)),
      ox = Math.round(rx * 0.45),
      oy = Math.round(ry * 0.35);
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) {
        const q = (x / rx) ** 2 + (y / ry) ** 2;
        if (q <= 1 && (q < 0.65 || (x + y) & 1)) {
          k.fillStyle = "rgba(20,34,32,.34)";
          k.fillRect(AX + ox + x, AY + oy + y, 1, 1);
        }
      }
    const s = { parts, shadow: sc };
    cache.set(key, s);
    return s;
  }
  /* (x,y)는 지면에 닿는 바닥 중심. scale .5 = 기존 32×16 타일 */
  function draw(
    ctx,
    id,
    x,
    y,
    { season = 1, seed = 1, time = 0, shadow = true, scale = 1 } = {},
  ) {
    const s = get(id, season, seed);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    if (shadow) ctx.drawImage(s.shadow, -AX, -AY);
    for (const p of s.parts) {
      const dx = p.amp ? Math.round(Math.sin(time / 520 + p.phase) * p.amp) : 0;
      ctx.drawImage(p.c, p.x - AX + dx, p.y - AY);
    }
    ctx.restore();
  }
  return {
    draw,
    get,
    list: D.map(({ fn, ...d }) => d),
    W,
    H,
    anchor: { x: AX, y: AY },
    rng,
  };
}
