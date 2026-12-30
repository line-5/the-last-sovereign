function resize() {
  v.width = W = innerWidth;
  v.height = H = innerHeight;
  ctx.imageSmoothingEnabled = false;
}
onresize = resize;
resize();
function pace(n) {
  if (finished) n = 0;
  if (n) prev = n;
  speed = n;
  [...$("times").children].forEach((e) =>
    e.classList.toggle("on", +e.value === n),
  );
}
for (let n of [0, 1, 2, 5, 10, 50]) {
  let b = document.createElement("button");
  b.textContent = n ? n + "×" : "Ⅱ";
  b.value = n;
  b.onclick = () => pace(n);
  $("times").append(b);
}
function start(s, loadingWorld = false) {
  seed = s;
  seedInput.value = s;
  world();
  bakeRoads(a);
  water = tiles.filter((l) => l.h < 3 && l.id % 7 === 0);
  cancelBuild();
  houses = [];
  tiles
    .filter((l) => l.obj === "house")
    .forEach((l, i) => {
      let id =
        "building_" +
        ["wood_04", "thatch_01", "stone_02", "wood_01", "thatch_02"][i];
      let b = lot(id, l);
      if (b.cells.some((k) => k.obj === "road")) {
        let [w, h] = A.meta(id).footprint.tiles;
        b = lot(id, get(l.x === 63 ? 64 - w : l.x, l.y === 63 ? 64 - h : l.y));
      }
      erect(b);
    });
  t = 540;
  calendar();
  finished = false;
  pace(1);
  scoped = false;
  people = [
    "라인 5세",
    "엘리나",
    "로웬",
    "테오",
    "마렌",
    "유나",
    "레온",
    "이안",
    "아델",
    "벨",
    "루카",
    "노아",
    "리사",
    "밀로",
  ].map((name, i) => {
    let l = i
      ? tiles.filter(
          (l) => l.walk && l.id !== 8256 && Math.hypot(l.x - 64, l.y - 64) < 6,
        )[i * 3]
      : get(64, 64);
    return {
      name,
      id: i,
      loc: l.id,
      X: l.X,
      Y: l.Y,
      path: [],
      wait: rand() * 4,
      face: 1,
    };
  });
  king = people[0];
  founders();
  initRealm(loadingWorld);
  for (let p of people)
    if (p !== king && !access.has(p.loc)) {
      let k =
        tiles.find(
          (k) =>
            access.has(k.id) &&
            Math.hypot(k.x - 64, k.y - 64) < 6 &&
            !people.some((q) => q.loc === k.id),
        ) || gate;
      p.X = k.X;
      p.Y = k.Y;
      p.loc = k.id;
    }
  if (!loadingWorld) initCampaign();
  refreshHUD();
  cam = { x: king.X, y: king.Y };
  home();
  notify(
    W < 690
      ? "드래그로 관찰 · 두 손가락으로 확대 · ? 도움말"
      : "WASD 시점 이동　·　우클릭 통치자 이동　·　Q 세계 지도　·　F 복귀",
  );
}
function move(id) {
  if (finished) return notify("새 세계를 생성하세요");
  let end = tiles[id],
    q = [king.loc],
    from = new Int32Array(16384).fill(-1);
  from[king.loc] = king.loc;
  if (end.walk)
    for (let i = 0; i < q.length && from[id] < 0; i++) {
      let l = tiles[q[i]];
      for (let k of neighbors(l))
        if (k.walk && from[k.id] < 0) {
          q.push(k.id);
          from[k.id] = l.id;
        }
    }
  if (from[id] < 0) return notify("이곳까지 걸어갈 수 없습니다.");
  let path = [];
  for (let k = id; k !== king.loc; k = from[k]) path.push(k);
  king.path = path.reverse();
  if (!path.length) {
    let l = tiles[id];
    king.X = l.X;
    king.Y = l.Y;
  }
  select(king, false);
  notify("통치자 이동 · " + path.length + "칸");
}
function neighbors(l) {
  return [
    get(l.x + 1, l.y),
    get(l.x - 1, l.y),
    get(l.x, l.y - 1),
    get(l.x, l.y + 1),
  ].filter(Boolean);
}
function step(dt) {
  if (finished || eco.petition) return;
  let half = Math.floor(t / 720);
  t += dt * 3;
  bureaucracy(dt * 3);
  trainStep(dt);
  if (half !== Math.floor(t / 720)) {
    eat();
    if (finished) return;
    if ((half + 1) % 2 === 0) closeDay();
    if ((half + 1) % 60 === 0) {
      monthly();
      settle();
      successionJobs();
    }
  }
  for (let p of people) {
    lifeStep(p, dt);
    if (p.path.length) {
      let k = tiles[p.path[0]],
        dx = k.X - p.X,
        dy = k.Y - p.Y,
        dist = Math.hypot(dx, dy),
        u =
          dt *
          (isRoad(k) ? 1.8 : 1) *
          (p.duty >= 4 ? 1.32 : 1) *
          (p.returning
            ? 17
            : p === king
              ? 27
              : age(p) < 5 || age(p) > 65
                ? 8
                : p.trait === traits[0]
                  ? 16
                  : p.trait === traits[4]
                    ? 10
                    : 13);
      if (dist) {
        const a = tiles[p.loc],
          n = tiles[p.path[Math.min(1, p.path.length - 1)]];
        p.dir = C.dirOf(n.X - a.X, n.Y - a.Y);
        roll(p, dx, dy, Math.min(dist, u));
      }
      if (dist <= u) {
        p.loc = k.id;
        p.X = k.X;
        p.Y = k.Y;
        p.path.shift();
        if (p === king && !p.path.length) {
          if (eco.returning) {
            enthrone();
            notify("왕궁 복귀 · 집무 재개");
          } else notify("통치자가 도착했습니다");
        }
      } else {
        p.X += (dx * u) / dist;
        p.Y += (dy * u) / dist;
      }
    }
  }
}
