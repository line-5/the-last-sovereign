function CharLib() {
  const W = 48,
    H = 64,
    AX = 24,
    AY = 56,
    cache = new Map();
  const P = (s) => s.split(" ").map((c) => "#" + c);
  const col = (x) =>
      /^[0-9a-f]{6}$/.test(x) ? "#" + x : x.length === 1 ? +x : x,
    split = (t) => t && t.split(" ").map(col);
  const SKIN = P("f7d7bd efc4a0 e2ad85 cf946a b87a52 97603f 744730 523325");
  const HAIRC = P(
    "26201f 4a3025 70462a 9a6532 c69347 e3c579 a94a2b 6e6c70 b7b5b4 ece8dc",
  );
  /* [앞머리 높이, 뒤·옆 길이, 부피, 꼬리 형태] */
  const HAIR = [
    [9, 9, 0, ""],
    [4, 0, 0.5, ""],
    [2, -2, 0.8, ""],
    [3, -6, 1, ""],
    [1, -9, 1, ""],
    [5, -3, 1.6, ""],
    [3, 0, 1, "pony"],
    [3, 0, 1, "bun"],
    [2, -2, 0.8, "braid"],
    [3, -2, 1, "twin"],
    [5, 2, 2.2, "spike"],
    [6, 1, 0.3, ""],
    [0, -4, 1.4, ""],
    [4, -12, 0.8, ""],
    [3, -4, 2.4, "curl"],
    [2, 0, 1, "long"],
  ];
  /* [턱 위 높이, 앞쪽 범위, 아래 길이, 콧수염] */
  const BEARD = [
    0,
    [-4, 4, 0, 0],
    [-3, 3, 0, 1],
    [9, 9, 0, 1],
    [-3, 2, 3, 1],
    [-2, 1, 6, 1],
    [-4, 1, 0, 0],
    [-5, 4, 2, 0],
  ];
  /* [눈, 눈썹, 입] */
  const FACE = [
    [0, 0, 0],
    [0, 0, 1],
    [1, 0, 1],
    [0, 1, 2],
    [0, -1, 3],
    [2, 0, 0],
    [1, 0, 4],
    [0, 1, 0],
    [3, -1, 4],
    [2, 0, 1],
  ];
  /* [주색, 장식색, 형태] */
  const TOP = [
    "a88a62 6b4a31 belt",
    "7c8a5a 4f5b38 belt",
    "8b5a45 d8c9a0 apron",
    "5f6f85 3b4658 vest",
    "b7a98b 7a684c plain",
    "6d4b63 d4af5a robe",
    "3f5d52 c9b37a robe",
    "8c3338 e0bd5b tabard",
    "35528a e7dcc0 tabard",
    "9aa1a6 646b72 plate",
    "777d80 4d5257 chain",
    "5b4232 33241b vest",
    "d7cfbc 8a5f45 apron",
    "4a4e57 2d3038 belt",
    "a9713f 5f3d22 stripe",
    "e4dfd0 8c3338 stripe",
    "7b2f4f f0cf66 gold",
    "2f3f6e f0cf66 gold",
    "8e2f2b f3ce55 gold",
    "565a3b b59a55 plate",
  ].map(split);
  const PANTS = P(
    "5a4636 3d3a3f 6b6247 34425c 74503a 8a8574 4c5a41 2b2a2e 7a3b36 a18f6c 56607a 463127",
  );
  const SHOE = [
    "6b4a30 2",
    "3c2b20 2",
    "1d1a1c 5",
    "8a6a43 1",
    "565b60 4",
    "7a3f2c 3",
    "b09a6e 1",
    "2e3426 4",
  ].map(split);
  /* [종류, 주색, 장식색] */
  const HAT = [
    0,
    "crown f0c84a b3353a",
    "tiara f3d571 5a8fd0",
    "cap 77523a 4d3324",
    "straw d8b866 9c5b36",
    "hood 56654a 3c4733",
    "helm a7adb3 6d747b",
    "great 9da3a9 4a4f55",
    "kettle 8b9096 5c6167",
    "cap 2b2a3a d4af5a",
    "beret 8c3b4a e6c36a",
    "feather 35527a e9e2cc",
    "point 4b3f6b d9b858",
    "band a83f36 7a2a25",
    "cap 6e4a2f 3f2a1c",
    "hood 8a9096 62686e",
  ].map(split);
  /* [색, 끝 높이, 테두리] */
  const CLOAK = [
    0,
    "a52b2e 2 f0c552",
    "2f4a7c 3 cfd6de",
    "46603d 6 2d3f28",
    "5b4a3b 8 3d3128",
    "4d2e5c 2 d4af5a",
    "2a282c 3 5a5660",
    "b08a4c 9 7a5c30",
  ].map(split);
  /* 손 기준 선분 [s,f,u → s,f,u, 색, 굵기] */
  const wood = "#7b5535",
    iron = "#b9bfc4",
    dk = "#3b2d24",
    gold = "#e8be4c",
    paper = "#e9dfbd";
  const L = (a, b, c = wood, w = 1) => [a, b, c, w],
    V = (a, b, c, w) => L([0, 0, a], [0, 0, b], c, w);
  const ITEMS = {
    none: ["없음", []],
    spyglass: [
      "망원경",
      [
        L([0, -1, 0], [0, 3, 0], "#5a3424", 3),
        L([0, 3, 0], [0, 7, 0], gold, 2),
      ],
    ],
    sword: [
      "검",
      [V(-2, 1, dk, 2), L([-2, 0, 2], [2, 0, 2], gold), V(3, 14, iron, 2)],
    ],
    spear: ["창", [V(-9, 22), V(22, 27, iron, 2)]],
    bow: [
      "활",
      [
        L([0, 0, 11], [0, 4, 6]),
        L([0, 4, 6], [0, 4, -4]),
        L([0, 4, -4], [0, 0, -9]),
        V(-9, 11, paper),
      ],
    ],
    axe: ["도끼", [V(-4, 13), L([0, 1, 11], [0, 5, 11], iron, 4)]],
    pickaxe: [
      "곡괭이",
      [
        V(-4, 13),
        L([0, -6, 10], [0, 0, 14], iron, 2),
        L([0, 0, 14], [0, 6, 10], iron, 2),
      ],
    ],
    sickle: [
      "낫",
      [
        V(-4, 7),
        L([0, 0, 7], [0, 4, 10], iron, 2),
        L([0, 4, 10], [0, 8, 8], iron, 2),
        L([0, 8, 8], [0, 8, 5], paper, 1),
      ],
    ],
    hoe: ["괭이", [V(-8, 14), L([0, 0, 14], [0, 5, 12], iron, 2)]],
    hammer: ["망치", [V(-3, 9), L([0, -3, 10], [0, 3, 10], "#73787e", 4)]],
    shovel: ["삽", [V(-3, 14), L([0, 0, -7], [0, 0, -3], iron, 4)]],
    sickle: [
      "낫",
      [V(-2, 3), L([0, 0, 4], [0, 4, 8], iron), L([0, 4, 8], [0, 0, 11], iron)],
    ],
    pitchfork: [
      "쇠스랑",
      [
        V(-8, 16),
        L([-3, 0, 16], [3, 0, 16], iron),
        L([-3, 0, 16], [-3, 0, 21], iron),
        V(16, 22, iron),
        L([3, 0, 16], [3, 0, 21], iron),
      ],
    ],
    scroll: [
      "두루마리",
      [L([-3, 1, 1], [3, 1, 1], paper, 3), L([-3, 1, 1], [-4, 1, 1], wood, 4)],
    ],
    book: [
      "책",
      [L([0, 1, 0], [0, 4, 0], "#7b2f35", 7), L([0, 4, -2], [0, 4, 2], paper)],
    ],
    quill: ["깃펜", [L([0, 0, 0], [0, 3, 7], paper, 2), V(-1, 1, dk)]],
    bag: ["자루", [V(-5, -2, "#a78a5c", 7), V(0, 1, dk, 3)]],
    basket: [
      "바구니",
      [
        V(-4, -2, "#9a7440", 7),
        L([-3, 0, -1], [0, 0, 3]),
        L([0, 0, 3], [3, 0, -1]),
      ],
    ],
    lantern: [
      "등불",
      [V(-2, 1, dk), V(-6, -3, "#ffcf62", 4), V(-7, -7, dk, 5)],
    ],
    staff: ["지팡이", [V(-9, 17), V(17, 19, "#7fb6c4", 3)]],
    scepter: [
      "홀",
      [V(-3, 11, gold), V(12, 14, gold, 4), V(13, 13, "#b3353a", 2)],
    ],
    shield: [
      "방패",
      [V(-5, 5, iron, 10), V(-4, 4, "#8c3338", 8), V(-4, 4, gold, 2)],
    ],
    torch: [
      "횃불",
      [V(-3, 9), V(10, 13, "#ff8b2e", 4), V(11, 15, "#ffe27a", 2)],
    ],
    fish: [
      "생선",
      [V(-7, -1, "#8fa7ae", 3), L([-2, 0, -9], [2, 0, -9], "#6f8a93", 2)],
    ],
    bread: [
      "빵",
      [
        L([-2, 2, 0], [2, 2, 0], "#c98f4a", 4),
        L([-1, 2, 1], [1, 2, 1], "#e6b772"),
      ],
    ],
    saw: [
      "톱",
      [
        L([0, 0, 0], [0, 9, 0], iron, 3),
        L([0, 0, -2], [0, 9, -2], "#6d7378"),
        V(-2, 2, wood, 3),
      ],
    ],
  };
  const COUNTS = {
    skin: 8,
    hair: 16,
    hairColor: 10,
    beard: 8,
    face: 10,
    top: 20,
    pants: 12,
    shoes: 8,
    hat: 16,
    cloak: 8,
  };
  const ITEM_IDS = Object.keys(ITEMS);
  const ANIMS = {
    idle: ["대기", 4, 220],
    walk: ["걷기", 8, 100],
    run: ["달리기", 8, 75],
    work: ["작업", 6, 120],
    carry: ["운반", 8, 110],
    spy: ["망원경", 6, 170],
  };
  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16),
      f = (v) =>
        Math.max(0, Math.min(255, Math.round(v * k + (k > 1 ? 6 : 0))));
    return (
      "#" +
      [n >> 16, (n >> 8) & 255, n & 255]
        .map((v) => f(v).toString(16).padStart(2, "0"))
        .join("")
    );
  };
  function rng(s) {
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function random(seed) {
    const r = rng(seed),
      c = { seed, child: 0, item: ITEM_IDS[(r() * ITEM_IDS.length) | 0] };
    for (const k in COUNTS) c[k] = (r() * COUNTS[k]) | 0;
    if (r() < 0.55) c.beard = 0;
    if (r() < 0.45) c.hat = 0;
    else if (c.hat < 3) c.hat += 2;
    if (r() < 0.75) c.cloak = 0;
    return c;
  }
  /* 직업 프리셋: [이름, 고정 값] */
  const q = (hat, top, cloak, item, more = {}) => ({
    hat,
    top,
    cloak,
    item,
    beard: 0,
    ...more,
  });
  const PRESETS = {
    ruler: ["통치자", q(1, 18, 1, "spyglass", { shoes: 2, pants: 7 })],
    king: ["왕", q(1, 17, 5, "scepter", { beard: 4 })],
    queen: ["왕비", q(2, 16, 1, "none", { hair: 13 })],
    noble: ["귀족", q(11, 5, 2, "scroll")],
    governor: ["총독", q(10, 6, 5, "book")],
    general: ["장군", q(6, 19, 1, "sword")],
    farmer: ["농부", q(4, 0, 0, "hoe")],
    lumberjack: ["벌목꾼", q(3, 14, 0, "axe", { beard: 3 })],
    miner: ["광부", q(14, 11, 0, "pickaxe")],
    merchant: ["상인", q(10, 3, 4, "bag")],
    architect: ["건축가", q(9, 4, 0, "scroll")],
    smith: ["대장장이", q(13, 2, 0, "hammer", { beard: 4 })],
    guard: ["경비병", q(8, 10, 0, "spear")],
    infantry: ["보병", q(6, 7, 0, "shield")],
    archer: ["궁병", q(5, 1, 3, "bow")],
    knight: ["기사", q(7, 9, 2, "sword")],
    scholar: ["학자", q(9, 6, 0, "quill")],
    child: ["어린아이", q(0, 4, 0, "bread", { child: 1 })],
    elder: ["노인", q(0, 11, 4, "staff", { hairColor: 9, hair: 11, beard: 5 })],
  };
  const preset = (k, seed = 1) => ({
    ...random(seed),
    child: 0,
    ...PRESETS[k][1],
  });

  function frame(cfg, anim = "idle", dir = 0, f = 0) {
    const key = [...Object.values(cfg), anim, dir, f].join();
    if (cache.has(key)) return cache.get(key);
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const g = cv.getContext("2d", { willReadFrequently: true });
    const th = (dir * Math.PI) / 4,
      fx = -Math.sin(th),
      fz = Math.cos(th),
      rx = -Math.cos(th),
      rz = -Math.sin(th),
      small = cfg.child ? 0.82 : 1;
    const n = ANIMS[anim][1],
      ph = (f / n) * Math.PI * 2,
      moving = anim === "walk" || anim === "run" || anim === "carry",
      run = anim === "run";
    const bob = moving
        ? Math.round(Math.abs(Math.sin(ph)) * (run ? 2 : 1))
        : anim === "idle" && f > 1
          ? 1
          : 0,
      lean = run ? 2 : anim === "work" && f > 2 ? 2 : 0;
    const P3 = (s, fw, u) => [
      AX + (s * rx + fw * fx) * small,
      AY + (-u + (s * rz + fw * fz) * 0.3) * small,
      s * rz + fw * fz,
    ];
    const R = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const line = (a, b, c, w) => {
      const m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) * 2 + 1;
      for (let i = 0; i <= m; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / m - w / 2,
          y = a[1] + ((b[1] - a[1]) * i) / m - w / 2;
        R(x, y, w, w, c);
        if (w > 1) R(x + w - 1, y, 1, w, shade(c, 0.75));
      }
    };
    const poly = (pts, c) => {
      g.fillStyle = c;
      g.beginPath();
      for (const p of pts) g.lineTo(Math.round(p[0]), Math.round(p[1]));
      g.fill();
    };
    const layers = [],
      layer = (z, fn) => layers.push([z, fn]);
    const skin = SKIN[cfg.skin],
      hc = HAIRC[cfg.hairColor],
      [tc, tt, style] = TOP[cfg.top],
      pc = PANTS[cfg.pants],
      [sc, sh] = SHOE[cfg.shoes];
    /* 다리 */
    for (const s of [-1, 1]) {
      const p = moving ? ph + (s > 0 ? Math.PI : 0) : 0,
        step = moving ? Math.sin(p) * (run ? 6 : 4) : 0,
        lift = moving ? Math.max(0, Math.cos(p)) * (run ? 4 : 2) : 0;
      const hip = P3(s * 2.5, 0, 10 + bob),
        foot = P3(s * 2.8, step, lift + 1);
      layer(((hip[2] + foot[2]) / 2) * 0.2 - 1, () => {
        line(hip, foot, pc, 4);
        line([foot[0], foot[1] - Number(sh) + 1], foot, sc, 4);
        const toe = P3(s * 2.8, step + 2, lift);
        line(foot, toe, shade(sc, 1.15), 3);
      });
    }
    /* 손 위치 */
    let hr = [7, 0, 11],
      hl = [-7, 0, 11];
    const sw = moving ? Math.sin(ph) * (run ? 5 : 3) : 0;
    hr[1] = -sw;
    hl[1] = sw;
    if (run) {
      hr[2] = hl[2] = 14;
    }
    let item = cfg.item;
    if (anim === "work") {
      const a = [
        [5, 0, 21],
        [5, -2, 25],
        [5, 1, 26],
        [4, 6, 19],
        [4, 8, 12],
        [5, 5, 14],
      ][f];
      hr = a;
      hl = [-4, a[1] * 0.6, a[2] - 3];
    }
    if (anim === "carry") {
      hr = [5, 7, 14 + bob];
      hl = [-5, 7, 14 + bob];
    }
    if (anim === "spy") {
      item = f ? "spyglass" : cfg.item;
      hr = [
        [6, 1, 11],
        [6, 3, 14],
        [4, 6, 21],
        [2, 6, 25],
        [2, 6, 25],
        [2, 6, 25],
      ][f];
      if (f > 2) hl = [-2, 9, 23];
    }
    for (const [s, h] of [
      [-1, hl],
      [1, hr],
    ]) {
      const a = P3(s * 5.5, lean, 18 + bob),
        b = P3(h[0], h[1] + lean, h[2] + bob);
      layer(
        ((a[2] + b[2]) / 2) * 0.5 +
          0.3 +
          (anim === "spy" && f > 2 && fz > 0 ? 1 : 0),
        () => {
          line(a, b, style === "plate" ? shade(tc, 1.1) : tc, 3);
          R(b[0] - 1.5, b[1] - 1, 3, 3, skin);
        },
      );
    }
    /* 상의 */
    layer(0, () => {
      const long = style === "robe" || (style === "gold" && cfg.hat === 2),
        low = long ? 3 : 8,
        half = (s) => Math.round((s * Math.abs(fz) + 4 * Math.abs(fx)) * small),
        wt = half(6),
        wb = half(long ? 8 : 6),
        top = AY - (20 + bob) * small,
        bot = AY - (low + bob * (long ? 0 : 1)) * small,
        cx = AX + lean * fx;
      for (let y = Math.round(top); y < bot; y++) {
        const k = (y - top) / (bot - top),
          w = Math.round(wt + (wb - wt) * k),
          x = Math.round(cx - w);
        R(x, y, w * 2, 1, tc);
        R(x, y, 2, 1, shade(tc, 1.22));
        R(x + w * 2 - 3, y, 3, 1, shade(tc, 0.72));
        if (style === "chain" && y % 2)
          for (let i = x + (y % 4) / 2; i < x + w * 2; i += 2)
            R(i, y, 1, 1, tt);
        if (style === "stripe")
          for (let i = x + 2; i < x + w * 2; i += 4) R(i, y, 1, 1, tt);
      }
      const belt = AY - (12 + bob) * small,
        mid = cx + fx * 4,
        front = fz > -0.1;
      if (style !== "plain")
        R(cx - wt, belt, wt * 2, 2, style === "gold" ? gold : shade(tt, 0.8));
      if (front) {
        if (style === "apron") R(mid - 3, belt - 4, 7, bot - belt + 6, tt);
        if (style === "vest") {
          R(mid - 4, top, 2, bot - top, tt);
          R(mid + 2, top, 2, bot - top, tt);
        }
        if (style === "tabard") {
          R(mid - 3, top, 6, bot - top + 3, tt);
          R(mid - 1, top + 3, 2, 4, tc);
        }
        if (style === "plate") {
          R(mid - 4, top + 2, 8, 6, shade(tc, 1.2));
          R(mid, top + 2, 1, 8, tt);
        }
        if (style === "gold") {
          R(mid - 1, top, 2, bot - top, gold);
          R(mid - 4, top, 8, 2, gold);
          R(mid, top + 4, 1, 1, "#b3353a");
        }
        if (style === "robe" || style === "belt") R(mid, top, 1, 6, tt);
      }
      if (style === "gold") {
        R(cx - wt, top, 3, 3, gold);
        R(cx + wt - 3, top, 3, 3, shade(gold, 0.8));
        R(cx - wb, bot - 2, wb * 2, 1, gold);
      }
    });
    /* 망토 */
    if (cfg.cloak) {
      const [c, end, trim] = CLOAK[cfg.cloak],
        wave = moving ? Math.sin(ph * 2) * 1.5 + (run ? 4 : 1) : (f % 2) * 0.5;
      const pts = [
        P3(-6, -3, 20 + bob),
        P3(6, -3, 20 + bob),
        P3(8, -4 - wave, end + (run ? 3 : 0)),
        P3(0, -6 - wave, end - 1),
        P3(-8, -4 - wave, end + (run ? 3 : 0)),
      ];
      layer(fz < -0.1 ? 0.8 : -5, () => {
        poly(pts, c);
        line(pts[0], pts[4], shade(c, 1.25), 1);
        line(pts[1], pts[2], shade(c, 0.7), 2);
        line(
          pts[3],
          [(pts[0][0] + pts[1][0]) / 2, pts[0][1]],
          shade(c, 0.8),
          1,
        );
        line(pts[4], pts[3], trim, 2);
        line(pts[3], pts[2], trim, 2);
      });
    }
    /* 머리: 구 표면의 (오른쪽 s, 앞 f, 높이 h)로 판정 → 8방향 자동 대응 */
    const hx = Math.round(AX + lean * fx * small),
      hy =
        Math.round(AY - (27 + bob) * small) +
        (anim === "work" && f > 2 ? 1 : 0);
    const sphere = (rad, rule) => {
      const m = Math.ceil(rad);
      for (let y = -m; y <= m; y++)
        for (let x = -m; x <= m; x++) {
          const px = x + 0.5,
            py = y + 0.5,
            d = px * px + py * py;
          if (d > rad * rad) continue;
          const z = Math.sqrt(rad * rad - d),
            c = rule(px * rx + z * rz, px * fx + z * fz, -py);
          if (c) {
            const l = -px * 0.6 - py * 0.8;
            R(
              hx + x,
              hy + y,
              1,
              1,
              shade(c, l > rad * 0.55 ? 1.14 : l < -rad * 0.45 ? 0.76 : 1),
            );
          }
        }
    };
    const head = (s, fw, h) => [
      hx + s * rx + fw * fx,
      hy - h + (s * rz + fw * fz) * 0.25,
      s * rz + fw * fz,
    ];
    layer(1, () => {
      sphere(7, () => skin);
      for (const s of [-1, 1]) {
        const e = head(s * 6.5, 0, -1);
        if (e[2] > -2) R(e[0] - 1, e[1] - 1, 2, 3, shade(skin, 0.9));
      }
    });
    layer(1.1, () => {
      const [eye, brow, mouth] = FACE[cfg.face];
      for (const s of [-1, 1]) {
        const e = head(s * 2.7, 6, 0);
        if (e[2] > 1) {
          const x = Math.round(e[0] - 0.5),
            y = Math.round(e[1] - 1);
          if (eye === 1) R(x - 1, y + 1, 3, 1, "#2a1d1c");
          else {
            R(x, y, eye === 3 ? 2 : 1, eye === 2 ? 1 : 2, "#2a1d1c");
            if (eye === 0) R(x, y, 1, 1, "#584250");
          }
          R(
            x - 1,
            y - 2 + (brow && s * brow > 0 ? 1 : 0),
            3,
            1,
            shade(hc, 0.8),
          );
          R(x + s * -1, y + 3, 2, 1, "#dd8f7c80");
        }
      }
      const m = head(0, 6.5, -4);
      if (m[2] > 1) {
        const x = Math.round(m[0] - 1),
          y = Math.round(m[1]),
          lip = "#8a3f38";
        if (mouth === 1) {
          R(x, y + 1, 2, 1, lip);
          R(x - 1, y, 1, 1, lip);
          R(x + 2, y, 1, 1, lip);
        } else if (mouth === 2) R(x, y - 1, 2, 1, lip);
        else if (mouth === 3) {
          R(x, y, 2, 2, lip);
        } else R(x, y, mouth === 4 ? 3 : 2, 1, lip);
      }
    });
    const beard = BEARD[cfg.child ? 0 : cfg.beard];
    if (beard)
      layer(1.15, () => {
        const [top, side, len, must] = beard;
        if (top < 8)
          sphere(7.3, (s, fw, h) =>
            h < top - 1 &&
            fw > 6 - side &&
            !(fw > 5 && h > -4 && Math.abs(s) < 2)
              ? hc
              : 0,
          );
        const c = head(0, 5, -7);
        if (len && fz > -0.5)
          poly(
            [
              [c[0] - 4, c[1] - 1],
              [c[0] + 4, c[1] - 1],
              [c[0], c[1] + len],
            ],
            hc,
          );
        const m = head(0, 7, -3);
        if (must && m[2] > 1) R(m[0] - 2, m[1], 5, 1, shade(hc, 0.85));
      });
    const [bang, back, vol, tail] = HAIR[cfg.hair],
      hood = cfg.hat && ["hood", "great"].includes(HAT[cfg.hat][0]);
    if (cfg.hair && !hood) {
      layer(1.2, () =>
        sphere(7 + vol, (s, fw, h) =>
          (h > bang ||
            (fw < 3.5 && h > Math.max(back, -7)) ||
            (tail === "spike" && h > 4 && (s + 9) % 3 < 1)) &&
          !(tail === "curl" && Math.round(s * 3 + h * 5) % 7 === 0)
            ? hc
            : 0,
        ),
      );
      const hang = (s, fw, len, w) => {
        const a = head(s, fw, -1),
          b = head(s * 1.1, fw - 1, -len);
        layer(a[2] > 0 ? 1.25 : -0.5, () => {
          line(a, b, hc, w);
          R(b[0] - 1, b[1] - 1, 2, 2, shade(hc, 1.25));
        });
      };
      if (back < -7 || tail === "long") hang(0, -5, 12, 9);
      if (tail === "pony") hang(0, -8, 9, 4);
      if (tail === "braid") hang(0, -7, 13, 3);
      if (tail === "twin") {
        hang(-7, -1, 9, 3);
        hang(7, -1, 9, 3);
      }
      if (tail === "bun") {
        const b = head(0, -7, 4);
        layer(b[2] > 0 ? 1.26 : 0.9, () => line(b, b, hc, 6));
      }
    }
    if (cfg.hat)
      layer(1.4, () => {
        const [type, c, t] = HAT[cfg.hat],
          dome = (min, col, extra) =>
            sphere(8.2, (s, fw, h) =>
              h > min || (extra && extra(s, fw, h)) ? col : 0,
            ),
          brim = (w, y, col) => {
            R(hx - w, hy + y, w * 2, 2, col);
            R(hx - w + 2, hy + y + 2, w * 2 - 4, 1, shade(col, 0.7));
          };
        if (type === "crown" || type === "tiara") {
          const y = hy - 9,
            w = type === "crown" ? 6 : 4;
          R(hx - w, y, w * 2, 3, c);
          for (let i = -w; i < w; i += type === "crown" ? 3 : 2)
            R(hx + i, y - (type === "crown" ? 3 : 1), 2, 3, c);
          R(hx - w, y + 2, w * 2, 1, shade(c, 0.7));
          R(hx - 1 + fx * 3, y, 2, 2, t);
        } else if (type === "cap") {
          dome(3, c);
          brim(8, -4, t);
        } else if (type === "straw") {
          dome(3, c);
          brim(12, -4, c);
          R(hx - 7, hy - 6, 14, 2, t);
        } else if (type === "hood") {
          dome(5, c, (s, fw, h) => fw < 4 && h > -7);
          if (fz < 0.3)
            poly(
              [
                [hx - 5, hy + 3],
                [hx + 5, hy + 3],
                [hx, hy + 9],
              ],
              t,
            );
        } else if (type === "helm") {
          dome(
            2,
            c,
            (s, fw, h) =>
              (fw < 0 && h > -4) || (Math.abs(s) < 1 && fw > 5 && h > -2),
          );
          R(hx - 1, hy - 10, 2, 4, t);
        } else if (type === "great") {
          sphere(8.4, (s, fw, h) => (fw > 4 && h > -2 && h < 1 ? t : c));
          R(hx - 1, hy - 13, 3, 5, "#a52b2e");
        } else if (type === "kettle") {
          dome(4, c);
          brim(11, -5, t);
        } else if (type === "beret") {
          dome(4, c);
          R(hx - 10, hy - 7, 17, 3, c);
          R(hx + 4, hy - 9, 2, 2, t);
        } else if (type === "feather") {
          dome(4, c);
          brim(10, -5, c);
          line([hx + 4, hy - 7], [hx + 10, hy - 15], t, 2);
        } else if (type === "point") {
          dome(4, c);
          poly(
            [
              [hx - 7, hy - 5],
              [hx + 7, hy - 5],
              [hx + 3, hy - 18],
            ],
            c,
          );
          brim(9, -5, t);
        } else if (type === "band") {
          dome(3, c);
          const k = head(0, -8, 2);
          R(k[0] - 1, k[1], 3, 4, t);
        }
      });
    /* 손에 든 물건 */
    const holding = anim === "carry";
    if (holding) {
      const c = P3(0, 8, 14 + bob);
      layer(c[2] * 0.5 + 0.4, () => {
        R(c[0] - 7, c[1] - 6, 14, 11, "#9a6c3c");
        R(c[0] - 7, c[1] - 6, 14, 3, "#c79558");
        R(c[0] + 4, c[1] - 3, 3, 8, "#6f4a29");
        line([c[0] - 6, c[1] - 2], [c[0] + 5, c[1] + 3], "#6f4a29", 1);
      });
    } else if (item !== "none") {
      const h = item === "shield" ? hl : hr,
        o = P3(h[0], h[1] + lean, h[2] + bob);
      layer(
        o[2] * 0.5 +
          (anim === "spy" && f > 2 ? (fz >= -0.1 ? 1.6 : 0.2) : 0.35),
        () => {
          for (let [a, b, c, w] of ITEMS[item][1]) {
            const A = (p) => {
              let [s, fw, u] = p;
              if (anim === "work" && f > 2)
                [fw, u] = [fw + u * 0.8, u * 0.35 - fw * 0.5];
              return P3(h[0] + s, h[1] + lean + fw, h[2] + bob + u);
            };
            line(A(a), A(b), c, w);
          }
        },
      );
    }
    layers.sort((a, b) => a[0] - b[0]).forEach((l) => l[1]());
    /* 1px 외곽선 */
    const im = g.getImageData(0, 0, W, H),
      d = im.data,
      al = (x, y) =>
        x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 200,
      edge = [];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (
          !al(x, y) &&
          (al(x - 1, y) || al(x + 1, y) || al(x, y - 1) || al(x, y + 1))
        )
          edge.push((y * W + x) * 4);
    for (const i of edge) d.set([38, 27, 30, 255], i);
    g.putImageData(im, 0, 0);
    if (cache.size > 1100) cache.delete(cache.keys().next().value);
    cache.set(key, cv);
    return cv;
  }
  /* (x,y)=양발 사이 바닥 */
  function draw(
    ctx,
    cfg,
    x,
    y,
    { anim = "idle", dir = 0, frame: f = 0, shadow = true, scale = 1 } = {},
  ) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    if (shadow) {
      ctx.fillStyle = "#14202255";
      for (let i = -3; i <= 3; i++) {
        const w = 10 - Math.abs(i) * 2;
        ctx.fillRect(2 - w, i, w * 2, 1);
      }
    }
    ctx.drawImage(frame(cfg, anim, dir, f % ANIMS[anim][1]), -AX, -AY);
    ctx.restore();
  }
  const dirOf = (dx, dy) =>
    (Math.round(Math.atan2(-dx, dy) / (Math.PI / 4)) + 8) % 8;
  return {
    W,
    H,
    anchor: { x: AX, y: AY },
    COUNTS,
    ITEMS,
    ITEM_IDS,
    ANIMS,
    PRESETS,
    random,
    preset,
    frame,
    draw,
    dirOf,
  };
}
